// Finanças estilo To Do: leitura do texto digitado e totais. Rodar: npm test. Dados fictícios.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ordenarItens, parseValorBR, separarNomeValor, totaisLista, type ItemFin } from "../src/lib/agenda/fin-listas";

test("parseValorBR: formatos brasileiros e com ponto", () => {
  assert.equal(parseValorBR("88"), 88);
  assert.equal(parseValorBR("13,64"), 13.64);
  assert.equal(parseValorBR("1.835"), 1835);
  assert.equal(parseValorBR("1.835,50"), 1835.5);
  assert.equal(parseValorBR("13.64"), 13.64);
  assert.equal(parseValorBR("R$ 1.835"), 1835);
  assert.equal(parseValorBR("abc"), null);
  assert.equal(parseValorBR(""), null);
});

test("separarNomeValor: número no fim vira valor", () => {
  assert.deepEqual(separarNomeValor("Agua 88"), { nome: "Agua", valor: 88 });
  assert.deepEqual(separarNomeValor("Spotify 13,64"), { nome: "Spotify", valor: 13.64 });
  assert.deepEqual(separarNomeValor("Mercado Pago 1.234,56"), { nome: "Mercado Pago", valor: 1234.56 });
  assert.deepEqual(separarNomeValor("Quinzena Dezembro 1835"), { nome: "Quinzena Dezembro", valor: 1835 });
  assert.deepEqual(separarNomeValor("Luz - 120"), { nome: "Luz", valor: 120 });
  assert.deepEqual(separarNomeValor("  Internet   R$ 99,90 "), { nome: "Internet", valor: 99.9 });
  assert.deepEqual(separarNomeValor("Presente da mãe"), { nome: "Presente da mãe", valor: null });
  assert.deepEqual(separarNomeValor("2026"), { nome: "2026", valor: null }); // só número: vira nome
});

const item = (id: string, valor: number, pago = false, importante = false, posicao = 0): ItemFin => ({ id, lista_id: "l", nome: id, valor, pago, importante, posicao });

test("totaisLista: receita, despesas, pago, a pagar e sobra", () => {
  const t = totaisLista({ receita: 1835, itens: [item("a", 88, true), item("b", 60), item("c", 13.64, true), item("d", 719)] });
  assert.equal(t.despesas, 880.64);
  assert.equal(t.pago, 101.64);
  assert.equal(t.aPagar, 779);
  assert.equal(t.sobra, 954.36);
  assert.equal(t.emCaixa, 1733.36);
  assert.equal(t.qtdPagos, 2);
});

test("ordenarItens: importantes primeiro, pagas separadas", () => {
  const { pendentes, pagos } = ordenarItens([item("a", 1, false, false, 0), item("b", 1, false, true, 1), item("c", 1, true, false, 2)]);
  assert.deepEqual(pendentes.map((i) => i.id), ["b", "a"]);
  assert.deepEqual(pagos.map((i) => i.id), ["c"]);
});
