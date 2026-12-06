"use server";

// Ações das finanças estilo To Do (listas = receitas, itens = despesas).
// Recebem argumentos simples (chamadas direto do cliente); tudo validado aqui e protegido por RLS.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { separarNomeValor } from "@/lib/agenda/fin-listas";

const uuid = z.string().uuid();
const nomeLista = z.string().trim().min(1, "Dê um nome à lista.").max(80, "Nome muito longo (máx. 80).");
const nomeItem = z.string().trim().min(1, "Digite a despesa.").max(120, "Nome muito longo (máx. 120).");
const valor = z.number().min(0).max(999_999_999);

export type Resultado = { ok: true; id?: string } | { ok: false; erro: string };

function erro(e: unknown, padrao: string): Resultado {
  if (e instanceof z.ZodError) return { ok: false, erro: e.issues[0]?.message ?? padrao };
  return { ok: false, erro: padrao };
}

function revalidar() {
  revalidatePath("/agenda/financas");
}

async function proximaPosicao(tabela: "ag_fin_listas" | "ag_fin_itens", filtro: { coluna: string; valor: string }): Promise<number> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from(tabela).select("posicao").eq(filtro.coluna, filtro.valor).order("posicao", { ascending: false }).limit(1).maybeSingle();
  return ((data?.posicao as number | undefined) ?? -1) + 1;
}

// ===== Listas (receitas) =====

/** Cria uma lista a partir de "Quinzena Dezembro 1835" (o número no fim é a receita). Nova lista vai para o topo. */
export async function criarLista(texto: string): Promise<Resultado> {
  try {
    const { nome, valor: v } = separarNomeValor(String(texto ?? ""));
    const dados = { nome: nomeLista.parse(nome), receita: valor.parse(v ?? 0) };
    const { supabase, user } = await requireUser();
    const { data: primeira } = await supabase.from("ag_fin_listas").select("posicao").eq("user_id", user.id).order("posicao").limit(1).maybeSingle();
    const posicao = ((primeira?.posicao as number | undefined) ?? 1) - 1;
    const { data, error } = await supabase.from("ag_fin_listas").insert({ ...dados, posicao, user_id: user.id }).select("id").single();
    if (error) return { ok: false, erro: "Não foi possível criar a lista." };
    revalidar();
    return { ok: true, id: String(data.id) };
  } catch (e) {
    return erro(e, "Não foi possível criar a lista.");
  }
}

export async function editarLista(id: string, nome: string, receita: number): Promise<Resultado> {
  try {
    const dados = { nome: nomeLista.parse(nome), receita: valor.parse(receita) };
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_fin_listas").update(dados).eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível salvar a lista." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível salvar a lista.");
  }
}

export async function excluirLista(id: string): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_fin_listas").delete().eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível excluir a lista." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível excluir a lista.");
  }
}

/** Copia a lista (ex.: para a próxima quinzena) com todas as despesas desmarcadas. */
export async function duplicarLista(id: string, novoNome: string): Promise<Resultado> {
  try {
    const listaId = uuid.parse(id);
    const nome = nomeLista.parse(novoNome);
    const { supabase, user } = await requireUser();
    const { data: orig, error: e1 } = await supabase.from("ag_fin_listas").select("receita").eq("id", listaId).eq("user_id", user.id).maybeSingle();
    if (e1 || !orig) return { ok: false, erro: "Lista não encontrada." };
    const { data: itens } = await supabase.from("ag_fin_itens").select("nome, valor, importante, posicao").eq("lista_id", listaId).eq("user_id", user.id);
    const { data: primeira } = await supabase.from("ag_fin_listas").select("posicao").eq("user_id", user.id).order("posicao").limit(1).maybeSingle();
    const { data: nova, error: e2 } = await supabase
      .from("ag_fin_listas")
      .insert({ nome, receita: orig.receita, posicao: ((primeira?.posicao as number | undefined) ?? 1) - 1, user_id: user.id })
      .select("id")
      .single();
    if (e2 || !nova) return { ok: false, erro: "Não foi possível duplicar a lista." };
    if (itens && itens.length) {
      const { error: e3 } = await supabase.from("ag_fin_itens").insert(itens.map((i) => ({ ...i, pago: false, lista_id: nova.id, user_id: user.id })));
      if (e3) return { ok: false, erro: "A lista foi criada, mas as despesas não foram copiadas." };
    }
    revalidar();
    return { ok: true, id: String(nova.id) };
  } catch (e) {
    return erro(e, "Não foi possível duplicar a lista.");
  }
}

// ===== Itens (despesas) =====

/** Adiciona "Água 88" na lista (o número no fim é o valor; sem número, valor 0). */
export async function adicionarItem(listaId: string, texto: string): Promise<Resultado> {
  try {
    const lid = uuid.parse(listaId);
    const { nome, valor: v } = separarNomeValor(String(texto ?? ""));
    const dados = { nome: nomeItem.parse(nome), valor: valor.parse(v ?? 0) };
    const { supabase, user } = await requireUser();
    const posicao = await proximaPosicao("ag_fin_itens", { coluna: "lista_id", valor: lid });
    const { data, error } = await supabase.from("ag_fin_itens").insert({ ...dados, lista_id: lid, posicao, user_id: user.id }).select("id").single();
    if (error) return { ok: false, erro: "Não foi possível adicionar a despesa." };
    revalidar();
    return { ok: true, id: String(data.id) };
  } catch (e) {
    return erro(e, "Não foi possível adicionar a despesa.");
  }
}

export async function editarItem(id: string, nome: string, v: number): Promise<Resultado> {
  try {
    const dados = { nome: nomeItem.parse(nome), valor: valor.parse(v) };
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_fin_itens").update(dados).eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível salvar a despesa." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível salvar a despesa.");
  }
}

async function marcar(id: string, campo: "pago" | "importante", v: boolean): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_fin_itens").update({ [campo]: Boolean(v) }).eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível atualizar." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível atualizar.");
  }
}

export async function marcarPago(id: string, pago: boolean): Promise<Resultado> {
  return marcar(id, "pago", pago);
}

export async function marcarImportante(id: string, importante: boolean): Promise<Resultado> {
  return marcar(id, "importante", importante);
}

export async function excluirItem(id: string): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_fin_itens").delete().eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível excluir a despesa." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível excluir a despesa.");
  }
}

/** Remove as despesas já pagas da lista. */
export async function limparPagos(listaId: string): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_fin_itens").delete().eq("lista_id", uuid.parse(listaId)).eq("user_id", user.id).eq("pago", true);
    if (error) return { ok: false, erro: "Não foi possível limpar as pagas." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível limpar as pagas.");
  }
}
