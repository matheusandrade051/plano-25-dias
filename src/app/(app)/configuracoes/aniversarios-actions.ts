"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { lerData, nomePresente } from "@/lib/agenda/aniversarios";
import { parseValorBR } from "@/lib/agenda/fin-listas";
import type { ActionState } from "@/lib/types";

const uuid = z.string().uuid();

function revalidar() {
  revalidatePath("/", "layout");
}

export async function salvarAniversario(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome) return { error: "Informe o nome." };
  if (nome.length > 80) return { error: "Nome muito longo (máx. 80)." };
  const data = lerData(String(formData.get("data") ?? ""));
  if (!data) return { error: "Data inválida. Use dia/mês, como 15/03 (ou 15/03/1990 para mostrar a idade)." };
  const presenteTxt = String(formData.get("presente") ?? "").trim();
  const presente = presenteTxt ? parseValorBR(presenteTxt) : null;
  if (presenteTxt && presente === null) return { error: "Valor do presente inválido." };
  const obs = String(formData.get("obs") ?? "").trim().slice(0, 200) || null;
  const id = String(formData.get("id") ?? "");
  if (id && !uuid.safeParse(id).success) return { error: "Registro inválido." };

  try {
    const { supabase, user } = await requireUser();
    const dados = { nome, ...data, presente, obs };
    const { error } = id
      ? await supabase.from("ag_aniversarios").update(dados).eq("id", id).eq("user_id", user.id)
      : await supabase.from("ag_aniversarios").insert({ ...dados, user_id: user.id });
    if (error) return { error: "Não foi possível salvar. Tente de novo." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erro inesperado." };
  }
  revalidar();
  return { ok: true, message: id ? "Aniversário atualizado!" : "Aniversariante adicionado! 🎂" };
}

export async function excluirAniversario(formData: FormData): Promise<void> {
  const id = uuid.safeParse(formData.get("id"));
  if (!id.success) throw new Error("Registro inválido.");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("ag_aniversarios").delete().eq("id", id.data).eq("user_id", user.id);
  if (error) throw new Error("Não foi possível excluir.");
  revalidar();
}

/** Põe o presente como despesa (destacada) numa lista de Finanças; não duplica se já estiver lá. */
export async function agendarPresente(formData: FormData): Promise<void> {
  const aid = uuid.safeParse(formData.get("aniversario_id"));
  const lid = uuid.safeParse(formData.get("lista_id"));
  if (!aid.success || !lid.success) throw new Error("Pedido inválido.");
  const { supabase, user } = await requireUser();
  const { data: a } = await supabase.from("ag_aniversarios").select("nome, dia, mes, presente").eq("id", aid.data).eq("user_id", user.id).maybeSingle();
  if (!a) throw new Error("Aniversariante não encontrado.");
  const nome = nomePresente({ nome: String(a.nome), dia: Number(a.dia), mes: Number(a.mes) });
  const { data: existe } = await supabase.from("ag_fin_itens").select("id").eq("lista_id", lid.data).eq("user_id", user.id).eq("nome", nome).maybeSingle();
  if (!existe) {
    const { data: ult } = await supabase.from("ag_fin_itens").select("posicao").eq("lista_id", lid.data).order("posicao", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("ag_fin_itens").insert({
      nome,
      valor: a.presente === null ? 0 : Number(a.presente),
      importante: true,
      lista_id: lid.data,
      posicao: ((ult?.posicao as number | undefined) ?? -1) + 1,
      user_id: user.id,
    });
    if (error) throw new Error("Não foi possível agendar o presente.");
  }
  revalidatePath("/agenda/financas");
}
