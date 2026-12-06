"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { colegaSchema, idSchema } from "@/lib/agenda/validation";
import { firstError } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function salvarColega(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = colegaSchema.safeParse({
    nome: formData.get("nome"),
    genero: formData.get("genero"),
    email: formData.get("email"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const id = String(formData.get("id") ?? "");
  if (id && !idSchema.safeParse(id).success) return { error: "Registro inválido." };

  try {
    const { supabase, user } = await requireUser();
    const { error } = id
      ? await supabase.from("ag_colegas").update(parsed.data).eq("id", id).eq("user_id", user.id)
      : await supabase.from("ag_colegas").insert({ ...parsed.data, user_id: user.id });
    if (error) {
      // 23505 = nome repetido (unique user_id + nome).
      if (error.code === "23505") return { error: "Já existe um colega com esse nome." };
      return { error: "Não foi possível salvar o colega. Tente de novo." };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro inesperado." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Colega atualizado!" : "Colega adicionado!" };
}

export async function excluirColega(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse(formData.get("id"));
  if (!parsed.success) throw new Error("Colega inválido.");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_colegas").delete().eq("id", parsed.data).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir o colega.");
  revalidatePath("/", "layout");
}
