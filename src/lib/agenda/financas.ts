// Regras de negócio das finanças (funções puras). Portadas de financas.py do app antigo:
// projeção de recorrentes por mês, KPIs (receitas, despesas pagas/projetadas, saldos) e agregação por categoria.
import {
  CATEGORIAS_DESPESA_PADRAO,
  CATEGORIAS_RECEITA_PADRAO,
  type CategoriaFin,
  type TipoTransacao,
  type Transacao,
  type TransacaoMes,
} from "./types";

/** R$ 1.234,56 */
export function fmtBRL(valor: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** Jan/2026 */
export function mesLabel(ano: number, mes: number): string {
  return `${MESES[mes - 1]}/${ano}`;
}

/** "2026-12" válido? */
export function isMesISO(v: string | null | undefined): v is string {
  return !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

export function mesDeData(iso: string): string {
  return iso.slice(0, 7);
}

export function mesAnterior(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
}

export function mesSeguinte(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
}

/**
 * Transações do mês `mes` (AAAA-MM): as reais do mês + projeções das recorrentes iniciadas em meses anteriores
 * (até data_fim, se houver). Não projeta se já existe lançamento real do mês com mesma descrição, categoria e tipo.
 * `pagamentos`: ids de transações recorrentes pagas neste mês.
 */
export function transacoesDoMes(transacoes: Transacao[], mes: string, pagosNoMes: ReadonlySet<string>): TransacaoMes[] {
  const reais: TransacaoMes[] = [];
  const projetadas: TransacaoMes[] = [];

  for (const t of transacoes) {
    if (t.data.startsWith(mes)) {
      reais.push({ ...t, virtual: false, pagoNoMes: t.recorrente ? pagosNoMes.has(t.id) : t.pago });
    } else if (t.recorrente && t.data.slice(0, 7) < mes) {
      if (t.data_fim && t.data_fim.slice(0, 7) < mes) continue;
      const dia = t.data.slice(8, 10) || "01";
      projetadas.push({ ...t, data: `${mes}-${dia}`, virtual: true, pagoNoMes: pagosNoMes.has(t.id) });
    }
  }

  const chave = (t: Transacao) => `${t.descricao.toLowerCase()}|${t.categoria.toLowerCase()}|${t.tipo}`;
  const reaisChaves = new Set(reais.map(chave));
  return [...reais, ...projetadas.filter((v) => !reaisChaves.has(chave(v)))];
}

export type Kpis = {
  receitas: number;
  despesasPagas: number;
  despesasProjetadas: number;
  saldoReal: number;
  saldoProjetado: number;
};

/** Mesmas fórmulas do cabeçalho de KPIs do app antigo. */
export function calcularKpis(txMes: TransacaoMes[]): Kpis {
  const receitas = soma(txMes.filter((t) => t.tipo === "receita"));
  const despesas = txMes.filter((t) => t.tipo === "despesa");
  const despesasPagas = soma(despesas.filter((t) => t.pagoNoMes));
  const despesasProjetadas = soma(despesas.filter((t) => !t.pagoNoMes));
  return {
    receitas,
    despesasPagas,
    despesasProjetadas,
    saldoReal: receitas - despesasPagas,
    saldoProjetado: receitas - despesasPagas - despesasProjetadas,
  };
}

function soma(lista: Array<{ valor: number }>): number {
  // Centavos inteiros evitam erro de ponto flutuante ao somar.
  return lista.reduce((s, t) => s + Math.round(t.valor * 100), 0) / 100;
}

export type LinhaCategoria = { categoria: string; receitas: number; despesas: number; saldo: number };

export type PorCategoria = {
  receitas: Array<{ categoria: string; valor: number }>;
  despesas: Array<{ categoria: string; valor: number }>;
  resumo: LinhaCategoria[];
};

/** Agrega por categoria (maior para o menor) e monta a tabela-resumo (ordem alfabética), como no app antigo. */
export function agregarPorCategoria(txMes: TransacaoMes[]): PorCategoria {
  const rec = new Map<string, number>();
  const des = new Map<string, number>();
  for (const t of txMes) {
    const alvo = t.tipo === "receita" ? rec : des;
    alvo.set(t.categoria, (alvo.get(t.categoria) ?? 0) + Math.round(t.valor * 100));
  }
  const lista = (m: Map<string, number>) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).map(([categoria, c]) => ({ categoria, valor: c / 100 }));
  const todas = [...new Set([...rec.keys(), ...des.keys()])].sort((a, b) => a.localeCompare(b, "pt-BR"));
  return {
    receitas: lista(rec),
    despesas: lista(des),
    resumo: todas.map((categoria) => {
      const r = (rec.get(categoria) ?? 0) / 100;
      const d = (des.get(categoria) ?? 0) / 100;
      return { categoria, receitas: r, despesas: d, saldo: (Math.round(r * 100) - Math.round(d * 100)) / 100 };
    }),
  };
}

/** Despesas vinculadas a cada receita (por descrição) e o saldo da receita depois delas. */
export function vinculosPorReceita(txMes: TransacaoMes[]): Map<string, { despesas: TransacaoMes[]; total: number; saldo: number }> {
  const mapa = new Map<string, TransacaoMes[]>();
  for (const t of txMes) {
    if (t.tipo === "despesa" && t.receita_associada) {
      mapa.set(t.receita_associada, [...(mapa.get(t.receita_associada) ?? []), t]);
    }
  }
  const out = new Map<string, { despesas: TransacaoMes[]; total: number; saldo: number }>();
  for (const [nome, despesas] of mapa) {
    const rec = txMes.find((t) => t.tipo === "receita" && t.descricao === nome);
    const total = soma(despesas);
    out.set(nome, { despesas, total, saldo: rec ? (Math.round(rec.valor * 100) - Math.round(total * 100)) / 100 : -total });
  }
  return out;
}

/** Categorias do tipo; se o usuário ainda não criou nenhuma, usa a lista padrão do app antigo. */
export function categoriasDoTipo(cats: CategoriaFin[], tipo: TipoTransacao): Array<{ nome: string; subcategorias: string[] }> {
  const doTipo = cats.filter((c) => c.tipo === tipo).map((c) => ({ nome: c.nome, subcategorias: c.subcategorias }));
  if (doTipo.length > 0) return doTipo;
  const padrao = tipo === "receita" ? CATEGORIAS_RECEITA_PADRAO : CATEGORIAS_DESPESA_PADRAO;
  return padrao.map((nome) => ({ nome, subcategorias: [] }));
}
