// Regras de negócio das demandas (funções puras, sem acesso a banco).
// Portadas de app.py (_reavalia, toggle de subdemandas, ritmo) do app antigo.
import { addDays, diffDays } from "../dates";
import type { StatusDemanda } from "./types";

export type EstadoEntrega = { status: StatusDemanda; entrega_real: string | null };

/**
 * Depois de marcar/desmarcar subdemandas: tudo feito = Concluída (entrega de hoje, se ainda não havia);
 * começou a fazer = Em andamento; voltou a ter pendente = reaberta.
 */
export function aposMarcarSubs(atual: EstadoEntrega, feitas: number, total: number, hoje: string): EstadoEntrega {
  if (total > 0 && feitas === total) {
    return {
      status: "concluida",
      entrega_real: atual.status !== "concluida" || !atual.entrega_real ? hoje : atual.entrega_real,
    };
  }
  if (feitas > 0 && atual.status === "nao_iniciada") return { status: "em_andamento", entrega_real: atual.entrega_real };
  if (feitas < total && atual.status === "concluida") return { status: "em_andamento", entrega_real: null };
  return atual;
}

/**
 * Depois de mover uma subdemanda entre demandas: tudo feito = Concluída; reaberta se voltou a ter pendente.
 * (Diferente de aposMarcarSubs: não promove "Não iniciada" para "Em andamento".)
 */
export function aposMoverSub(atual: EstadoEntrega, feitas: number, total: number, hoje: string): EstadoEntrega {
  if (total > 0 && feitas === total) {
    return {
      status: "concluida",
      entrega_real: atual.status !== "concluida" || !atual.entrega_real ? hoje : atual.entrega_real,
    };
  }
  if (atual.status === "concluida" && feitas < total) return { status: "em_andamento", entrega_real: null };
  return atual;
}

/** Mover uma demanda de coluna: concluir grava a entrega de hoje; sair de Concluída limpa a entrega. */
export function aposMudarStatus(antigo: EstadoEntrega, novo: StatusDemanda, hoje: string): EstadoEntrega {
  if (antigo.status === novo) return antigo;
  return { status: novo, entrega_real: novo === "concluida" ? hoje : null };
}

/** Nova subdemanda pendente reabre uma demanda concluída. */
export function aposNovaSub(atual: EstadoEntrega): EstadoEntrega {
  if (atual.status === "concluida") return { status: "em_andamento", entrega_real: null };
  return atual;
}

export type RitmoEntrega = {
  diasPorSub: number;
  previsao: string; // AAAA-MM-DD
  folga: number | null; // dias de folga (>= 0) ou atraso (< 0) em relação ao prazo
};

/** Ritmo real: dias desde a criação ÷ subdemandas já concluídas, projetado nas pendentes. */
export function ritmoAtual(params: { criadaEm: string; hoje: string; feitas: number; pendentes: number; prazo: string | null }): RitmoEntrega | null {
  const { criadaEm, hoje, feitas, pendentes, prazo } = params;
  if (feitas <= 0 || pendentes <= 0) return null;
  const dias = Math.max(diffDays(criadaEm, hoje), 1);
  const diasPorSub = dias / feitas;
  const previsao = addDays(hoje, Math.ceil(pendentes * diasPorSub));
  return { diasPorSub, previsao, folga: prazo ? diffDays(previsao, prazo) : null };
}

/** Ordena subdemandas: pendentes primeiro (na ordem de prioridade), concluídas depois. */
export function ordenarSubs<T extends { feita: boolean; posicao: number }>(subs: T[]): T[] {
  const porPosicao = [...subs].sort((a, b) => a.posicao - b.posicao);
  return [...porPosicao.filter((s) => !s.feita), ...porPosicao.filter((s) => s.feita)];
}
