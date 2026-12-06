// Leitura dos dados da área Agenda (uso em Server Components). Todas as consultas passam pela RLS
// e filtram também por user_id; em caso de erro lançam mensagem genérica (sem vazar detalhe do banco).
import type { SupabaseClient } from "@supabase/supabase-js";
import { isMesISO } from "./financas";
import type { ItemFin, ListaFin } from "./fin-listas";
import { hhmm } from "./rotina";
import type {
  BlocoRotina,
  CategoriaFin,
  CategoriaMeta,
  CategoriaRotina,
  Colega,
  DemandaCompleta,
  Favorito,
  Meta,
  StatusDemanda,
  Subdemanda,
  Submeta,
  TipoTransacao,
  Transacao,
} from "./types";

type Linha = Record<string, unknown>;

function ou<T>(valor: T | null | undefined, padrao: T): T {
  return valor ?? padrao;
}

/** Listas de finanças (estilo To Do) com seus itens. */
export async function carregarListasFin(supabase: SupabaseClient, userId: string): Promise<ListaFin[]> {
  const [ls, its] = await Promise.all([
    supabase.from("ag_fin_listas").select("id, nome, receita, posicao, created_at").eq("user_id", userId).order("posicao").order("created_at", { ascending: false }),
    supabase.from("ag_fin_itens").select("id, lista_id, nome, valor, pago, importante, posicao").eq("user_id", userId).order("posicao"),
  ]);
  if (ls.error || its.error) throw new Error("Não foi possível carregar as finanças. Tente de novo.");
  const itens: ItemFin[] = (its.data ?? []).map((i: Linha) => ({
    id: String(i.id),
    lista_id: String(i.lista_id),
    nome: String(i.nome),
    valor: Number(i.valor),
    pago: Boolean(i.pago),
    importante: Boolean(i.importante),
    posicao: Number(i.posicao),
  }));
  return (ls.data ?? []).map((l: Linha) => ({
    id: String(l.id),
    nome: String(l.nome),
    receita: Number(l.receita),
    posicao: Number(l.posicao),
    created_at: String(l.created_at),
    itens: itens.filter((i) => i.lista_id === String(l.id)),
  }));
}

export async function carregarFavoritos(supabase: SupabaseClient, userId: string): Promise<Favorito[]> {
  const { data, error } = await supabase
    .from("ag_favoritos")
    .select("id, nome, url")
    .eq("user_id", userId)
    .order("posicao", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error("Não foi possível carregar os favoritos. Tente de novo.");
  return (data ?? []).map((f: Linha) => ({ id: String(f.id), nome: String(f.nome), url: String(f.url) }));
}

export async function carregarColegas(supabase: SupabaseClient, userId: string): Promise<Colega[]> {
  const { data, error } = await supabase
    .from("ag_colegas")
    .select("id, nome, genero, email")
    .eq("user_id", userId)
    .order("nome", { ascending: true });
  if (error) throw new Error("Não foi possível carregar os colegas. Tente de novo.");
  return (data ?? []).map((c: Linha) => ({
    id: String(c.id),
    nome: String(c.nome),
    genero: c.genero === "M" || c.genero === "F" ? c.genero : null,
    email: (c.email as string | null) ?? null,
  }));
}

export async function carregarSetores(supabase: SupabaseClient, userId: string): Promise<string[]> {
  const { data, error } = await supabase.from("ag_setores").select("nome").eq("user_id", userId).order("nome", { ascending: true });
  if (error) throw new Error("Não foi possível carregar os setores. Tente de novo.");
  const nomes = (data ?? []).map((s: Linha) => String(s.nome));
  return nomes.length > 0 ? nomes : ["Real", "Espera"];
}

const COLUNAS_DEMANDA = "id, titulo, descricao, setor, status, prazo, entrega_real, posicao, created_at, updated_at";

function paraSub(s: Linha): Subdemanda {
  return {
    id: String(s.id),
    demanda_id: String(s.demanda_id),
    titulo: String(s.titulo),
    responsavel_id: (s.responsavel_id as string | null) ?? null,
    feita: Boolean(s.feita),
    feita_em: (s.feita_em as string | null) ?? null,
    posicao: Number(ou(s.posicao as number | null, 0)),
  };
}

/** Todas as demandas com responsáveis e subdemandas, em ordem de prioridade. */
export async function carregarDemandas(supabase: SupabaseClient, userId: string): Promise<DemandaCompleta[]> {
  const [dm, sb, rp] = await Promise.all([
    supabase.from("ag_demandas").select(COLUNAS_DEMANDA).eq("user_id", userId).order("posicao", { ascending: true }).order("created_at", { ascending: true }),
    supabase.from("ag_subdemandas").select("id, demanda_id, titulo, responsavel_id, feita, feita_em, posicao").eq("user_id", userId).order("posicao", { ascending: true }),
    supabase.from("ag_demanda_responsaveis").select("demanda_id, colega_id").eq("user_id", userId),
  ]);
  if (dm.error || sb.error || rp.error) throw new Error("Não foi possível carregar as demandas. Tente de novo.");

  const subsPorDemanda = new Map<string, Subdemanda[]>();
  for (const s of (sb.data ?? []) as Linha[]) {
    const sub = paraSub(s);
    subsPorDemanda.set(sub.demanda_id, [...(subsPorDemanda.get(sub.demanda_id) ?? []), sub]);
  }
  const respPorDemanda = new Map<string, string[]>();
  for (const r of (rp.data ?? []) as Linha[]) {
    const id = String(r.demanda_id);
    respPorDemanda.set(id, [...(respPorDemanda.get(id) ?? []), String(r.colega_id)]);
  }

  return ((dm.data ?? []) as Linha[]).map((d) => ({
    id: String(d.id),
    titulo: String(d.titulo),
    descricao: (d.descricao as string | null) ?? null,
    setor: (d.setor as string | null) ?? null,
    status: d.status as StatusDemanda,
    prazo: (d.prazo as string | null) ?? null,
    entrega_real: (d.entrega_real as string | null) ?? null,
    posicao: Number(ou(d.posicao as number | null, 0)),
    created_at: String(d.created_at),
    updated_at: String(d.updated_at),
    responsaveis: respPorDemanda.get(String(d.id)) ?? [],
    subs: subsPorDemanda.get(String(d.id)) ?? [],
  }));
}

export async function carregarDemanda(supabase: SupabaseClient, userId: string, id: string): Promise<DemandaCompleta | null> {
  const [dm, sb, rp] = await Promise.all([
    supabase.from("ag_demandas").select(COLUNAS_DEMANDA).eq("user_id", userId).eq("id", id).maybeSingle(),
    supabase.from("ag_subdemandas").select("id, demanda_id, titulo, responsavel_id, feita, feita_em, posicao").eq("user_id", userId).eq("demanda_id", id).order("posicao", { ascending: true }),
    supabase.from("ag_demanda_responsaveis").select("colega_id").eq("user_id", userId).eq("demanda_id", id),
  ]);
  if (dm.error || sb.error || rp.error) throw new Error("Não foi possível carregar a demanda. Tente de novo.");
  if (!dm.data) return null;
  const d = dm.data as Linha;
  return {
    id: String(d.id),
    titulo: String(d.titulo),
    descricao: (d.descricao as string | null) ?? null,
    setor: (d.setor as string | null) ?? null,
    status: d.status as StatusDemanda,
    prazo: (d.prazo as string | null) ?? null,
    entrega_real: (d.entrega_real as string | null) ?? null,
    posicao: Number(ou(d.posicao as number | null, 0)),
    created_at: String(d.created_at),
    updated_at: String(d.updated_at),
    responsaveis: ((rp.data ?? []) as Linha[]).map((r) => String(r.colega_id)),
    subs: ((sb.data ?? []) as Linha[]).map(paraSub),
  };
}

export async function carregarBlocos(supabase: SupabaseClient, userId: string): Promise<BlocoRotina[]> {
  const { data, error } = await supabase
    .from("ag_rotina_blocos")
    .select("id, dia, inicio, fim, titulo, categoria")
    .eq("user_id", userId)
    .order("dia", { ascending: true })
    .order("inicio", { ascending: true });
  if (error) throw new Error("Não foi possível carregar a rotina. Tente de novo.");
  return ((data ?? []) as Linha[]).map((b) => ({
    id: String(b.id),
    dia: Number(b.dia),
    inicio: hhmm(String(b.inicio)),
    fim: hhmm(String(b.fim)),
    titulo: String(b.titulo),
    categoria: b.categoria as CategoriaRotina,
  }));
}

export async function carregarMetas(supabase: SupabaseClient, userId: string): Promise<Meta[]> {
  const [mt, sm] = await Promise.all([
    supabase.from("ag_metas").select("id, titulo, categoria, prazo, concluida").eq("user_id", userId).order("created_at", { ascending: true }),
    supabase.from("ag_submetas").select("id, meta_id, titulo, prazo, concluida, posicao").eq("user_id", userId).order("posicao", { ascending: true }),
  ]);
  if (mt.error || sm.error) throw new Error("Não foi possível carregar as metas. Tente de novo.");
  const subs = new Map<string, Submeta[]>();
  for (const s of (sm.data ?? []) as Linha[]) {
    const sub: Submeta = {
      id: String(s.id),
      meta_id: String(s.meta_id),
      titulo: String(s.titulo),
      prazo: (s.prazo as string | null) ?? null,
      concluida: Boolean(s.concluida),
      posicao: Number(ou(s.posicao as number | null, 0)),
    };
    subs.set(sub.meta_id, [...(subs.get(sub.meta_id) ?? []), sub]);
  }
  return ((mt.data ?? []) as Linha[]).map((m) => ({
    id: String(m.id),
    titulo: String(m.titulo),
    categoria: m.categoria as CategoriaMeta,
    prazo: (m.prazo as string | null) ?? null,
    concluida: Boolean(m.concluida),
    subs: subs.get(String(m.id)) ?? [],
  }));
}

export async function carregarCategoriasFin(supabase: SupabaseClient, userId: string): Promise<CategoriaFin[]> {
  const { data, error } = await supabase
    .from("ag_fin_categorias")
    .select("id, tipo, nome, subcategorias")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });
  if (error) throw new Error("Não foi possível carregar as categorias. Tente de novo.");
  return ((data ?? []) as Linha[]).map((c) => ({
    id: String(c.id),
    tipo: c.tipo as TipoTransacao,
    nome: String(c.nome),
    subcategorias: (c.subcategorias as string[] | null) ?? [],
  }));
}

function paraTransacao(t: Linha): Transacao {
  return {
    id: String(t.id),
    tipo: t.tipo as TipoTransacao,
    descricao: String(t.descricao),
    valor: Number(t.valor),
    categoria: String(t.categoria),
    subcategoria: (t.subcategoria as string | null) ?? null,
    data: String(t.data),
    recorrente: Boolean(t.recorrente),
    data_fim: (t.data_fim as string | null) ?? null,
    contracheque: Boolean(t.contracheque),
    pago: Boolean(t.pago),
    receita_associada: (t.receita_associada as string | null) ?? null,
  };
}

const COLUNAS_TRANSACAO = "id, tipo, descricao, valor, categoria, subcategoria, data, recorrente, data_fim, contracheque, pago, receita_associada";

/**
 * Transações que podem aparecer em `mes` (AAAA-MM): as do mês e as recorrentes iniciadas até o fim do mês
 * (a projeção é calculada em lib/agenda/financas.ts). Também devolve os pagamentos do mês.
 */
export async function carregarTransacoesDoMes(
  supabase: SupabaseClient,
  userId: string,
  mes: string,
): Promise<{ transacoes: Transacao[]; pagosNoMes: Set<string> }> {
  // O mês entra numa expressão de filtro (.or): só aceita AAAA-MM válido.
  if (!isMesISO(mes)) throw new Error("Mês inválido.");
  const [ano, m] = mes.split("-").map(Number);
  const proximo = m === 12 ? `${ano + 1}-01-01` : `${ano}-${String(m + 1).padStart(2, "0")}-01`;
  const [tx, pg] = await Promise.all([
    supabase
      .from("ag_fin_transacoes")
      .select(COLUNAS_TRANSACAO)
      .eq("user_id", userId)
      .lt("data", proximo)
      .or(`recorrente.eq.true,data.gte.${mes}-01`),
    supabase.from("ag_fin_pagamentos").select("transacao_id").eq("user_id", userId).eq("mes", mes).eq("pago", true),
  ]);
  if (tx.error || pg.error) throw new Error("Não foi possível carregar as finanças. Tente de novo.");
  return {
    transacoes: ((tx.data ?? []) as Linha[]).map(paraTransacao),
    pagosNoMes: new Set(((pg.data ?? []) as Linha[]).map((p) => String(p.transacao_id))),
  };
}

export async function carregarTransacao(supabase: SupabaseClient, userId: string, id: string): Promise<Transacao | null> {
  const { data, error } = await supabase.from("ag_fin_transacoes").select(COLUNAS_TRANSACAO).eq("user_id", userId).eq("id", id).maybeSingle();
  if (error) throw new Error("Não foi possível carregar a transação. Tente de novo.");
  return data ? paraTransacao(data as Linha) : null;
}
