// Regras de negócio das metas (funções puras). Portadas de metas.py do app antigo.
import { diffDays, fullDateBR } from "../dates";
import type { Meta } from "./types";

type MetaBase = Pick<Meta, "concluida" | "prazo" | "subs">;

/** Com submetas: fração concluída delas. Sem submetas: 1 se a meta estiver marcada, senão 0. */
export function progresso(m: Pick<Meta, "concluida" | "subs">): number {
  if (m.subs.length > 0) return m.subs.filter((s) => s.concluida).length / m.subs.length;
  return m.concluida ? 1 : 0;
}

/** Meta feita: progresso completo e (tem submetas ou foi marcada). */
export function metaFeita(m: Pick<Meta, "concluida" | "subs">): boolean {
  return progresso(m) >= 1 && (m.subs.length > 0 || m.concluida);
}

export type SeloPrazo = { texto: string; tom: "ok" | "warn" | "bad" | "mut" };

/** Selo de prazo: concluída mostra só a data; atrasada, em até 7 dias (alerta) ou com folga. */
export function seloPrazo(prazo: string | null, concluida: boolean, hoje: string): SeloPrazo | null {
  if (!prazo) return null;
  const data = fullDateBR(prazo);
  if (concluida) return { texto: data, tom: "mut" };
  const dias = diffDays(hoje, prazo);
  if (dias < 0) return { texto: `${data} · atrasada ${-dias} dia(s)`, tom: "bad" };
  if (dias <= 7) return { texto: `${data} · ${dias} dia(s)`, tom: "warn" };
  return { texto: `${data} · ${dias} dias`, tom: "mut" };
}

export type ResumoMetas = { total: number; feitas: number; progressoMedio: number; atrasadas: number };

export function resumoMetas(metas: MetaBase[], hoje: string): ResumoMetas {
  const total = metas.length;
  const feitas = metas.filter(metaFeita).length;
  const media = total ? metas.reduce((s, m) => s + progresso(m), 0) / total : 0;
  const atrasadas = metas.filter((m) => m.prazo !== null && m.prazo < hoje && progresso(m) < 1).length;
  return { total, feitas, progressoMedio: media, atrasadas };
}

/** Em aberto primeiro, depois por prazo (sem prazo por último). */
export function ordenarMetas<T extends MetaBase>(metas: T[]): T[] {
  return [...metas].sort((a, b) => {
    const fa = progresso(a) >= 1 ? 1 : 0;
    const fb = progresso(b) >= 1 ? 1 : 0;
    if (fa !== fb) return fa - fb;
    return (a.prazo ?? "9999-12-31").localeCompare(b.prazo ?? "9999-12-31");
  });
}
