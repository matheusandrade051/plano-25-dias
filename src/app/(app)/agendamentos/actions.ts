"use server";

// Ações dos agendamentos de saúde (listas = grupos de revisões, itens = consultas/exames).
// Recebem argumentos simples (chamadas direto do cliente); tudo validado aqui e protegido por RLS.
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { CHECKUP_SUGERIDO, separarNomeData } from "@/lib/saude/revisoes";

const uuid = z.string().uuid();
const nomeLista = z.string().trim().min(1, "Dê um nome à lista.").max(80, "Nome muito longo (máx. 80).");
const nomeItem = z.string().trim().min(1, "Digite a consulta ou exame.").max(120, "Nome muito longo (máx. 120).");
const data = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
  .nullable();
const obs = z
  .string()
  .trim()
  .max(200, "Observação muito longa (máx. 200).")
  .nullable()
  .transform((v) => (v ? v : null));

export type Resultado = { ok: true; id?: string } | { ok: false; erro: string };

function erro(e: unknown, padrao: string): Resultado {
  if (e instanceof z.ZodError) return { ok: false, erro: e.issues[0]?.message ?? padrao };
  return { ok: false, erro: padrao };
}

const revalidar = () => revalidatePath("/agendamentos");

async function topo(userId: string): Promise<number> {
  const { supabase } = await requireUser();
  const { data: p } = await supabase.from("sd_rev_listas").select("posicao").eq("user_id", userId).order("posicao").limit(1).maybeSingle();
  return ((p?.posicao as number | undefined) ?? 1) - 1;
}

// ===== Listas =====

export async function criarLista(nome: string): Promise<Resultado> {
  try {
    const n = nomeLista.parse(nome);
    const { supabase, user } = await requireUser();
    const { data: nova, error } = await supabase.from("sd_rev_listas").insert({ nome: n, posicao: await topo(user.id), user_id: user.id }).select("id").single();
    if (error || !nova) return { ok: false, erro: "Não foi possível criar a lista." };
    revalidar();
    return { ok: true, id: String(nova.id) };
  } catch (e) {
    return erro(e, "Não foi possível criar a lista.");
  }
}

/** Cria a lista sugerida de check-up (sem datas: você agenda cada uma). */
export async function criarCheckupSugerido(): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const nome = `Check-up ${todayISO().slice(0, 4)}`;
    const { data: nova, error } = await supabase.from("sd_rev_listas").insert({ nome, posicao: await topo(user.id), user_id: user.id }).select("id").single();
    if (error || !nova) return { ok: false, erro: "Não foi possível criar a lista." };
    const itens = CHECKUP_SUGERIDO.map((i, posicao) => ({ ...i, importante: Boolean(i.importante), posicao, lista_id: nova.id, user_id: user.id }));
    const { error: e2 } = await supabase.from("sd_rev_itens").insert(itens);
    if (e2) return { ok: false, erro: "A lista foi criada, mas os itens não." };
    revalidar();
    return { ok: true, id: String(nova.id) };
  } catch (e) {
    return erro(e, "Não foi possível criar a lista.");
  }
}

export async function renomearLista(id: string, nome: string): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("sd_rev_listas").update({ nome: nomeLista.parse(nome) }).eq("id", uuid.parse(id)).eq("user_id", user.id);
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
    const { error } = await supabase.from("sd_rev_listas").delete().eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível excluir a lista." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível excluir a lista.");
  }
}

/** Copia a lista (ex.: check-up do próximo ano) com tudo desmarcado e sem datas. */
export async function duplicarLista(id: string, novoNome: string): Promise<Resultado> {
  try {
    const lid = uuid.parse(id);
    const nome = nomeLista.parse(novoNome);
    const { supabase, user } = await requireUser();
    const { data: itens, error: e1 } = await supabase.from("sd_rev_itens").select("nome, obs, importante, posicao").eq("lista_id", lid).eq("user_id", user.id);
    if (e1) return { ok: false, erro: "Lista não encontrada." };
    const { data: nova, error: e2 } = await supabase.from("sd_rev_listas").insert({ nome, posicao: await topo(user.id), user_id: user.id }).select("id").single();
    if (e2 || !nova) return { ok: false, erro: "Não foi possível duplicar a lista." };
    if (itens?.length) {
      const { error: e3 } = await supabase.from("sd_rev_itens").insert(itens.map((i) => ({ ...i, lista_id: nova.id, user_id: user.id })));
      if (e3) return { ok: false, erro: "A lista foi criada, mas os itens não foram copiados." };
    }
    revalidar();
    return { ok: true, id: String(nova.id) };
  } catch (e) {
    return erro(e, "Não foi possível duplicar a lista.");
  }
}

// ===== Itens =====

/** Adiciona "Cardiologista 15/03" (a data no fim vira o agendamento). */
export async function adicionarItem(listaId: string, texto: string): Promise<Resultado> {
  try {
    const lid = uuid.parse(listaId);
    const { nome, data: d } = separarNomeData(String(texto ?? ""), todayISO());
    const { supabase, user } = await requireUser();
    const { data: ult } = await supabase.from("sd_rev_itens").select("posicao").eq("lista_id", lid).order("posicao", { ascending: false }).limit(1).maybeSingle();
    const posicao = ((ult?.posicao as number | undefined) ?? -1) + 1;
    const { data: novo, error } = await supabase
      .from("sd_rev_itens")
      .insert({ nome: nomeItem.parse(nome), data: d, lista_id: lid, posicao, user_id: user.id })
      .select("id")
      .single();
    if (error || !novo) return { ok: false, erro: "Não foi possível adicionar." };
    revalidar();
    return { ok: true, id: String(novo.id) };
  } catch (e) {
    return erro(e, "Não foi possível adicionar.");
  }
}

export async function editarItem(id: string, nome: string, d: string | null, o: string | null): Promise<Resultado> {
  try {
    const dados = { nome: nomeItem.parse(nome), data: data.parse(d || null), obs: obs.parse(o ?? null) };
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("sd_rev_itens").update(dados).eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível salvar." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível salvar.");
  }
}

async function marcar(id: string, campo: "feito" | "importante", v: boolean): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("sd_rev_itens").update({ [campo]: Boolean(v) }).eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível atualizar." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível atualizar.");
  }
}

export async function marcarFeito(id: string, v: boolean): Promise<Resultado> {
  return marcar(id, "feito", v);
}

export async function marcarImportante(id: string, v: boolean): Promise<Resultado> {
  return marcar(id, "importante", v);
}

export async function excluirItem(id: string): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("sd_rev_itens").delete().eq("id", uuid.parse(id)).eq("user_id", user.id);
    if (error) return { ok: false, erro: "Não foi possível excluir." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível excluir.");
  }
}

export async function limparFeitos(listaId: string): Promise<Resultado> {
  try {
    const { supabase, user } = await requireUser();
    const { error } = await supabase.from("sd_rev_itens").delete().eq("lista_id", uuid.parse(listaId)).eq("user_id", user.id).eq("feito", true);
    if (error) return { ok: false, erro: "Não foi possível limpar os feitos." };
    revalidar();
    return { ok: true };
  } catch (e) {
    return erro(e, "Não foi possível limpar os feitos.");
  }
}
