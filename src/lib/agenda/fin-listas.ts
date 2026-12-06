// Finanças no estilo To Do: regras puras (servem no servidor e no navegador).

/** R$ 1.234,56 */
export function fmtBRL(valor: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

export type ItemFin = {
  id: string;
  lista_id: string;
  nome: string;
  valor: number;
  pago: boolean;
  importante: boolean;
  posicao: number;
};

export type ListaFin = {
  id: string;
  nome: string;
  receita: number;
  posicao: number;
  created_at: string;
  itens: ItemFin[];
};

/**
 * Converte um número escrito em pt-BR (ou com ponto decimal) em número.
 * "88" → 88 · "13,64" → 13.64 · "1.835" → 1835 · "1.835,50" → 1835.5 · "13.64" → 13.64 · "R$ 1.835" → 1835
 */
export function parseValorBR(txt: string): number | null {
  let s = txt.trim().replace(/^r\$\s*/i, "").replace(/\s/g, "");
  if (!/^\d[\d.,]*$/.test(s)) return null;
  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ""); // "1.835" = milhar
  }
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n < 1e9 ? Math.round(n * 100) / 100 : null;
}

/**
 * Separa "Nome valor" digitado numa linha, como no To Do: o número no fim vira o valor.
 * "Agua 88" → { nome: "Agua", valor: 88 } · "Spotify 13,64" → 13.64 · "Mercado Pago 1.234,56" → 1234.56
 * Sem número no fim: valor null (o nome fica inteiro).
 */
export function separarNomeValor(texto: string): { nome: string; valor: number | null } {
  const t = texto.trim().replace(/\s+/g, " ");
  const m = t.match(/^(.*\S)\s+(?:R\$\s*)?(\d[\d.,]*)$/i);
  if (m) {
    const valor = parseValorBR(m[2]);
    const nome = m[1].replace(/\s*R\$$/i, "").replace(/[\s:–—-]+$/, "").trim();
    if (valor !== null && nome) return { nome, valor };
  }
  return { nome: t, valor: null };
}

export type TotaisLista = {
  receita: number;
  despesas: number;
  pago: number;
  aPagar: number;
  /** Receita menos todas as despesas (o que sobra no fim). */
  sobra: number;
  /** Receita menos o que já foi pago (o que tem em mãos agora). */
  emCaixa: number;
  qtdItens: number;
  qtdPagos: number;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

export function totaisLista(lista: Pick<ListaFin, "receita" | "itens">): TotaisLista {
  const despesas = r2(lista.itens.reduce((s, i) => s + i.valor, 0));
  const pago = r2(lista.itens.filter((i) => i.pago).reduce((s, i) => s + i.valor, 0));
  return {
    receita: lista.receita,
    despesas,
    pago,
    aPagar: r2(despesas - pago),
    sobra: r2(lista.receita - despesas),
    emCaixa: r2(lista.receita - pago),
    qtdItens: lista.itens.length,
    qtdPagos: lista.itens.filter((i) => i.pago).length,
  };
}

/** Ordem de exibição como no To Do: pendentes (importantes primeiro) e depois as pagas. */
export function ordenarItens(itens: ItemFin[]): { pendentes: ItemFin[]; pagos: ItemFin[] } {
  const porPos = (a: ItemFin, b: ItemFin) => a.posicao - b.posicao;
  const pendentes = itens.filter((i) => !i.pago).sort((a, b) => Number(b.importante) - Number(a.importante) || porPos(a, b));
  const pagos = itens.filter((i) => i.pago).sort(porPos);
  return { pendentes, pagos };
}
