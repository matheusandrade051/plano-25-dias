// Agendamentos de saúde: data digitada na linha, situação e ordem. Rodar: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { ordenarRev, separarNomeData, situacao, textoPrazo, totaisRev, type ItemRev } from "../src/lib/saude/revisoes";

const HOJE = "2026-12-06";

test("separa nome e data digitados numa linha", () => {
  assert.deepEqual(separarNomeData("Cardiologista 15/12", HOJE), { nome: "Cardiologista", data: "2026-12-15" });
  assert.deepEqual(separarNomeData("Dentista 15/03", HOJE), { nome: "Dentista", data: "2027-03-15" }); // já passou → próximo ano
  assert.deepEqual(separarNomeData("Exame de sangue dia 2/1/2027", HOJE), { nome: "Exame de sangue", data: "2027-01-02" });
  assert.deepEqual(separarNomeData("Oftalmo 10/02/27", HOJE), { nome: "Oftalmo", data: "2027-02-10" });
  assert.deepEqual(separarNomeData("Vacina da gripe", HOJE), { nome: "Vacina da gripe", data: null });
  assert.deepEqual(separarNomeData("Consulta 31/02", HOJE), { nome: "Consulta 31/02", data: null }); // data inválida
});

const it = (p: Partial<ItemRev> & { id: string }): ItemRev => ({ lista_id: "l", nome: p.id, data: null, obs: null, feito: false, importante: false, posicao: 0, ...p });

test("situação e texto do prazo", () => {
  assert.equal(situacao(it({ id: "a", data: "2026-12-01" }), HOJE), "atrasado");
  assert.equal(textoPrazo(it({ id: "a", data: "2026-12-01" }), HOJE), "atrasado 5 dias");
  assert.equal(situacao(it({ id: "b", data: HOJE }), HOJE), "hoje");
  assert.equal(textoPrazo(it({ id: "c", data: "2026-12-07" }), HOJE), "amanhã");
  assert.equal(situacao(it({ id: "c", data: "2026-12-10" }), HOJE), "breve");
  assert.equal(situacao(it({ id: "d", data: "2027-03-01" }), HOJE), "agendado");
  assert.equal(textoPrazo(it({ id: "d", data: "2027-03-01" }), HOJE), "01/03/2027");
  assert.equal(situacao(it({ id: "e" }), HOJE), "sem_data");
  assert.equal(situacao(it({ id: "f", data: "2026-12-01", feito: true }), HOJE), "feito");
});

test("totais e ordem: atrasados primeiro, sem data no fim", () => {
  const itens = [
    it({ id: "semdata" }),
    it({ id: "marco", data: "2027-03-01" }),
    it({ id: "atrasado", data: "2026-11-20" }),
    it({ id: "semana", data: "2026-12-10" }),
    it({ id: "feito", data: "2026-10-01", feito: true }),
  ];
  const t = totaisRev(itens, HOJE);
  assert.deepEqual([t.total, t.feitos, t.atrasados, t.proximos, t.semData, t.proxima?.id], [5, 1, 1, 1, 1, "semana"]);
  assert.deepEqual(ordenarRev(itens).pendentes.map((i) => i.id), ["atrasado", "semana", "marco", "semdata"]);
  assert.deepEqual(ordenarRev(itens).feitos.map((i) => i.id), ["feito"]);
});
