// Validação (zod) das entradas da área Agenda. Reaproveita os campos de src/lib/validation.ts.
import { z } from "zod";
import { decimalField, isoDate } from "../validation";
import { hm } from "./rotina";
import {
  CATEGORIAS_META,
  CATEGORIAS_ROTINA,
  STATUS_DEMANDA,
  TIPOS_TRANSACAO,
  type CategoriaMeta,
  type CategoriaRotina,
  type StatusDemanda,
  type TipoTransacao,
} from "./types";

const uuid = z.string().uuid({ message: "Identificador inválido." });

/** Texto opcional: vazio vira null. */
function textoOpcional(max: number, mensagem: string) {
  return z
    .string()
    .trim()
    .max(max, mensagem)
    .nullish()
    .transform((v) => (v ? v : null));
}

/** Data opcional: vazio vira null; preenchida precisa ser AAAA-MM-DD válida. */
const dataOpcional = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || isoDate.safeParse(v).success, { message: "Data inválida." });

const horaHHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Horário inválido (use HH:MM).");

/** Checkbox de formulário: "on"/"true" = verdadeiro. */
export const checkbox = z
  .any()
  .transform((v) => v === "on" || v === "true" || v === true);

// ===== Colegas =====
export const colegaSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome do colega.").max(80, "Nome muito longo."),
  genero: z
    .string()
    .nullish()
    .transform((v) => (v === "M" || v === "F" ? v : null)),
  email: z
    .string()
    .trim()
    .max(120, "E-mail muito longo.")
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || z.string().email().safeParse(v).success, { message: "E-mail inválido." }),
});

// ===== Demandas =====
const statusDemanda = z.enum(STATUS_DEMANDA as [StatusDemanda, ...StatusDemanda[]], { message: "Status inválido." });

export const demandaSchema = z.object({
  titulo: z.string().trim().min(1, "Informe a demanda.").max(200, "Título muito longo (máx. 200)."),
  descricao: textoOpcional(2000, "Descrição muito longa (máx. 2000)."),
  setor: textoOpcional(60, "Setor muito longo (máx. 60)."),
  status: statusDemanda,
  prazo: isoDate,
  entrega_real: dataOpcional,
  responsaveis: z.array(uuid),
});

export const subdemandaSchema = z.object({
  titulo: z.string().trim().min(1, "Informe a subdemanda.").max(200, "Título muito longo (máx. 200)."),
  responsavel_id: z
    .string()
    .nullish()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || uuid.safeParse(v).success, { message: "Responsável inválido." }),
});

export const statusSchema = statusDemanda;
export const idSchema = uuid;

// ===== Favoritos =====
export const favoritoSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome do atalho.").max(60, "Nome muito longo (máx. 60)."),
  url: z
    .string()
    .trim()
    .min(1, "Informe o endereço.")
    .max(500, "Endereço muito longo.")
    // Aceita "github.com/x" e completa com https://.
    .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
    .refine((v) => {
      try {
        const u = new URL(v);
        return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".");
      } catch {
        return false;
      }
    }, "Endereço inválido."),
});

// ===== Rotina =====
const categoriaRotina = z.enum(CATEGORIAS_ROTINA as unknown as [CategoriaRotina, ...CategoriaRotina[]], { message: "Categoria inválida." });

const blocoBase = z.object({
  titulo: z.string().trim().min(1, "Informe a atividade.").max(100, "Atividade muito longa (máx. 100)."),
  categoria: categoriaRotina,
  inicio: horaHHMM,
  fim: horaHHMM,
});

export const blocoSchema = blocoBase.refine((v) => hm(v.inicio) < hm(v.fim), {
  message: "O fim precisa ser depois do início.",
  path: ["fim"],
});

export const blocoNovoSchema = blocoBase
  .extend({
    dias: z.array(z.coerce.number().int().min(0).max(6)).min(1, "Marque pelo menos um dia."),
  })
  .refine((v) => hm(v.inicio) < hm(v.fim), { message: "O fim precisa ser depois do início.", path: ["fim"] });

export const diaSchema = z.coerce.number().int().min(0).max(6);

// ===== Metas =====
const categoriaMeta = z.enum(CATEGORIAS_META as unknown as [CategoriaMeta, ...CategoriaMeta[]], { message: "Categoria inválida." });

export const metaSchema = z.object({
  titulo: z.string().trim().min(1, "Informe a meta.").max(200, "Título muito longo (máx. 200)."),
  categoria: categoriaMeta,
  prazo: dataOpcional,
});

export const submetaSchema = z.object({
  titulo: z.string().trim().min(1, "Informe a submeta.").max(200, "Título muito longo (máx. 200)."),
  prazo: dataOpcional,
});

// ===== Finanças =====
const tipoTransacao = z.enum(TIPOS_TRANSACAO as [TipoTransacao, ...TipoTransacao[]], { message: "Tipo inválido." });

export const transacaoSchema = z
  .object({
    tipo: tipoTransacao,
    descricao: z.string().trim().min(1, "Informe a descrição.").max(120, "Descrição muito longa (máx. 120)."),
    valor: decimalField("Valor", 0.01, 999_999_999),
    categoria: z.string().trim().min(1, "Escolha a categoria.").max(60, "Categoria muito longa."),
    subcategoria: textoOpcional(60, "Subcategoria muito longa."),
    data: isoDate,
    recorrente: checkbox,
    data_fim: dataOpcional,
    contracheque: checkbox,
    receita_associada: textoOpcional(120, "Nome da receita muito longo."),
  })
  .refine((v) => !v.recorrente || v.data_fim === null || v.data_fim >= v.data, {
    message: "A data final da recorrência não pode ser anterior à data inicial.",
    path: ["data_fim"],
  });

export const categoriaFinSchema = z.object({
  tipo: tipoTransacao,
  nome: z.string().trim().min(1, "Informe o nome da categoria.").max(60, "Nome muito longo (máx. 60)."),
});

export const subcategoriaSchema = z.string().trim().min(1, "Informe a subcategoria.").max(60, "Nome muito longo (máx. 60).");

export const mesSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido.");
