// Leitura dos treinos (Server Components). Consultas passam pela RLS e filtram por user_id;
// erros viram mensagem genérica (sem vazar detalhe do banco).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { RegistroCarga, Treino, TreinoItem } from "./treinos";

type Linha = Record<string, unknown>;
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

function item(l: Linha): TreinoItem {
  return {
    id: String(l.id),
    treino_id: String(l.treino_id),
    exercicio: String(l.exercicio),
    series: Number(l.series),
    reps: String(l.reps),
    descanso_seg: Number(l.descanso_seg),
    carga_kg: num(l.carga_kg),
    obs: (l.obs as string | null) ?? null,
    posicao: Number(l.posicao),
  };
}

export async function carregarTreinos(supabase: SupabaseClient, userId: string): Promise<Treino[]> {
  const [t, it] = await Promise.all([
    supabase.from("sd_treinos").select("id, nome, foco, posicao, created_at").eq("user_id", userId).order("posicao").order("created_at"),
    supabase.from("sd_treino_itens").select("*").eq("user_id", userId).order("posicao").order("created_at"),
  ]);
  if (t.error || it.error) throw new Error("Não foi possível carregar seus treinos.");
  const itens = (it.data ?? []).map(item);
  return (t.data ?? []).map((l) => ({
    id: String(l.id),
    nome: String(l.nome),
    foco: (l.foco as string | null) ?? null,
    posicao: Number(l.posicao),
    itens: itens.filter((x) => x.treino_id === l.id),
  }));
}

function registro(l: Linha): RegistroCarga {
  return {
    id: String(l.id),
    exercicio: String(l.exercicio),
    data: String(l.data),
    carga_kg: Number(l.carga_kg),
    reps: Number(l.reps),
    series: Number(l.series),
  };
}

/** Registros de carga (de um exercício ou de todos), do mais antigo para o mais novo. */
export async function carregarCargas(supabase: SupabaseClient, userId: string, exercicio?: string): Promise<RegistroCarga[]> {
  let q = supabase.from("sd_cargas").select("id, exercicio, data, carga_kg, reps, series").eq("user_id", userId);
  if (exercicio) q = q.eq("exercicio", exercicio);
  const { data, error } = await q.order("data").order("created_at").limit(5000);
  if (error) throw new Error("Não foi possível carregar a evolução de cargas.");
  return (data ?? []).map(registro);
}

/** Último registro de cada exercício. */
export function ultimosPorExercicio(registros: RegistroCarga[]): Map<string, RegistroCarga> {
  const m = new Map<string, RegistroCarga>();
  for (const r of registros) m.set(r.exercicio, r); // já vem em ordem cronológica
  return m;
}

/** Peso mais recente registrado no app (para o perfil). */
export async function pesoAtual(supabase: SupabaseClient, userId: string): Promise<number | null> {
  const { data } = await supabase.from("weight_logs").select("weight_kg").eq("user_id", userId).order("log_date", { ascending: false }).limit(1).maybeSingle();
  return data ? Number(data.weight_kg) : null;
}
