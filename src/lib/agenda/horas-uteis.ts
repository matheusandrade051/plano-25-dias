// Estimativa de entrega em horas úteis (segunda a sexta, 07:30 às 17:30) para as subdemandas.
// Porta fiel de agenda.py do app antigo.
//
// Instantes "ingênuos": um Date cujos campos UTC representam o relógio de parede de São Paulo
// (sem conversão de fuso). Assim a aritmética de dias úteis não sofre efeito de horário de verão.

const MIN = 60_000;
const HORA = 3_600_000;
const DIA = 86_400_000;

export const INICIO_MIN = 7 * 60 + 30; // 07:30
export const FIM_MIN = 17 * 60 + 30; // 17:30

/** Relógio de parede atual de São Paulo como instante ingênuo. */
export function agoraSP(agora: Date = new Date()): Date {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(agora);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return new Date(Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")));
}

/** Meia-noite (ingênua) do dia de `dt`. */
function inicioDoDia(dt: Date): number {
  return Math.floor(dt.getTime() / DIA) * DIA;
}

function noDia(diaMs: number, minutos: number): Date {
  return new Date(diaMs + minutos * MIN);
}

function fimDeSemana(diaMs: number): boolean {
  const w = new Date(diaMs).getUTCDay();
  return w === 0 || w === 6;
}

function minutosDoDia(dt: Date): number {
  return (dt.getTime() - inicioDoDia(dt)) / MIN;
}

/** Leva `dt` para dentro do expediente (fim de semana ou fora do horário vai para o próximo início). */
export function proximoUtil(dt: Date): Date {
  let cur = dt;
  for (let i = 0; i < 14; i++) {
    const dia = inicioDoDia(cur);
    const min = minutosDoDia(cur);
    if (fimDeSemana(dia)) cur = noDia(dia + DIA, INICIO_MIN);
    else if (min < INICIO_MIN) cur = noDia(dia, INICIO_MIN);
    else if (min >= FIM_MIN) cur = noDia(dia + DIA, INICIO_MIN);
    else return cur;
  }
  return cur;
}

/** Horas úteis entre dois instantes. */
export function horasEntre(a: Date, b: Date): number {
  if (b.getTime() <= a.getTime()) return 0;
  let total = 0;
  for (let dia = inicioDoDia(a); dia <= inicioDoDia(b); dia += DIA) {
    if (fimDeSemana(dia)) continue;
    const s = Math.max(a.getTime(), dia + INICIO_MIN * MIN);
    const e = Math.min(b.getTime(), dia + FIM_MIN * MIN);
    if (e > s) total += (e - s) / HORA;
  }
  return total;
}

/** `dt` + `h` horas úteis. */
export function somarHoras(dt: Date, h: number): Date {
  let cur = proximoUtil(dt);
  let restante = h;
  let guarda = 0;
  while (restante > 1e-9 && guarda++ < 3650) {
    const dia = inicioDoDia(cur);
    const disponivel = (dia + FIM_MIN * MIN - cur.getTime()) / HORA;
    if (restante <= disponivel) return new Date(cur.getTime() + restante * HORA);
    restante -= disponivel;
    cur = proximoUtil(noDia(dia + DIA, INICIO_MIN));
  }
  return cur;
}

export type FatiaCronograma = { inicio: Date; fim: Date; horas: number };

/**
 * Divide as horas úteis até o fim do expediente do prazo entre `n` subdemandas, na ordem de prioridade.
 * Devolve null se não há tempo.
 */
export function cronograma(n: number, prazoISO: string, agora: Date): { fatias: FatiaCronograma[]; totalHoras: number } | null {
  const inicio = proximoUtil(agora);
  const [y, m, d] = prazoISO.split("-").map(Number);
  const fimPrazo = new Date(Date.UTC(y, m - 1, d) + FIM_MIN * MIN);
  const totalHoras = horasEntre(inicio, fimPrazo);
  if (n <= 0 || totalHoras <= 0) return null;
  const por = totalHoras / n;
  const fatias = Array.from({ length: n }, (_, k) => ({
    inicio: somarHoras(inicio, k * por),
    fim: somarHoras(inicio, (k + 1) * por),
    horas: por,
  }));
  return { fatias, totalHoras };
}

function dois(n: number): string {
  return String(n).padStart(2, "0");
}
function dm(dt: Date): string {
  return `${dois(dt.getUTCDate())}/${dois(dt.getUTCMonth() + 1)}`;
}
function hm(dt: Date): string {
  return `${dois(dt.getUTCHours())}:${dois(dt.getUTCMinutes())}`;
}
function horasTxt(x: number): string {
  return x.toFixed(1).replace(".", ",");
}

export function formataFatia(f: FatiaCronograma): string {
  if (inicioDoDia(f.inicio) === inicioDoDia(f.fim)) {
    return `${dm(f.inicio)} ${hm(f.inicio)}–${hm(f.fim)} (≈ ${horasTxt(f.horas)} h)`;
  }
  return `${dm(f.inicio)} ${hm(f.inicio)} → ${dm(f.fim)} ${hm(f.fim)} (≈ ${horasTxt(f.horas)} h)`;
}
