"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { aposMarcarSubs, aposMoverSub, aposMudarStatus, aposNovaSub, type EstadoEntrega } from "@/lib/agenda/demandas";
import { demandaSchema, idSchema, statusSchema, subdemandaSchema } from "@/lib/agenda/validation";
import { firstError } from "@/lib/validation";
import type { StatusDemanda } from "@/lib/agenda/types";
import type { ActionState } from "@/lib/types";

const ERRO_GENERICO = "Erro inesperado.";

function id(formData: FormData, campo = "id"): string {
  const parsed = idSchema.safeParse(formData.get(campo));
  if (!parsed.success) throw new Error("Registro inválido.");
  return parsed.data;
}

async function proximaPosicao(supabase: SupabaseClient, userId: string, status: StatusDemanda): Promise<number> {
  const { data } = await supabase
    .from("ag_demandas")
    .select("posicao")
    .eq("user_id", userId)
    .eq("status", status)
    .order("posicao", { ascending: false })
    .limit(1);
  const maior = data?.[0]?.posicao;
  return typeof maior === "number" ? maior + 1 : 0;
}

/** Memoriza o setor digitado (ignora se já existir). */
async function memorizarSetor(supabase: SupabaseClient, userId: string, setor: string | null) {
  if (!setor) return;
  await supabase.from("ag_setores").upsert({ user_id: userId, nome: setor }, { onConflict: "user_id,nome", ignoreDuplicates: true });
}

/** Sincroniza os responsáveis: apaga os que saíram e insere os que entraram. */
async function sincronizarResponsaveis(supabase: SupabaseClient, userId: string, demandaId: string, novos: string[]): Promise<boolean> {
  const { data, error } = await supabase.from("ag_demanda_responsaveis").select("colega_id").eq("user_id", userId).eq("demanda_id", demandaId);
  if (error) return false;
  const atuais = new Set((data ?? []).map((r) => String(r.colega_id)));
  const alvo = new Set(novos);
  const remover = [...atuais].filter((c) => !alvo.has(c));
  const inserir = [...alvo].filter((c) => !atuais.has(c));
  if (remover.length > 0) {
    const { error: e } = await supabase.from("ag_demanda_responsaveis").delete().eq("user_id", userId).eq("demanda_id", demandaId).in("colega_id", remover);
    if (e) return false;
  }
  if (inserir.length > 0) {
    const { error: e } = await supabase
      .from("ag_demanda_responsaveis")
      .insert(inserir.map((colega_id) => ({ user_id: userId, demanda_id: demandaId, colega_id })));
    if (e) return false;
  }
  return true;
}

/** Recalcula status/entrega da demanda a partir das subdemandas (após marcar ou mover). */
async function reavaliarDemanda(
  supabase: SupabaseClient,
  userId: string,
  demandaId: string,
  modo: "marcar" | "mover",
): Promise<boolean> {
  const [dm, sb] = await Promise.all([
    supabase.from("ag_demandas").select("status, entrega_real").eq("user_id", userId).eq("id", demandaId).maybeSingle(),
    supabase.from("ag_subdemandas").select("feita").eq("user_id", userId).eq("demanda_id", demandaId),
  ]);
  if (dm.error || sb.error || !dm.data) return false;
  const total = sb.data?.length ?? 0;
  const feitas = (sb.data ?? []).filter((s) => s.feita).length;
  const atual: EstadoEntrega = { status: dm.data.status as StatusDemanda, entrega_real: (dm.data.entrega_real as string | null) ?? null };
  const hoje = todayISO();
  const novo = modo === "marcar" ? aposMarcarSubs(atual, feitas, total, hoje) : aposMoverSub(atual, feitas, total, hoje);
  const { error } = await supabase
    .from("ag_demandas")
    .update({ status: novo.status, entrega_real: novo.entrega_real })
    .eq("id", demandaId)
    .eq("user_id", userId);
  return !error;
}

// ===== Demanda =====

export async function salvarDemanda(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = demandaSchema.safeParse({
    titulo: formData.get("titulo"),
    descricao: formData.get("descricao"),
    setor: formData.get("setor"),
    status: formData.get("status"),
    prazo: formData.get("prazo"),
    entrega_real: formData.get("entrega_data"),
    responsaveis: formData.getAll("responsaveis").map(String),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const demandaId = String(formData.get("id") ?? "");
  if (demandaId && !idSchema.safeParse(demandaId).success) return { error: "Registro inválido." };

  const hoje = todayISO();
  const entregaHoje = formData.get("entrega_hoje") === "on";
  const d = parsed.data;
  // Concluída: entrega real = hoje (se o flag estiver marcado) ou a data informada; senão não há entrega.
  const entrega_real = d.status === "concluida" ? (entregaHoje ? hoje : (d.entrega_real ?? hoje)) : null;

  let novoId = demandaId;
  try {
    const { supabase, user } = await requireUser();
    const campos = { titulo: d.titulo, descricao: d.descricao, setor: d.setor, status: d.status, prazo: d.prazo, entrega_real };

    if (demandaId) {
      const { data: antes, error: e0 } = await supabase.from("ag_demandas").select("status").eq("id", demandaId).eq("user_id", user.id).maybeSingle();
      if (e0 || !antes) return { error: "Não foi possível salvar a demanda. Tente de novo." };
      // Mudou de coluna: vai para o fim da nova coluna.
      const extra = antes.status !== d.status ? { posicao: await proximaPosicao(supabase, user.id, d.status) } : {};
      const { error } = await supabase.from("ag_demandas").update({ ...campos, ...extra }).eq("id", demandaId).eq("user_id", user.id);
      if (error) return { error: "Não foi possível salvar a demanda. Tente de novo." };
    } else {
      const posicao = await proximaPosicao(supabase, user.id, d.status);
      const { data, error } = await supabase.from("ag_demandas").insert({ ...campos, posicao, user_id: user.id }).select("id").single();
      if (error || !data) return { error: "Não foi possível salvar a demanda. Tente de novo." };
      novoId = String(data.id);
    }

    if (!(await sincronizarResponsaveis(supabase, user.id, novoId, d.responsaveis))) {
      return { error: "A demanda foi salva, mas não foi possível atualizar os responsáveis. Tente de novo." };
    }
    await memorizarSetor(supabase, user.id, d.setor);
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }

  revalidatePath("/", "layout");
  if (!demandaId) redirect(`/agenda/demandas/${novoId}`);
  return { ok: true, message: "Demanda salva!" };
}

export async function excluirDemanda(formData: FormData): Promise<void> {
  const demandaId = id(formData);
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_demandas").delete().eq("id", demandaId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir a demanda.");
  revalidatePath("/", "layout");
  redirect("/agenda");
}

/** Move a demanda para outra coluna (concluir grava a entrega de hoje) e a coloca no fim dela. */
export async function moverDemanda(formData: FormData): Promise<void> {
  const demandaId = id(formData);
  const status = statusSchema.parse(formData.get("status"));
  const { supabase, user } = await requireUser();
  const { data, error: e0 } = await supabase.from("ag_demandas").select("status, entrega_real").eq("id", demandaId).eq("user_id", user.id).maybeSingle();
  if (e0 || !data) throw new Error("Não foi possível mover a demanda.");
  const novo = aposMudarStatus({ status: data.status as StatusDemanda, entrega_real: (data.entrega_real as string | null) ?? null }, status, todayISO());
  const posicao = await proximaPosicao(supabase, user.id, status);
  const { error } = await supabase
    .from("ag_demandas")
    .update({ status: novo.status, entrega_real: novo.entrega_real, posicao })
    .eq("id", demandaId)
    .eq("user_id", user.id);
  if (error) throw new Error("Não foi possível mover a demanda.");
  revalidatePath("/", "layout");
}

/** Sobe ou desce a demanda na prioridade da própria coluna. */
export async function reordenarDemanda(formData: FormData): Promise<void> {
  const demandaId = id(formData);
  const direcao = formData.get("direcao") === "cima" ? -1 : 1;
  const { supabase, user } = await requireUser();
  const { data: alvo, error: e0 } = await supabase.from("ag_demandas").select("status").eq("id", demandaId).eq("user_id", user.id).maybeSingle();
  if (e0 || !alvo) throw new Error("Não foi possível reordenar a demanda.");
  const { data: coluna, error: e1 } = await supabase
    .from("ag_demandas")
    .select("id, posicao")
    .eq("user_id", user.id)
    .eq("status", alvo.status)
    .order("posicao", { ascending: true })
    .order("created_at", { ascending: true });
  if (e1 || !coluna) throw new Error("Não foi possível reordenar a demanda.");

  const ids = coluna.map((c) => String(c.id));
  const i = ids.indexOf(demandaId);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  // Renumera a coluna inteira (evita empates de posição).
  for (let k = 0; k < ids.length; k++) {
    const antiga = coluna.find((c) => String(c.id) === ids[k])?.posicao;
    if (antiga === k) continue;
    const { error } = await supabase.from("ag_demandas").update({ posicao: k }).eq("id", ids[k]).eq("user_id", user.id);
    if (error) throw new Error("Não foi possível reordenar a demanda.");
  }
  revalidatePath("/", "layout");
}

// ===== Subdemandas =====

export async function adicionarSub(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const demandaId = idSchema.safeParse(formData.get("demanda_id"));
  if (!demandaId.success) return { error: "Registro inválido." };
  const parsed = subdemandaSchema.safeParse({ titulo: formData.get("titulo"), responsavel_id: formData.get("responsavel_id") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const { supabase, user } = await requireUser();
    const { data: dm, error: e0 } = await supabase.from("ag_demandas").select("status, entrega_real").eq("id", demandaId.data).eq("user_id", user.id).maybeSingle();
    if (e0 || !dm) return { error: "Não foi possível adicionar a subdemanda. Tente de novo." };

    const { data: ult } = await supabase.from("ag_subdemandas").select("posicao").eq("user_id", user.id).eq("demanda_id", demandaId.data).order("posicao", { ascending: false }).limit(1);
    const posicao = typeof ult?.[0]?.posicao === "number" ? ult[0].posicao + 1 : 0;
    const { error } = await supabase
      .from("ag_subdemandas")
      .insert({ user_id: user.id, demanda_id: demandaId.data, titulo: parsed.data.titulo, responsavel_id: parsed.data.responsavel_id, posicao });
    if (error) return { error: "Não foi possível adicionar a subdemanda. Tente de novo." };

    // Nova parte pendente reabre uma demanda concluída.
    const novo = aposNovaSub({ status: dm.status as StatusDemanda, entrega_real: (dm.entrega_real as string | null) ?? null });
    if (novo.status !== dm.status) {
      await supabase.from("ag_demandas").update({ status: novo.status, entrega_real: novo.entrega_real }).eq("id", demandaId.data).eq("user_id", user.id);
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Subdemanda adicionada!" };
}

export async function alternarSub(formData: FormData): Promise<void> {
  const subId = id(formData);
  const feita = formData.get("feita") === "true";
  const { supabase, user } = await requireUser();
  const { data: sub, error: e0 } = await supabase.from("ag_subdemandas").select("demanda_id").eq("id", subId).eq("user_id", user.id).maybeSingle();
  if (e0 || !sub) throw new Error("Não foi possível atualizar a subdemanda.");
  const { error } = await supabase
    .from("ag_subdemandas")
    .update({ feita, feita_em: feita ? new Date().toISOString() : null })
    .eq("id", subId)
    .eq("user_id", user.id);
  if (error) throw new Error("Não foi possível atualizar a subdemanda.");
  if (!(await reavaliarDemanda(supabase, user.id, String(sub.demanda_id), "marcar"))) {
    throw new Error("A subdemanda foi atualizada, mas não foi possível recalcular a demanda.");
  }
  revalidatePath("/", "layout");
}

export async function salvarSub(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const subId = idSchema.safeParse(formData.get("id"));
  if (!subId.success) return { error: "Registro inválido." };
  const parsed = subdemandaSchema.safeParse({ titulo: formData.get("titulo"), responsavel_id: formData.get("responsavel_id") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase
      .from("ag_subdemandas")
      .update({ titulo: parsed.data.titulo, responsavel_id: parsed.data.responsavel_id })
      .eq("id", subId.data)
      .eq("user_id", user.id);
    if (error) return { error: "Não foi possível salvar a subdemanda. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Subdemanda salva!" };
}

export async function excluirSub(formData: FormData): Promise<void> {
  const subId = id(formData);
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_subdemandas").delete().eq("id", subId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir a subdemanda.");
  revalidatePath("/", "layout");
}

/** Exclui as demandas concluídas indicadas (as que estão visíveis na coluna) e suas subdemandas. */
export async function limparDemandasConcluidas(formData: FormData): Promise<void> {
  const ids = formData.getAll("ids").map(String);
  if (ids.length === 0 || ids.length > 500 || !ids.every((v) => idSchema.safeParse(v).success)) throw new Error("Pedido inválido.");
  const { supabase, user } = await requireUser();
  // Só apaga se ainda estiver concluída (proteção contra lista antiga na tela).
  const { error } = await supabase.from("ag_demandas").delete().eq("user_id", user.id).eq("status", "concluida").in("id", ids);
  if (error) throw new Error("Não foi possível limpar as demandas concluídas.");
  revalidatePath("/", "layout");
}

/** Limpa subdemandas de uma demanda: só as concluídas ou todas. */
export async function limparSubs(formData: FormData): Promise<void> {
  const demandaId = idSchema.safeParse(formData.get("demanda_id"));
  const modo = formData.get("modo");
  if (!demandaId.success || (modo !== "concluidas" && modo !== "todas")) throw new Error("Pedido inválido.");
  const { supabase, user } = await requireUser();
  let q = supabase.from("ag_subdemandas").delete().eq("user_id", user.id).eq("demanda_id", demandaId.data);
  if (modo === "concluidas") q = q.eq("feita", true);
  const { error } = await q;
  if (error) throw new Error("Não foi possível limpar as subdemandas.");
  revalidatePath("/", "layout");
}

/** Sobe ou desce a subdemanda na prioridade (entre as pendentes da mesma demanda). */
export async function reordenarSub(formData: FormData): Promise<void> {
  const subId = id(formData);
  const direcao = formData.get("direcao") === "cima" ? -1 : 1;
  const { supabase, user } = await requireUser();
  const { data: sub, error: e0 } = await supabase.from("ag_subdemandas").select("demanda_id").eq("id", subId).eq("user_id", user.id).maybeSingle();
  if (e0 || !sub) throw new Error("Não foi possível reordenar.");
  const { data: lista, error: e1 } = await supabase
    .from("ag_subdemandas")
    .select("id, posicao, feita")
    .eq("user_id", user.id)
    .eq("demanda_id", sub.demanda_id)
    .eq("feita", false)
    .order("posicao", { ascending: true })
    .order("created_at", { ascending: true });
  if (e1 || !lista) throw new Error("Não foi possível reordenar.");
  const ids = lista.map((s) => String(s.id));
  const i = ids.indexOf(subId);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  for (let k = 0; k < ids.length; k++) {
    const antiga = lista.find((s) => String(s.id) === ids[k])?.posicao;
    if (antiga === k) continue;
    const { error } = await supabase.from("ag_subdemandas").update({ posicao: k }).eq("id", ids[k]).eq("user_id", user.id);
    if (error) throw new Error("Não foi possível reordenar.");
  }
  revalidatePath("/", "layout");
}

/** Move a subdemanda para outra demanda e reavalia as duas. */
export async function moverSub(formData: FormData): Promise<void> {
  const subId = id(formData);
  const destino = id(formData, "destino_id");
  const { supabase, user } = await requireUser();
  const { data: sub, error: e0 } = await supabase.from("ag_subdemandas").select("demanda_id").eq("id", subId).eq("user_id", user.id).maybeSingle();
  if (e0 || !sub) throw new Error("Não foi possível mover a subdemanda.");
  const origem = String(sub.demanda_id);
  if (origem === destino) return;
  const { data: ult } = await supabase.from("ag_subdemandas").select("posicao").eq("user_id", user.id).eq("demanda_id", destino).order("posicao", { ascending: false }).limit(1);
  const posicao = typeof ult?.[0]?.posicao === "number" ? ult[0].posicao + 1 : 0;
  const { error } = await supabase.from("ag_subdemandas").update({ demanda_id: destino, posicao }).eq("id", subId).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível mover a subdemanda.");
  const okA = await reavaliarDemanda(supabase, user.id, origem, "mover");
  const okB = await reavaliarDemanda(supabase, user.id, destino, "mover");
  if (!okA || !okB) throw new Error("A subdemanda foi movida, mas não foi possível recalcular as demandas.");
  revalidatePath("/", "layout");
}
