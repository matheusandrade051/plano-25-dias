// Tipos e constantes da área "Agenda" (demandas, rotina, metas e finanças).

// ===== Demandas =====
export type StatusDemanda = "nao_iniciada" | "em_andamento" | "concluida";
export const STATUS_DEMANDA: StatusDemanda[] = ["nao_iniciada", "em_andamento", "concluida"];
export const STATUS_LABELS: Record<StatusDemanda, string> = {
  nao_iniciada: "Não iniciada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
};
export const STATUS_ICONES: Record<StatusDemanda, string> = {
  nao_iniciada: "⚪",
  em_andamento: "🟡",
  concluida: "🟢",
};

export type Favorito = {
  id: string;
  nome: string;
  url: string;
};

export type Colega = {
  id: string;
  nome: string;
  genero: "M" | "F" | null;
  email: string | null;
};

export type Subdemanda = {
  id: string;
  demanda_id: string;
  titulo: string;
  responsavel_id: string | null;
  feita: boolean;
  feita_em: string | null; // timestamptz ISO
  posicao: number;
};

export type Demanda = {
  id: string;
  titulo: string;
  descricao: string | null;
  setor: string | null;
  status: StatusDemanda;
  prazo: string | null; // AAAA-MM-DD
  entrega_real: string | null; // AAAA-MM-DD
  posicao: number;
  created_at: string;
  updated_at: string;
};

export type DemandaCompleta = Demanda & {
  responsaveis: string[]; // ids de colegas
  subs: Subdemanda[];
};

// ===== Rotina =====
export const DIAS_SEMANA = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"] as const;
export const DIAS_CURTO = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;

export const CATEGORIAS_ROTINA = ["Trabalho", "Reunião", "Estudo", "Treino", "Refeição", "Pessoal", "Descanso", "Outros"] as const;
export type CategoriaRotina = (typeof CATEGORIAS_ROTINA)[number];

/** Mesmas cores do app antigo. */
export const CORES_ROTINA: Record<CategoriaRotina, string> = {
  Trabalho: "#6366f1",
  Reunião: "#0ea5e9",
  Estudo: "#a855f7",
  Treino: "#22c55e",
  Refeição: "#f59e0b",
  Pessoal: "#ec4899",
  Descanso: "#64748b",
  Outros: "#14b8a6",
};

export type BlocoRotina = {
  id: string;
  dia: number; // 0 = segunda ... 6 = domingo
  inicio: string; // HH:MM
  fim: string; // HH:MM
  titulo: string;
  categoria: CategoriaRotina;
};

// ===== Metas =====
export const CATEGORIAS_META = ["Carreira", "Finanças", "Estudos", "Saúde", "Pessoal", "Família", "Outros"] as const;
export type CategoriaMeta = (typeof CATEGORIAS_META)[number];

export type Submeta = {
  id: string;
  meta_id: string;
  titulo: string;
  prazo: string | null;
  concluida: boolean;
  posicao: number;
};

export type Meta = {
  id: string;
  titulo: string;
  categoria: CategoriaMeta;
  prazo: string | null;
  concluida: boolean;
  subs: Submeta[];
};

// ===== Finanças =====
export type TipoTransacao = "receita" | "despesa";
export const TIPOS_TRANSACAO: TipoTransacao[] = ["receita", "despesa"];

export const CATEGORIAS_RECEITA_PADRAO = ["Salário", "Bônus", "Freelance", "Investimentos", "Aluguel recebido", "Outros"];
export const CATEGORIAS_DESPESA_PADRAO = [
  "Moradia",
  "Alimentação",
  "Transporte",
  "Saúde",
  "Educação",
  "Lazer",
  "Assinaturas",
  "Vestuário",
  "Outros",
];

export type CategoriaFin = {
  id: string;
  tipo: TipoTransacao;
  nome: string;
  subcategorias: string[];
};

export type Transacao = {
  id: string;
  tipo: TipoTransacao;
  descricao: string;
  valor: number;
  categoria: string;
  subcategoria: string | null;
  data: string; // AAAA-MM-DD
  recorrente: boolean;
  data_fim: string | null;
  contracheque: boolean;
  pago: boolean;
  receita_associada: string | null;
};

/** Linha exibida em um mês: real, ou projeção de uma recorrente de meses anteriores. */
export type TransacaoMes = Transacao & {
  virtual: boolean;
  /** Pago neste mês (recorrente: pagamento do mês; não recorrente: coluna "pago"). */
  pagoNoMes: boolean;
};
