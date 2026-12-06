"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { mesDeData } from "@/lib/agenda/financas";
import { CATEGORIAS_DESPESA_PADRAO, CATEGORIAS_RECEITA_PADRAO } from "@/lib/agenda/types";
import { categoriaFinSchema, idSchema, mesSchema, subcategoriaSchema, transacaoSchema } from "@/lib/agenda/validation";
import { firstError } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const ERRO_GENERICO = "Erro inesperado.";

function id(formData: FormData, campo = "id"): string {
  const parsed = idSchema.safeParse(formData.get(campo));
  if (!parsed.success) throw new Error("Registro inválido.");
  return parsed.data;
}

// ===== Transações =====

export async function salvarTransacao(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = transacaoSchema.safeParse({
    tipo: formData.get("tipo"),
    descricao: formData.get("descricao"),
    valor: formData.get("valor"),
    categoria: formData.get("categoria"),
    subcategoria: formData.get("subcategoria"),
    data: formData.get("data"),
    recorrente: formData.get("recorrente"),
    data_fim: formData.get("data_fim"),
    contracheque: formData.get("contracheque"),
    receita_associada: formData.get("receita_associada"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const transacaoId = String(formData.get("id") ?? "");
  if (transacaoId && !idSchema.safeParse(transacaoId).success) return { error: "Registro inválido." };

  const t = parsed.data;
  const linha = {
    tipo: t.tipo,
    descricao: t.descricao,
    valor: t.valor,
    categoria: t.categoria,
    subcategoria: t.subcategoria,
    data: t.data,
    recorrente: t.recorrente,
    data_fim: t.recorrente ? t.data_fim : null,
    contracheque: t.contracheque,
    // Só despesas se vinculam a uma receita.
    receita_associada: t.tipo === "despesa" ? t.receita_associada : null,
  };

  try {
    const { supabase, user } = await requireUser();
    const { error } = transacaoId
      ? await supabase.from("ag_fin_transacoes").update(linha).eq("id", transacaoId).eq("user_id", user.id)
      : await supabase.from("ag_fin_transacoes").insert({ ...linha, user_id: user.id });
    if (error) return { error: "Não foi possível salvar a transação. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  redirect(`/agenda/financas/mensal?mes=${mesDeData(t.data)}`);
}

export async function excluirTransacao(formData: FormData): Promise<void> {
  const transacaoId = id(formData);
  const mes = mesSchema.safeParse(formData.get("mes"));
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_fin_transacoes").delete().eq("id", transacaoId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir a transação.");
  revalidatePath("/", "layout");
  redirect(mes.success ? `/agenda/financas/mensal?mes=${mes.data}` : "/agenda/financas/mensal");
}

/** Marca/desmarca "paga". Recorrente: vale só para o mês; não recorrente: coluna "pago". */
export async function alternarPago(formData: FormData): Promise<void> {
  const transacaoId = id(formData);
  const mes = mesSchema.safeParse(formData.get("mes"));
  if (!mes.success) throw new Error("Mês inválido.");
  const pago = formData.get("pago") === "true";

  const { supabase, user } = await requireUser();
  const { data: t, error: e0 } = await supabase.from("ag_fin_transacoes").select("recorrente").eq("id", transacaoId).eq("user_id", user.id).maybeSingle();
  if (e0 || !t) throw new Error("Não foi possível atualizar o pagamento.");

  const { error } = t.recorrente
    ? await supabase.from("ag_fin_pagamentos").upsert({ transacao_id: transacaoId, mes: mes.data, pago, user_id: user.id }, { onConflict: "transacao_id,mes" })
    : await supabase.from("ag_fin_transacoes").update({ pago }).eq("id", transacaoId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível atualizar o pagamento.");
  revalidatePath("/", "layout");
}

// ===== Categorias =====

export async function criarCategoriasPadrao(): Promise<void> {
  const { supabase, user } = await requireUser();
  const linhas = [
    ...CATEGORIAS_RECEITA_PADRAO.map((nome) => ({ user_id: user.id, tipo: "receita", nome })),
    ...CATEGORIAS_DESPESA_PADRAO.map((nome) => ({ user_id: user.id, tipo: "despesa", nome })),
  ];
  const { error } = await supabase.from("ag_fin_categorias").upsert(linhas, { onConflict: "user_id,tipo,nome", ignoreDuplicates: true });
  if (error) throw new Error("Não foi possível criar as categorias.");
  revalidatePath("/", "layout");
}

export async function adicionarCategoria(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = categoriaFinSchema.safeParse({ tipo: formData.get("tipo"), nome: formData.get("nome") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_fin_categorias").insert({ ...parsed.data, user_id: user.id });
    if (error) {
      if (error.code === "23505") return { error: "Essa categoria já existe." };
      return { error: "Não foi possível salvar a categoria. Tente de novo." };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Categoria adicionada!" };
}

export async function excluirCategoria(formData: FormData): Promise<void> {
  const categoriaId = id(formData);
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_fin_categorias").delete().eq("id", categoriaId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir a categoria.");
  revalidatePath("/", "layout");
}

export async function adicionarSubcategoria(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const categoriaId = idSchema.safeParse(formData.get("id"));
  if (!categoriaId.success) return { error: "Registro inválido." };
  const nome = subcategoriaSchema.safeParse(formData.get("nome"));
  if (!nome.success) return { error: firstError(nome.error) };
  try {
    const { supabase, user } = await requireUser();
    const { data, error: e0 } = await supabase.from("ag_fin_categorias").select("subcategorias").eq("id", categoriaId.data).eq("user_id", user.id).maybeSingle();
    if (e0 || !data) return { error: "Não foi possível salvar a subcategoria. Tente de novo." };
    const atuais = (data.subcategorias as string[] | null) ?? [];
    if (atuais.includes(nome.data)) return { error: "Essa subcategoria já existe." };
    const { error } = await supabase.from("ag_fin_categorias").update({ subcategorias: [...atuais, nome.data] }).eq("id", categoriaId.data).eq("user_id", user.id);
    if (error) return { error: "Não foi possível salvar a subcategoria. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Subcategoria adicionada!" };
}

export async function removerSubcategoria(formData: FormData): Promise<void> {
  const categoriaId = id(formData);
  const nome = subcategoriaSchema.safeParse(formData.get("nome"));
  if (!nome.success) throw new Error("Subcategoria inválida.");
  const { supabase, user } = await requireUser();
  const { data, error: e0 } = await supabase.from("ag_fin_categorias").select("subcategorias").eq("id", categoriaId).eq("user_id", user.id).maybeSingle();
  if (e0 || !data) throw new Error("Não foi possível remover a subcategoria.");
  const restantes = ((data.subcategorias as string[] | null) ?? []).filter((s) => s !== nome.data);
  const { error } = await supabase.from("ag_fin_categorias").update({ subcategorias: restantes }).eq("id", categoriaId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível remover a subcategoria.");
  revalidatePath("/", "layout");
}
