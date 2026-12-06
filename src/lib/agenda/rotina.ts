// Regras da rotina da semana (funções puras). Portadas de rotina.py do app antigo.
import { CATEGORIAS_ROTINA, DIAS_SEMANA, type BlocoRotina } from "./types";

/** "07:30" -> 450 */
export function hm(t: string): number {
  const [h, m] = t.split(":");
  return Number(h) * 60 + Number(m);
}

/** 450 -> "07:30" */
export function fmtMin(m: number): string {
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** Normaliza "07:30:00" (Postgres time) para "07:30". */
export function hhmm(t: string): string {
  return t.slice(0, 5);
}

/** Pares de blocos do mesmo dia que se sobrepõem (o segundo começa antes de o primeiro terminar). */
export function conflitos(blocos: BlocoRotina[]): Array<[BlocoRotina, BlocoRotina]> {
  const res: Array<[BlocoRotina, BlocoRotina]> = [];
  for (let dia = 0; dia < 7; dia++) {
    const doDia = blocos.filter((b) => b.dia === dia).sort((a, b) => hm(a.inicio) - hm(b.inicio));
    for (let i = 0; i < doDia.length; i++) {
      for (let j = i + 1; j < doDia.length; j++) {
        if (hm(doDia[j].inicio) < hm(doDia[i].fim)) res.push([doDia[i], doDia[j]]);
      }
    }
  }
  return res;
}

/** Ids dos blocos que participam de algum conflito. */
export function idsEmConflito(blocos: BlocoRotina[]): Set<string> {
  const s = new Set<string>();
  for (const [a, b] of conflitos(blocos)) {
    s.add(a.id);
    s.add(b.id);
  }
  return s;
}

/** Horas por categoria na semana, na ordem das categorias do app. */
export function horasPorCategoria(blocos: BlocoRotina[]): Array<{ categoria: string; horas: number }> {
  const mapa = new Map<string, number>();
  for (const b of blocos) mapa.set(b.categoria, (mapa.get(b.categoria) ?? 0) + (hm(b.fim) - hm(b.inicio)) / 60);
  return CATEGORIAS_ROTINA.filter((c) => mapa.has(c)).map((c) => ({ categoria: c, horas: mapa.get(c) ?? 0 }));
}

/** Bloco em andamento e próximo bloco do dia. `agoraMin` = minutos desde 00:00 (relógio de SP). */
export function agoraEProximo(blocos: BlocoRotina[], dia: number, agoraMin: number): { atual: BlocoRotina | null; proximo: BlocoRotina | null } {
  const doDia = blocos.filter((b) => b.dia === dia).sort((a, b) => hm(a.inicio) - hm(b.inicio));
  return {
    atual: doDia.find((b) => hm(b.inicio) <= agoraMin && agoraMin < hm(b.fim)) ?? null,
    proximo: doDia.find((b) => hm(b.inicio) > agoraMin) ?? null,
  };
}

/** Dia da semana (0 = segunda) de uma data AAAA-MM-DD. */
export function diaDaSemana(iso: string): number {
  const d = new Date(iso + "T12:00:00Z").getUTCDay(); // 0 = domingo
  return (d + 6) % 7;
}

export function nomeDia(dia: number): string {
  return DIAS_SEMANA[dia] ?? "";
}

/** Deslocar horários: devolve null se algum bloco sairia do dia (antes de 00:00 ou depois de 23:59). */
export function deslocar(blocos: Array<{ inicio: string; fim: string }>, minutos: number): Array<{ inicio: string; fim: string }> | null {
  const novos = blocos.map((b) => ({ i: hm(b.inicio) + minutos, f: hm(b.fim) + minutos }));
  if (novos.some((n) => n.i < 0 || n.f > 24 * 60 - 1)) return null;
  return novos.map((n) => ({ inicio: fmtMin(n.i), fim: fmtMin(n.f) }));
}
