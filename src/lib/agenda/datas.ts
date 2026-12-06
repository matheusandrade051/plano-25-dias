// Datas da Agenda no fuso de São Paulo.
import { TIMEZONE } from "../dates";

/** Converte um timestamptz ISO em data AAAA-MM-DD no fuso de São Paulo. */
export function dataSP(timestamp: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(timestamp));
}

/** Minutos desde 00:00 no relógio de São Paulo. */
export function minutosAgoraSP(agora: Date = new Date()): number {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: TIMEZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(agora);
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return g("hour") * 60 + g("minute");
}
