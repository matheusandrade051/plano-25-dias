// Minha Saúde — Treinos: tipos, modelos recomendados e regras de evolução de carga (funções puras).
import { exercicio } from "./exercicios";

export type TreinoItem = {
  id: string;
  treino_id: string;
  exercicio: string; // slug do catálogo
  series: number;
  reps: string; // "8-12", "10", "30-45 s", "20 min"
  descanso_seg: number;
  carga_kg: number | null;
  obs: string | null;
  posicao: number;
};

export type Treino = {
  id: string;
  nome: string;
  foco: string | null;
  posicao: number;
  itens: TreinoItem[];
};

export type RegistroCarga = {
  id: string;
  exercicio: string;
  data: string; // AAAA-MM-DD
  carga_kg: number;
  reps: number;
  series: number;
};

// ===== Perfil =====
export const PERFIL = { sexo: "Homem", idade: 28, alturaM: 1.84, pesoKg: 98 } as const;

export function imc(pesoKg: number, alturaM: number): number {
  return Math.round((pesoKg / (alturaM * alturaM)) * 10) / 10;
}

export function classeImc(valor: number): string {
  if (valor < 18.5) return "abaixo do peso";
  if (valor < 25) return "peso normal";
  if (valor < 30) return "sobrepeso";
  if (valor < 35) return "obesidade grau I";
  if (valor < 40) return "obesidade grau II";
  return "obesidade grau III";
}

// ===== Modelos recomendados =====
export type ItemModelo = { ex: string; series: number; reps: string; descanso: number };
export type TreinoModelo = { nome: string; foco: string; itens: ItemModelo[] };
export type Modelo = {
  id: string;
  nome: string;
  frequencia: string;
  nivel: string;
  resumo: string;
  porQue: string;
  recomendado?: boolean;
  treinos: TreinoModelo[];
};

const i = (ex: string, series: number, reps: string, descanso = 90): ItemModelo => ({ ex, series, reps, descanso });

const CARDIO_FINAL = i("eliptico", 1, "20-25 min", 0);

export const MODELOS: Modelo[] = [
  {
    id: "abc",
    nome: "ABC — Empurrar / Puxar / Pernas",
    frequencia: "3x por semana (ou 6x repetindo o ciclo)",
    nivel: "Iniciante a intermediário",
    recomendado: true,
    resumo: "Cada grupo muscular treinado com volume bom, sessões de ~60 min e cardio leve no fim.",
    porQue:
      "Para perder gordura mantendo (e ganhando) músculo: exercícios compostos pesados primeiro, 8–12 repetições na maioria, e cardio de baixo impacto para gastar mais calorias sem castigar os joelhos.",
    treinos: [
      {
        nome: "A — Peito, ombro e tríceps",
        foco: "Empurrar",
        itens: [
          i("supino-reto-barra", 4, "6-10", 120),
          i("supino-inclinado-halteres", 3, "8-12"),
          i("crucifixo-maquina", 3, "12-15", 60),
          i("desenvolvimento-halteres", 3, "8-12"),
          i("elevacao-lateral", 3, "12-15", 60),
          i("triceps-corda", 3, "10-15", 60),
          CARDIO_FINAL,
        ],
      },
      {
        nome: "B — Costas e bíceps",
        foco: "Puxar",
        itens: [
          i("puxada-frente", 4, "8-12", 120),
          i("remada-baixa", 3, "8-12"),
          i("remada-unilateral", 3, "10-12"),
          i("face-pull", 3, "12-15", 60),
          i("rosca-direta", 3, "8-12", 60),
          i("rosca-martelo", 3, "10-12", 60),
          i("esteira-inclinada", 1, "20-25 min", 0),
        ],
      },
      {
        nome: "C — Pernas e abdômen",
        foco: "Pernas",
        itens: [
          i("agachamento-livre", 4, "6-10", 150),
          i("leg-press", 3, "10-12", 120),
          i("terra-romeno", 3, "8-10", 120),
          i("cadeira-extensora", 3, "12-15", 60),
          i("mesa-flexora", 3, "10-12", 60),
          i("panturrilha-pe", 4, "12-15", 60),
          i("prancha", 3, "30-45 s", 45),
          i("bike", 1, "15-20 min", 0),
        ],
      },
    ],
  },
  {
    id: "fullbody",
    nome: "Full body — Corpo inteiro A/B",
    frequencia: "3x por semana alternando A e B (ex.: seg A, qua B, sex A)",
    nivel: "Iniciante / volta à academia",
    resumo: "Corpo todo em cada treino, com máquinas e halteres para aprender os movimentos com segurança.",
    porQue:
      "Ideal para as primeiras 6–8 semanas ou para quem tem pouco tempo: cada músculo é estimulado 3x na semana e a técnica fica sólida antes de pegar pesado na barra.",
    treinos: [
      {
        nome: "Full body A",
        foco: "Corpo inteiro",
        itens: [
          i("leg-press", 3, "10-12", 120),
          i("supino-maquina", 3, "8-12"),
          i("puxada-frente", 3, "8-12"),
          i("desenvolvimento-maquina", 3, "10-12"),
          i("mesa-flexora", 3, "10-12", 60),
          i("prancha", 3, "20-40 s", 45),
          i("bike", 1, "20 min", 0),
        ],
      },
      {
        nome: "Full body B",
        foco: "Corpo inteiro",
        itens: [
          i("agachamento-goblet", 3, "10-12", 120),
          i("supino-inclinado-halteres", 3, "8-12"),
          i("remada-baixa", 3, "10-12"),
          i("elevacao-lateral", 3, "12-15", 60),
          i("elevacao-pelvica", 3, "10-12"),
          i("dead-bug", 3, "10 cada lado", 45),
          i("eliptico", 1, "20 min", 0),
        ],
      },
    ],
  },
  {
    id: "upperlower",
    nome: "Superior / Inferior",
    frequencia: "4x por semana (seg sup, ter inf, qui sup, sex inf)",
    nivel: "Intermediário",
    resumo: "Dois treinos que se repetem 2x na semana: mais frequência para ganhar força.",
    porQue:
      "Quando o ABC já ficou confortável e você treina 4 dias, dividir em superior e inferior dá mais frequência por músculo e progressão de carga mais rápida.",
    treinos: [
      {
        nome: "Superior",
        foco: "Peito, costas, ombros e braços",
        itens: [
          i("supino-reto-barra", 4, "6-8", 150),
          i("remada-curvada", 4, "6-10", 120),
          i("supino-inclinado-halteres", 3, "8-12"),
          i("puxada-triangulo", 3, "8-12"),
          i("elevacao-lateral", 3, "12-15", 60),
          i("rosca-alternada", 2, "10-12", 60),
          i("triceps-frances", 2, "10-12", 60),
        ],
      },
      {
        nome: "Inferior",
        foco: "Pernas, glúteos e abdômen",
        itens: [
          i("agachamento-livre", 4, "6-8", 150),
          i("stiff", 3, "8-10", 120),
          i("bulgaro", 3, "8-10 cada perna", 90),
          i("cadeira-flexora", 3, "10-12", 60),
          i("panturrilha-sentado", 4, "12-15", 60),
          i("abdominal-cabo", 3, "12-15", 60),
          i("esteira-inclinada", 1, "15-20 min", 0),
        ],
      },
    ],
  },
  {
    id: "cardio",
    nome: "Cardio de baixo impacto",
    frequencia: "2 a 4x por semana, nos dias sem musculação ou depois dela",
    nivel: "Todos",
    resumo: "Cardio em zona 2 (dá para conversar) para acelerar a perda de gordura poupando as articulações.",
    porQue:
      "Com 98 kg, corrida todo dia pesa nos joelhos e tornozelos. Bike, elíptico, remo e caminhada inclinada queimam bem e deixam você recuperado para a musculação.",
    treinos: [
      {
        nome: "Cardio",
        foco: "Queima de gordura (zona 2)",
        itens: [i("esteira-inclinada", 1, "30-40 min", 0), i("bike", 1, "20-30 min", 0), i("eliptico", 1, "20-30 min", 0), i("remo", 1, "10-15 min", 0)],
      },
    ],
  },
];

export function modelo(id: string): Modelo | undefined {
  return MODELOS.find((m) => m.id === id);
}

// ===== Evolução de carga =====

/** "8-12" → {min: 8, max: 12} · "10" → {10, 10} · "30-45 s" / "20 min" → null (não é por repetição). */
export function faixaReps(reps: string): { min: number; max: number } | null {
  const t = reps.trim().toLowerCase();
  if (/\b(s|seg|min)\b|\d\s*(s|min)\b/.test(t)) return null;
  const m = t.match(/^(\d{1,3})\s*(?:[-–a]\s*(\d{1,3}))?/);
  if (!m) return null;
  const min = Number(m[1]);
  const max = m[2] ? Number(m[2]) : min;
  return min > 0 && max >= min ? { min, max } : null;
}

const meio = (n: number) => Math.round(n * 2) / 2;

/** 1RM estimado (fórmula de Epley), arredondado a 0,5 kg. */
export function umRM(carga: number, reps: number): number {
  if (carga <= 0 || reps <= 0) return 0;
  return meio(reps === 1 ? carga : carga * (1 + reps / 30));
}

/** Quanto subir de cada vez: pernas aguentam passos maiores. */
export function passoCarga(inferior: boolean, carga: number): number {
  if (inferior) return carga >= 40 ? 5 : 2.5;
  return carga >= 20 ? 2.5 : 1;
}

export type Sugestao = { tipo: "subir" | "manter" | "baixar"; carga: number; texto: string };

/**
 * Dupla progressão: bateu o topo da faixa de repetições → sobe a carga; ficou bem abaixo do mínimo → baixa ~10%;
 * no meio → mantém a carga e tenta +1 repetição.
 */
export function sugerirProxima(slug: string, reps: string, ultimo: Pick<RegistroCarga, "carga_kg" | "reps"> | null): Sugestao | null {
  const ex = exercicio(slug);
  const faixa = faixaReps(reps);
  if (!ultimo || !faixa || ex?.tempo) return null;
  const { carga_kg: carga, reps: feitas } = ultimo;
  if (feitas >= faixa.max) {
    const nova = meio(carga + passoCarga(Boolean(ex?.inferior), carga));
    return { tipo: "subir", carga: nova, texto: `Bateu ${feitas} reps: suba para ${fmtKg(nova)} e volte a ${faixa.min} reps.` };
  }
  if (feitas < faixa.min - 2 && carga > 0) {
    const nova = meio(carga * 0.9);
    return { tipo: "baixar", carga: nova, texto: `Ficou abaixo da faixa: baixe para ${fmtKg(nova)} e capriche na execução.` };
  }
  return { tipo: "manter", carga, texto: `Mantenha ${fmtKg(carga)} e tente ${Math.min(feitas + 1, faixa.max)} reps.` };
}

export function fmtKg(n: number): string {
  return `${n.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`;
}

export type PontoEvolucao = { data: string; carga: number; reps: number; umRM: number };

/** Um ponto por dia: a série mais forte do dia (maior 1RM estimado). Ordem cronológica. */
export function pontosEvolucao(registros: RegistroCarga[]): PontoEvolucao[] {
  const porDia = new Map<string, PontoEvolucao>();
  for (const r of registros) {
    const p = { data: r.data, carga: r.carga_kg, reps: r.reps, umRM: umRM(r.carga_kg, r.reps) };
    const atual = porDia.get(r.data);
    if (!atual || p.umRM > atual.umRM || (p.umRM === atual.umRM && p.carga > atual.carga)) porDia.set(r.data, p);
  }
  return [...porDia.values()].sort((a, b) => a.data.localeCompare(b.data));
}

export type ResumoEvolucao = {
  sessoes: number;
  primeira: PontoEvolucao;
  ultima: PontoEvolucao;
  recordeCarga: number;
  recordeUmRM: number;
  ganhoKg: number;
  ganhoPct: number;
};

export function resumoEvolucao(registros: RegistroCarga[]): ResumoEvolucao | null {
  const pts = pontosEvolucao(registros);
  if (pts.length === 0) return null;
  const primeira = pts[0];
  const ultima = pts[pts.length - 1];
  const ganhoKg = meio(ultima.carga - primeira.carga);
  return {
    sessoes: pts.length,
    primeira,
    ultima,
    recordeCarga: Math.max(...pts.map((p) => p.carga)),
    recordeUmRM: Math.max(...pts.map((p) => p.umRM)),
    ganhoKg,
    ganhoPct: primeira.umRM > 0 ? Math.round(((ultima.umRM - primeira.umRM) / primeira.umRM) * 100) : 0,
  };
}
