"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { deslocar } from "@/lib/agenda/rotina";
import { blocoNovoSchema, blocoSchema, diaSchema, idSchema } from "@/lib/agenda/validation";
import { firstError } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

const ERRO_GENERICO = "Erro inesperado.";

export async function adicionarBloco(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = blocoNovoSchema.safeParse({
    titulo: formData.get("titulo"),
    categoria: formData.get("categoria"),
    inicio: formData.get("inicio"),
    fim: formData.get("fim"),
    dias: formData.getAll("dias").map(String),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const { dias, ...bloco } = parsed.data;
  try {
    const { supabase, user } = await requireUser();
    const linhas = [...new Set(dias)].map((dia) => ({ ...bloco, dia, user_id: user.id }));
    const { error } = await supabase.from("ag_rotina_blocos").insert(linhas);
    if (error) return { error: "Não foi possível salvar a atividade. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Atividade adicionada à rotina!" };
}

export async function salvarBloco(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const blocoId = idSchema.safeParse(formData.get("id"));
  if (!blocoId.success) return { error: "Registro inválido." };
  const dia = diaSchema.safeParse(formData.get("dia"));
  if (!dia.success) return { error: "Dia inválido." };
  const parsed = blocoSchema.safeParse({
    titulo: formData.get("titulo"),
    categoria: formData.get("categoria"),
    inicio: formData.get("inicio"),
    fim: formData.get("fim"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase
      .from("ag_rotina_blocos")
      .update({ ...parsed.data, dia: dia.data })
      .eq("id", blocoId.data)
      .eq("user_id", user.id);
    if (error) return { error: "Não foi possível salvar a atividade. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Atividade atualizada!" };
}

export async function excluirBloco(formData: FormData): Promise<void> {
  const blocoId = idSchema.safeParse(formData.get("id"));
  if (!blocoId.success) throw new Error("Atividade inválida.");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_rotina_blocos").delete().eq("id", blocoId.data).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir a atividade.");
  revalidatePath("/", "layout");
}

const copiarSchema = z.object({
  origem: diaSchema,
  destinos: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Escolha os dias de destino."),
  modo: z.enum(["substituir", "somar"]),
});

/** Copia as atividades de um dia para outros dias. "substituir" apaga antes o que já existia no destino (só depois de copiar). */
export async function copiarDia(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = copiarSchema.safeParse({
    origem: formData.get("origem"),
    destinos: formData.getAll("destinos").map(String),
    modo: formData.get("modo"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { origem, modo } = parsed.data;
  const destinos = [...new Set(parsed.data.destinos)].filter((d) => d !== origem);
  if (destinos.length === 0) return { error: "Escolha dias diferentes do dia de origem." };

  try {
    const { supabase, user } = await requireUser();
    const { data: base, error: e0 } = await supabase
      .from("ag_rotina_blocos")
      .select("inicio, fim, titulo, categoria")
      .eq("user_id", user.id)
      .eq("dia", origem);
    if (e0) return { error: "Não foi possível copiar o dia. Tente de novo." };
    if (!base || base.length === 0) return { error: "O dia de origem não tem atividades para copiar." };

    // Guarda os ids que existem hoje nos dias de destino para apagá-los só depois de copiar.
    let antigos: string[] = [];
    if (modo === "substituir") {
      const { data: velhos, error: e1 } = await supabase.from("ag_rotina_blocos").select("id").eq("user_id", user.id).in("dia", destinos);
      if (e1) return { error: "Não foi possível copiar o dia. Tente de novo." };
      antigos = (velhos ?? []).map((b) => String(b.id));
    }

    const novos = destinos.flatMap((dia) => base.map((b) => ({ ...b, dia, user_id: user.id })));
    const { error: e2 } = await supabase.from("ag_rotina_blocos").insert(novos);
    if (e2) return { error: "Não foi possível copiar o dia. Nada foi alterado." };

    if (antigos.length > 0) {
      const { error: e3 } = await supabase.from("ag_rotina_blocos").delete().eq("user_id", user.id).in("id", antigos);
      if (e3) return { error: "O dia foi copiado, mas não foi possível remover as atividades antigas. Confira a rotina." };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Dia copiado!" };
}

const deslocarSchema = z.object({
  dias: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Marque pelo menos um dia."),
  minutos: z.coerce.number().int().min(-240, "Máximo de 240 minutos.").max(240, "Máximo de 240 minutos.").refine((n) => n !== 0, "Informe os minutos."),
});

/** Desloca todos os horários dos dias escolhidos (negativo adianta). Recusa se algo sair do dia. */
export async function deslocarHorarios(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = deslocarSchema.safeParse({ dias: formData.getAll("dias").map(String), minutos: formData.get("minutos") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    const { supabase, user } = await requireUser();
    const { data: alvo, error: e0 } = await supabase
      .from("ag_rotina_blocos")
      .select("id, inicio, fim")
      .eq("user_id", user.id)
      .in("dia", parsed.data.dias);
    if (e0) return { error: "Não foi possível deslocar os horários. Tente de novo." };
    if (!alvo || alvo.length === 0) return { error: "Nenhuma atividade nesses dias." };

    const novos = deslocar(
      alvo.map((b) => ({ inicio: String(b.inicio).slice(0, 5), fim: String(b.fim).slice(0, 5) })),
      parsed.data.minutos,
    );
    if (!novos) return { error: "Isso empurraria alguma atividade para fora do dia (antes de 00:00 ou depois de 23:59)." };

    for (let i = 0; i < alvo.length; i++) {
      const { error } = await supabase.from("ag_rotina_blocos").update(novos[i]).eq("id", alvo[i].id).eq("user_id", user.id);
      if (error) return { error: "Não foi possível deslocar todos os horários. Confira a rotina e tente de novo." };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : ERRO_GENERICO };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Horários deslocados!" };
}
