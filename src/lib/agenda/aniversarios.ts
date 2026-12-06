// Aniversariantes: próximas datas, idade e nome do presente nas Finanças (funções puras).

export type Aniversario = {
  id: string;
  nome: string;
  dia: number;
  mes: number;
  ano: number | null;
  presente: number | null;
  obs: string | null;
};

const pad = (n: number) => String(n).padStart(2, "0");
const bissexto = (a: number) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;

/** Data do aniversário num ano (29/02 cai em 28/02 nos anos não bissextos). */
export function dataNoAno(dia: number, mes: number, ano: number): string {
  const d = mes === 2 && dia === 29 && !bissexto(ano) ? 28 : dia;
  return `${ano}-${pad(mes)}-${pad(d)}`;
}

/** Próxima ocorrência (hoje conta como próxima). */
export function proximaData(a: Pick<Aniversario, "dia" | "mes">, hoje: string): string {
  const ano = Number(hoje.slice(0, 4));
  const esteAno = dataNoAno(a.dia, a.mes, ano);
  return esteAno >= hoje ? esteAno : dataNoAno(a.dia, a.mes, ano + 1);
}

export function diasAte(hoje: string, data: string): number {
  return Math.round((Date.parse(`${data}T00:00:00Z`) - Date.parse(`${hoje}T00:00:00Z`)) / 86_400_000);
}

/** Idade que a pessoa completa na próxima data (null sem ano). */
export function idadeQueFaz(a: Pick<Aniversario, "ano" | "dia" | "mes">, hoje: string): number | null {
  if (!a.ano) return null;
  return Number(proximaData(a, hoje).slice(0, 4)) - a.ano;
}

export type Proximo = Aniversario & { data: string; dias: number; idade: number | null };

/** Aniversários dos próximos N dias (0 = só hoje), do mais perto ao mais longe. */
export function proximos(lista: Aniversario[], hoje: string, ateDias: number): Proximo[] {
  return lista
    .map((a) => {
      const data = proximaData(a, hoje);
      return { ...a, data, dias: diasAte(hoje, data), idade: idadeQueFaz(a, hoje) };
    })
    .filter((a) => a.dias <= ateDias)
    .sort((x, y) => x.dias - y.dias || x.nome.localeCompare(y.nome));
}

/** Todos, na ordem do calendário a partir de hoje. */
export function emOrdem(lista: Aniversario[], hoje: string): Proximo[] {
  return proximos(lista, hoje, 400);
}

export function fmtDiaMes(dia: number, mes: number): string {
  return `${pad(dia)}/${pad(mes)}`;
}

export function quando(dias: number): string {
  if (dias === 0) return "hoje";
  if (dias === 1) return "amanhã";
  return `em ${dias} dias`;
}

/** Nome do item criado na lista de Finanças (o mesmo nome evita agendar duas vezes). */
export function nomePresente(a: Pick<Aniversario, "nome" | "dia" | "mes">): string {
  return `🎁 Presente ${a.nome} (${fmtDiaMes(a.dia, a.mes)})`;
}

/** "15/03" ou "15/03/1990" → dia, mês e ano. */
export function lerData(txt: string): { dia: number; mes: number; ano: number | null } | null {
  const m = txt.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
  if (!m) return null;
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  const ano = m[3] ? Number(m[3]) : null;
  if (mes < 1 || mes > 12 || dia < 1) return null;
  const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mes - 1];
  if (dia > max) return null;
  if (ano !== null && (ano < 1900 || ano > 2100 || (mes === 2 && dia === 29 && !bissexto(ano)))) return null;
  return { dia, mes, ano };
}
