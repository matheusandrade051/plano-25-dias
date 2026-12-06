// Validação (zod) das entradas de Treinos.
import { z } from "zod";
import { isoDate } from "../validation";
import { exercicio } from "./exercicios";

export const idSchema = z.string().uuid({ message: "Identificador inválido." });

export const slugSchema = z
  .string()
  .regex(/^[a-z0-9-]{1,60}$/, "Exercício inválido.")
  .refine((s) => Boolean(exercicio(s)), "Exercício não está no catálogo.");

/** Número com vírgula ou ponto ("62,5"). Vazio = null. */
const kgOpcional = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? Number(v.replace(",", ".")) : null))
  .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 1000), "Carga inválida (0 a 1000 kg).");

export const treinoSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome do treino.").max(60, "Nome muito longo (máx. 60)."),
  foco: z
    .string()
    .trim()
    .max(120, "Foco muito longo (máx. 120).")
    .nullish()
    .transform((v) => (v ? v : null)),
});

export const itemSchema = z.object({
  series: z.coerce.number().int("Séries: número inteiro.").min(1, "Séries: de 1 a 10.").max(10, "Séries: de 1 a 10."),
  reps: z.string().trim().min(1, "Informe as repetições (ex.: 8-12).").max(20, "Repetições: máx. 20 caracteres."),
  descanso_seg: z.coerce.number().int().min(0, "Descanso: 0 a 600 s.").max(600, "Descanso: 0 a 600 s."),
  carga_kg: kgOpcional,
  obs: z
    .string()
    .trim()
    .max(200, "Observação muito longa (máx. 200).")
    .nullish()
    .transform((v) => (v ? v : null)),
});

export const cargaSchema = z.object({
  exercicio: slugSchema,
  data: isoDate,
  carga_kg: z
    .string()
    .trim()
    .min(1, "Informe a carga.")
    .transform((v) => Number(v.replace(",", ".")))
    .refine((v) => Number.isFinite(v) && v >= 0 && v <= 1000, "Carga inválida (0 a 1000 kg)."),
  reps: z.coerce.number().int("Repetições: número inteiro.").min(1, "Repetições: de 1 a 100.").max(100, "Repetições: de 1 a 100."),
  series: z.coerce.number().int().min(1, "Séries: de 1 a 20.").max(20, "Séries: de 1 a 20."),
});
