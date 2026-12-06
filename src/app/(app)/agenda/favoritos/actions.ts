"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { favoritoSchema, idSchema } from "@/lib/agenda/validation";
import { firstError } from "@/lib/validation";
import type { ActionState } from "@/lib/types";

export async function salvarFavorito(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = favoritoSchema.safeParse({ nome: formData.get("nome"), url: formData.get("url") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const id = String(formData.get("id") ?? "");
  if (id && !idSchema.safeParse(id).success) return { error: "Registro inválido." };

  try {
    const { supabase, user } = await requireUser();
    if (id) {
      const { error } = await supabase.from("ag_favoritos").update(parsed.data).eq("id", id).eq("user_id", user.id);
      if (error) return { error: "Não foi possível salvar o favorito. Tente de novo." };
    } else {
      // Novo atalho entra no fim da lista.
      const { data: ultimo } = await supabase
        .from("ag_favoritos")
        .select("posicao")
        .eq("user_id", user.id)
        .order("posicao", { ascending: false })
        .limit(1)
        .maybeSingle();
      const posicao = ((ultimo?.posicao as number | undefined) ?? -1) + 1;
      const { error } = await supabase.from("ag_favoritos").insert({ ...parsed.data, posicao, user_id: user.id });
      if (error) return { error: "Não foi possível adicionar o favorito. Tente de novo." };
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro inesperado." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: id ? "Favorito atualizado!" : "Favorito adicionado!" };
}

export async function excluirFavorito(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse(formData.get("id"));
  if (!parsed.success) throw new Error("Favorito inválido.");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_favoritos").delete().eq("id", parsed.data).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível remover o favorito.");
  revalidatePath("/", "layout");
}

/** Sobe ou desce um atalho uma posição (renumera a lista toda para não ter empates). */
export async function moverFavorito(formData: FormData): Promise<void> {
  const parsed = idSchema.safeParse(formData.get("id"));
  const direcao = formData.get("direcao");
  if (!parsed.success || (direcao !== "cima" && direcao !== "baixo")) throw new Error("Pedido inválido.");
  const { supabase, user } = await requireUser();

  const { data, error } = await supabase
    .from("ag_favoritos")
    .select("id")
    .eq("user_id", user.id)
    .order("posicao", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error("Não foi possível reordenar.");

  const ids = (data ?? []).map((f) => String(f.id));
  const i = ids.indexOf(parsed.data);
  const j = direcao === "cima" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];

  for (const [posicao, id] of ids.entries()) {
    const { error: e } = await supabase.from("ag_favoritos").update({ posicao }).eq("id", id).eq("user_id", user.id);
    if (e) throw new Error("Não foi possível reordenar.");
  }
  revalidatePath("/", "layout");
}
