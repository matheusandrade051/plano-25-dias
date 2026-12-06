// Agendamentos de saúde (revisões) no estilo To Do: regras puras (servem no servidor e no navegador).

export type ItemRev = {
  id: string;
  lista_id: string;
  nome: string;
  data: string | null; // AAAA-MM-DD
  obs: string | null;
  feito: boolean;
  importante: boolean;
  posicao: number;
};

export type ListaRev = {
  id: string;
  nome: string;
  posicao: number;
  itens: ItemRev[];
};

const pad = (n: number) => String(n).padStart(2, "0");

function dataValida(a: number, m: number, d: number): string | null {
  const dt = new Date(Date.UTC(a, m - 1, d));
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${a}-${pad(m)}-${pad(d)}`;
}

/**
 * Separa "Nome data" digitado numa linha: a data no fim vira o agendamento.
 * "Cardiologista 15/03" → 15/03 deste ano (ou do próximo, se já passou) · "Dentista 15/03/2027" · "Exame 15/3/27".
 * Sem data no fim: data null (o nome fica inteiro).
 */
export function separarNomeData(texto: string, hoje: string): { nome: string; data: string | null } {
  const t = texto.trim().replace(/\s+/g, " ");
  const m = t.match(/^(.*\S)\s+(?:em\s+|dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/i);
  if (m) {
    const nome = m[1].replace(/[\s:–—-]+$/, "").replace(/\s+(em|dia)$/i, "").trim();
    const d = Number(m[2]);
    const mes = Number(m[3]);
    let ano = m[4] ? Number(m[4]) : Number(hoje.slice(0, 4));
    if (m[4] && m[4].length === 2) ano += 2000;
    let data = dataValida(ano, mes, d);
    if (data && !m[4] && data < hoje) data = dataValida(ano + 1, mes, d); // "15/03" já passou → próximo ano
    if (data && nome) return { nome, data };
  }
  return { nome: t, data: null };
}

/** Dias entre duas datas AAAA-MM-DD (b - a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export type Situacao = "feito" | "atrasado" | "hoje" | "breve" | "agendado" | "sem_data";

export function situacao(item: Pick<ItemRev, "feito" | "data">, hoje: string): Situacao {
  if (item.feito) return "feito";
  if (!item.data) return "sem_data";
  const d = diasEntre(hoje, item.data);
  if (d < 0) return "atrasado";
  if (d === 0) return "hoje";
  if (d <= 7) return "breve";
  return "agendado";
}

/** "15/03" (mesmo ano) ou "15/03/2027". */
export function fmtData(iso: string, hoje: string): string {
  const base = `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  return iso.slice(0, 4) === hoje.slice(0, 4) ? base : `${base}/${iso.slice(0, 4)}`;
}

/** Texto curto do prazo: "atrasado 3 dias", "hoje", "amanhã", "em 5 dias". */
export function textoPrazo(item: Pick<ItemRev, "feito" | "data">, hoje: string): string {
  if (!item.data) return "";
  const d = diasEntre(hoje, item.data);
  if (item.feito) return fmtData(item.data, hoje);
  if (d < 0) return `atrasado ${-d} dia${d === -1 ? "" : "s"}`;
  if (d === 0) return "hoje";
  if (d === 1) return "amanhã";
  return d <= 60 ? `em ${d} dias` : fmtData(item.data, hoje);
}

export type TotaisRev = { total: number; feitos: number; atrasados: number; proximos: number; semData: number; proxima: ItemRev | null };

export function totaisRev(itens: ItemRev[], hoje: string): TotaisRev {
  const pend = itens.filter((i) => !i.feito);
  const futuras = pend.filter((i) => i.data && i.data >= hoje).sort((a, b) => a.data!.localeCompare(b.data!));
  return {
    total: itens.length,
    feitos: itens.length - pend.length,
    atrasados: pend.filter((i) => situacao(i, hoje) === "atrasado").length,
    proximos: futuras.filter((i) => diasEntre(hoje, i.data!) <= 30).length,
    semData: pend.filter((i) => !i.data).length,
    proxima: futuras[0] ?? null,
  };
}

/** Pendentes: atrasados primeiro, depois por data (sem data no fim), importantes à frente no empate. Feitos depois. */
export function ordenarRev(itens: ItemRev[]): { pendentes: ItemRev[]; feitos: ItemRev[] } {
  const chave = (i: ItemRev) => i.data ?? "9999-12-31";
  const pendentes = itens
    .filter((i) => !i.feito)
    .sort((a, b) => chave(a).localeCompare(chave(b)) || Number(b.importante) - Number(a.importante) || a.posicao - b.posicao);
  const feitos = itens.filter((i) => i.feito).sort((a, b) => (b.data ?? "").localeCompare(a.data ?? "") || a.posicao - b.posicao);
  return { pendentes, feitos };
}

/** Lista sugerida de check-up para adulto (o app cria sem datas; você agenda). */
export const CHECKUP_SUGERIDO: { nome: string; obs: string; importante?: boolean }[] = [
  { nome: "Clínico geral — check-up", obs: "1x por ano. Leve os exames e peça os pedidos do próximo.", importante: true },
  { nome: "Exames de sangue", obs: "Hemograma, glicemia, colesterol, triglicerídeos, TGO/TGP, creatinina, TSH, vitamina D. 1x por ano.", importante: true },
  { nome: "Pressão arterial", obs: "Medir a cada 3–6 meses (farmácia serve)." },
  { nome: "Cardiologista + eletrocardiograma", obs: "Recomendado antes de treino intenso com sobrepeso. Depois, a cada 1–2 anos.", importante: true },
  { nome: "Dentista — limpeza", obs: "A cada 6 meses." },
  { nome: "Oftalmologista", obs: "A cada 1–2 anos." },
  { nome: "Dermatologista — pintas", obs: "1x por ano." },
  { nome: "Nutricionista", obs: "Para ajustar a dieta ao treino e ao déficit calórico." },
  { nome: "Vacinas em dia", obs: "Gripe anual; conferir tétano (10 em 10 anos) e hepatite B." },
];
