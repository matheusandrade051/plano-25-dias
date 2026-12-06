"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { modelo } from "@/lib/saude/treinos";
import { cargaSchema, idSchema, itemSchema, slugSchema, treinoSchema } from "@/lib/saude/validation";
import { firstError } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const revalidar = () => revalidatePath("/treinos", "layout");

async function proximaPosicao(tabela: "sd_treinos" | "sd_treino_itens", filtro: Record<string, string>): Promise<number> {
  const { supabase } = await requireUser();
  let q = supabase.from(tabela).select("posicao");
  for (const [k, v] of Object.entries(filtro)) q = q.eq(k, v);
  const { data } = await q.order("posicao", { ascending: false }).limit(1).maybeSingle();
  return ((data?.posicao as number | undefined) ?? -1) + 1;
}

/** Copia um modelo recomendado para os treinos do usuário. */
export async function usarModelo(formData: FormData): Promise<void> {
  const m = modelo(String(formData.get("modelo") ?? ""));
  if (!m) throw new Error("Modelo inválido.");
  const { supabase, user } = await requireUser();
  let posicao = await proximaPosicao("sd_treinos", { user_id: user.id });
  let primeiro = "";
  for (const t of m.treinos) {
    const { data, error } = await supabase
      .from("sd_treinos")
      .insert({ nome: t.nome, foco: t.foco, posicao: posicao++, user_id: user.id })
      .select("id")
      .single();
    if (error || !data) throw new Error("Não foi possível criar o treino.");
    primeiro ||= String(data.id);
    const itens = t.itens.map((x, p) => ({
      treino_id: data.id,
      user_id: user.id,
      exercicio: x.ex,
      series: x.series,
      reps: x.reps,
      descanso_seg: x.descanso,
      posicao: p,
    }));
    const { error: e2 } = await supabase.from("sd_treino_itens").insert(itens);
    if (e2) throw new Error("Não foi possível copiar os exercícios do modelo.");
  }
  revalidar();
  redirect(`/treinos?treino=${primeiro}`);
}

export async function criarTreino(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = treinoSchema.safeParse({ nome: formData.get("nome"), foco: formData.get("foco") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  let id = "";
  try {
    const { supabase, user } = await requireUser();
    const posicao = await proximaPosicao("sd_treinos", { user_id: user.id });
    const { data, error } = await supabase.from("sd_treinos").insert({ ...parsed.data, posicao, user_id: user.id }).select("id").single();
    if (error || !data) return { error: "Não foi possível criar o treino. Tente de novo." };
    id = String(data.id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro inesperado." };
  }
  revalidar();
  redirect(`/treinos?treino=${id}`);
}

export async function editarTreino(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = idSchema.safeParse(formData.get("id"));
  const parsed = treinoSchema.safeParse({ nome: formData.get("nome"), foco: formData.get("foco") });
  if (!id.success) return { error: "Treino inválido." };
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("sd_treinos").update(parsed.data).eq("id", id.data).eq("user_id", user.id);
    if (error) return { error: "Não foi possível salvar. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro inesperado." };
  }
  revalidar();
  return { ok: true, message: "Treino salvo!" };
}

export async function excluirTreino(formData: FormData): Promise<void> {
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) throw new Error("Treino inválido.");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("sd_treinos").delete().eq("id", id.data).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir o treino.");
  revalidar();
  redirect("/treinos");
}

/** Adiciona um exercício do catálogo a um treino. */
export async function adicionarExercicio(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const treino = idSchema.safeParse(formData.get("treino_id"));
  const ex = slugSchema.safeParse(formData.get("exercicio"));
  if (!treino.success) return { error: "Escolha um treino." };
  if (!ex.success) return { error: firstError(ex.error) };
  const parsed = itemSchema.safeParse({
    series: formData.get("series") ?? "3",
    reps: formData.get("reps") ?? "10-12",
    descanso_seg: formData.get("descanso_seg") ?? "90",
    carga_kg: formData.get("carga_kg"),
    obs: formData.get("obs"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    const { supabase, user } = await requireUser();
    const posicao = await proximaPosicao("sd_treino_itens", { treino_id: treino.data });
    const { error } = await supabase
      .from("sd_treino_itens")
      .insert({ ...parsed.data, exercicio: ex.data, treino_id: treino.data, posicao, user_id: user.id });
    if (error) return { error: "Não foi possível adicionar. Confira se o treino ainda existe." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro inesperado." };
  }
  revalidar();
  return { ok: true, message: "Exercício adicionado ao treino!" };
}

export async function editarItem(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return { error: "Exercício inválido." };
  const parsed = itemSchema.safeParse({
    series: formData.get("series"),
    reps: formData.get("reps"),
    descanso_seg: formData.get("descanso_seg"),
    carga_kg: formData.get("carga_kg"),
    obs: formData.get("obs"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("sd_treino_itens").update(parsed.data).eq("id", id.data).eq("user_id", user.id);
    if (error) return { error: "Não foi possível salvar. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro inesperado." };
  }
  revalidar();
  return { ok: true, message: "Salvo!" };
}

export async function excluirItem(formData: FormData): Promise<void> {
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) throw new Error("Exercício inválido.");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("sd_treino_itens").delete().eq("id", id.data).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível remover o exercício.");
  revalidar();
}

/** Sobe ou desce um exercício dentro do treino (renumera para não ter empates). */
export async function moverItem(formData: FormData): Promise<void> {
  const id = idSchema.safeParse(formData.get("id"));
  const direcao = formData.get("direcao");
  if (!id.success || (direcao !== "cima" && direcao !== "baixo")) throw new Error("Pedido inválido.");
  const { supabase, user } = await requireUser();
  const { data: alvo } = await supabase.from("sd_treino_itens").select("treino_id").eq("id", id.data).eq("user_id", user.id).maybeSingle();
  if (!alvo) throw new Error("Exercício não encontrado.");
  const { data, error } = await supabase
    .from("sd_treino_itens")
    .select("id")
    .eq("treino_id", alvo.treino_id)
    .eq("user_id", user.id)
    .order("posicao")
    .order("created_at");
  if (error) throw new Error("Não foi possível reordenar.");
  const ids = (data ?? []).map((x) => String(x.id));
  const i = ids.indexOf(id.data);
  const j = direcao === "cima" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (const [posicao, x] of ids.entries()) {
    const { error: e } = await supabase.from("sd_treino_itens").update({ posicao }).eq("id", x).eq("user_id", user.id);
    if (e) throw new Error("Não foi possível reordenar.");
  }
  revalidar();
}

/** Registra a carga de hoje (ou de outra data) e atualiza a carga atual do exercício no treino. */
export async function registrarCarga(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = cargaSchema.safeParse({
    exercicio: formData.get("exercicio"),
    data: formData.get("data"),
    carga_kg: formData.get("carga_kg"),
    reps: formData.get("reps"),
    series: formData.get("series") ?? "1",
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const itemId = String(formData.get("item_id") ?? "");
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("sd_cargas").insert({ ...parsed.data, user_id: user.id });
    if (error) return { error: "Não foi possível registrar a carga. Tente de novo." };
    if (itemId && idSchema.safeParse(itemId).success) {
      await supabase.from("sd_treino_itens").update({ carga_kg: parsed.data.carga_kg }).eq("id", itemId).eq("user_id", user.id);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro inesperado." };
  }
  revalidar();
  return { ok: true, message: "Carga registrada! 💪" };
}

export async function excluirCarga(formData: FormData): Promise<void> {
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) throw new Error("Registro inválido.");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("sd_cargas").delete().eq("id", id.data).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir o registro.");
  revalidar();
}
