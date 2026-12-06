// Aniversariantes: próxima data, idade, 29/02 e leitura da data digitada. Rodar: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { lerData, nomePresente, proximaData, proximos, type Aniversario } from "../src/lib/agenda/aniversarios";

const HOJE = "2026-12-06";
const a = (id: string, dia: number, mes: number, ano: number | null = null): Aniversario => ({ id, nome: id, dia, mes, ano, presente: null, obs: null });

test("próxima data: hoje conta, passado vai para o ano seguinte, 29/02 em ano comum", () => {
  assert.equal(proximaData(a("x", 6, 12), HOJE), "2026-12-06");
  assert.equal(proximaData(a("x", 1, 12), HOJE), "2027-12-01");
  assert.equal(proximaData(a("x", 29, 2), HOJE), "2027-02-28");
  assert.equal(proximaData(a("x", 29, 2), "2027-03-01"), "2028-02-29");
});

test("próximos N dias com idade, em ordem", () => {
  const lista = [a("Ana", 20, 12, 1990), a("Bia", 6, 12), a("Caio", 1, 1), a("Duda", 30, 11)];
  const p = proximos(lista, HOJE, 30);
  assert.deepEqual(p.map((x) => [x.nome, x.dias, x.idade]), [["Bia", 0, null], ["Ana", 14, 36], ["Caio", 26, null]]);
});

test("lê a data digitada", () => {
  assert.deepEqual(lerData("15/03"), { dia: 15, mes: 3, ano: null });
  assert.deepEqual(lerData("5/3/1990"), { dia: 5, mes: 3, ano: 1990 });
  assert.deepEqual(lerData("29/02"), { dia: 29, mes: 2, ano: null });
  assert.equal(lerData("29/02/1991"), null);
  assert.equal(lerData("31/04"), null);
  assert.equal(lerData("abc"), null);
});

test("nome do presente nas Finanças", () => {
  assert.equal(nomePresente({ nome: "Mãe", dia: 5, mes: 3 }), "🎁 Presente Mãe (05/03)");
});
