"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { idSchema, metaSchema, submetaSchema } from "@/lib/agenda/validation";
import { firstError } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const ERRO_GENERICO = "Erro inesperado.";

function id(formData: FormData, campo = "id"): string {
  const parsed = idSchema.safeParse(formData.get(campo));
  if (!parsed.success) throw new Error("Registro inválido.");
  return parsed.data;
}

/** Cria a meta; "submetas" aceita uma por linha (opcional). */
export async function criarMeta(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = metaSchema.safeParse({
    titulo: formData.get("titulo"),
    categoria: formData.get("categoria"),
    prazo: formData.get("prazo"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const linhas = String(formData.get("submetas") ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (linhas.length > 50) return { error: "No máximo 50 submetas de uma vez." };
  const subs = linhas.map((titulo) => submetaSchema.safeParse({ titulo, prazo: null }));
  const invalida = subs.find((s) => !s.success);
  if (invalida && !invalida.success) return { error: firstError(invalida.error) };

  try {
    const { supabase, user } = await requireUser();
    const { data, error } = await supabase.from("ag_metas").insert({ ...parsed.data, user_id: user.id }).select("id").single();
    if (error || !data) return { error: "Não foi possível salvar a meta. Tente de novo." };
    if (linhas.length > 0) {
      const { error: e2 } = await supabase
        .from("ag_submetas")
        .insert(linhas.map((titulo, posicao) => ({ user_id: user.id, meta_id: data.id, titulo, posicao })));
      if (e2) return { error: "A meta foi salva, mas não foi possível salvar as submetas. Adicione-as na meta." };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Meta adicionada!" };
}

export async function salvarMeta(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const metaId = idSchema.safeParse(formData.get("id"));
  if (!metaId.success) return { error: "Registro inválido." };
  const parsed = metaSchema.safeParse({
    titulo: formData.get("titulo"),
    categoria: formData.get("categoria"),
    prazo: formData.get("prazo"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_metas").update(parsed.data).eq("id", metaId.data).eq("user_id", user.id);
    if (error) return { error: "Não foi possível salvar a meta. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Meta atualizada!" };
}

/** Marca/desmarca uma meta sem submetas (com submetas ela conclui sozinha). */
export async function alternarMeta(formData: FormData): Promise<void> {
  const metaId = id(formData);
  const concluida = formData.get("concluida") === "true";
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_metas").update({ concluida }).eq("id", metaId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível atualizar a meta.");
  revalidatePath("/", "layout");
}

export async function excluirMeta(formData: FormData): Promise<void> {
  const metaId = id(formData);
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_metas").delete().eq("id", metaId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir a meta.");
  revalidatePath("/", "layout");
}

export async function adicionarSubmeta(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const metaId = idSchema.safeParse(formData.get("meta_id"));
  if (!metaId.success) return { error: "Registro inválido." };
  const parsed = submetaSchema.safeParse({ titulo: formData.get("titulo"), prazo: formData.get("prazo") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    const { supabase, user } = await requireUser();
    const { data: ult } = await supabase.from("ag_submetas").select("posicao").eq("user_id", user.id).eq("meta_id", metaId.data).order("posicao", { ascending: false }).limit(1);
    const posicao = typeof ult?.[0]?.posicao === "number" ? ult[0].posicao + 1 : 0;
    const { error } = await supabase.from("ag_submetas").insert({ ...parsed.data, meta_id: metaId.data, posicao, user_id: user.id });
    if (error) return { error: "Não foi possível adicionar a submeta. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Submeta adicionada!" };
}

export async function salvarSubmeta(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const subId = idSchema.safeParse(formData.get("id"));
  if (!subId.success) return { error: "Registro inválido." };
  const parsed = submetaSchema.safeParse({ titulo: formData.get("titulo"), prazo: formData.get("prazo") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("ag_submetas").update(parsed.data).eq("id", subId.data).eq("user_id", user.id);
    if (error) return { error: "Não foi possível salvar a submeta. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Submeta atualizada!" };
}

export async function alternarSubmeta(formData: FormData): Promise<void> {
  const subId = id(formData);
  const concluida = formData.get("concluida") === "true";
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_submetas").update({ concluida }).eq("id", subId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível atualizar a submeta.");
  revalidatePath("/", "layout");
}

export async function excluirSubmeta(formData: FormData): Promise<void> {
  const subId = id(formData);
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_submetas").delete().eq("id", subId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir a submeta.");
  revalidatePath("/", "layout");
}
