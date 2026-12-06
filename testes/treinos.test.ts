// Treinos: regras de evolução de carga, modelos e integridade do catálogo. Rodar: npm test
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { EXERCICIOS, GRUPOS, exercicio, frames, linksVideo } from "../src/lib/saude/exercicios";
import { MODELOS, classeImc, faixaReps, imc, pontosEvolucao, resumoEvolucao, sugerirProxima, umRM, type RegistroCarga } from "../src/lib/saude/treinos";

test("catálogo: slugs únicos, grupo válido, dicas e as duas fotos da animação existem", () => {
  const slugs = new Set<string>();
  for (const e of EXERCICIOS) {
    assert.match(e.slug, /^[a-z0-9-]{1,60}$/, e.slug);
    assert.equal(slugs.has(e.slug), false, `duplicado: ${e.slug}`);
    slugs.add(e.slug);
    assert.ok((GRUPOS as readonly string[]).includes(e.grupo), e.slug);
    assert.ok(e.dicas.length > 0, e.slug);
    for (const f of frames(e)) assert.ok(existsSync(`public${f}`), `falta ${f}`);
  }
});

test("modelos: todo exercício existe no catálogo e as faixas fazem sentido", () => {
  for (const m of MODELOS)
    for (const t of m.treinos)
      for (const it of t.itens) {
        assert.ok(exercicio(it.ex), `${m.id}: ${it.ex}`);
        assert.ok(it.series >= 1 && it.series <= 10);
        assert.ok(it.reps.length <= 20);
      }
  assert.equal(MODELOS.filter((m) => m.recomendado).length, 1);
});

test("perfil: IMC de 98 kg e 1,84 m", () => {
  assert.equal(imc(98, 1.84), 28.9);
  assert.equal(classeImc(28.9), "sobrepeso");
  assert.equal(classeImc(24.9), "peso normal");
});

test("faixa de repetições", () => {
  assert.deepEqual(faixaReps("8-12"), { min: 8, max: 12 });
  assert.deepEqual(faixaReps("10"), { min: 10, max: 10 });
  assert.deepEqual(faixaReps("8-10 cada perna"), { min: 8, max: 10 });
  assert.equal(faixaReps("30-45 s"), null);
  assert.equal(faixaReps("20 min"), null);
  assert.equal(faixaReps("abc"), null);
});

test("1RM estimado (Epley)", () => {
  assert.equal(umRM(100, 1), 100);
  assert.equal(umRM(80, 10), 106.5); // 80 × 1,333 = 106,67 → 106,5
  assert.equal(umRM(0, 10), 0);
});

test("dupla progressão: sobe, mantém ou baixa", () => {
  // superior: bateu 12 em 8-12 com 60 kg → +2,5
  assert.deepEqual(sugerirProxima("supino-reto-barra", "8-12", { carga_kg: 60, reps: 12 })?.carga, 62.5);
  // inferior pesado: +5
  assert.equal(sugerirProxima("leg-press", "10-12", { carga_kg: 120, reps: 12 })?.carga, 125);
  // halter leve: +1
  assert.equal(sugerirProxima("elevacao-lateral", "12-15", { carga_kg: 8, reps: 15 })?.carga, 9);
  // no meio da faixa: mantém
  const m = sugerirProxima("supino-reto-barra", "8-12", { carga_kg: 60, reps: 9 });
  assert.equal(m?.tipo, "manter");
  assert.equal(m?.carga, 60);
  // muito abaixo: baixa 10%
  const b = sugerirProxima("supino-reto-barra", "8-12", { carga_kg: 60, reps: 4 });
  assert.equal(b?.tipo, "baixar");
  assert.equal(b?.carga, 54);
  // sem registro, por tempo ou cardio: sem sugestão
  assert.equal(sugerirProxima("supino-reto-barra", "8-12", null), null);
  assert.equal(sugerirProxima("prancha", "30-45 s", { carga_kg: 0, reps: 1 }), null);
  assert.equal(sugerirProxima("bike", "20 min", { carga_kg: 0, reps: 1 }), null);
});

test("evolução: um ponto por dia (melhor série) e ganho percentual", () => {
  const r = (id: string, data: string, carga_kg: number, reps: number): RegistroCarga => ({ id, exercicio: "supino-reto-barra", data, carga_kg, reps, series: 1 });
  const regs = [r("1", "2026-12-01", 60, 10), r("2", "2026-12-01", 62.5, 6), r("3", "2026-12-08", 65, 10)];
  const p = pontosEvolucao(regs);
  assert.equal(p.length, 2);
  assert.equal(p[0].carga, 60); // 60×10 (1RM 80) vence 62,5×6 (1RM 75)
  const s = resumoEvolucao(regs)!;
  assert.equal(s.sessoes, 2);
  assert.equal(s.ganhoKg, 5);
  assert.equal(s.recordeCarga, 65);
  assert.equal(s.ganhoPct, 8); // 80 → 86,5
  assert.equal(resumoEvolucao([]), null);
});

test("vídeos: links de busca do YouTube", () => {
  const v = linksVideo(exercicio("leg-press")!);
  assert.ok(v.pt.startsWith("https://www.youtube.com/results?search_query="));
  assert.ok(decodeURIComponent(v.pt).includes("Leg press 45° execução correta"));
});
