// Fila offline: as alterações guardadas no aparelho aparecem por cima dos dados do servidor. Rodar: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { aplicarFila, type OpFila } from "../src/lib/offline/fila";

type Item = { id: string; nome: string; pago: boolean };
type Acao = { tipo: "add"; item: Item } | { tipo: "pago"; id: string; v: boolean } | { tipo: "excluir"; id: string };
const reduzir = (itens: Item[], a: Acao): Item[] =>
  a.tipo === "add" ? [...itens, a.item] : a.tipo === "pago" ? itens.map((i) => (i.id === a.id ? { ...i, pago: a.v } : i)) : itens.filter((i) => i.id !== a.id);

const op = (listaId: string, acao: Acao, escopo: "fin" | "rev" = "fin"): OpFila => ({ id: Math.random().toString(), escopo, listaId, chave: "x", args: [], acao, em: 0 });

test("aplica só as operações da mesma lista e escopo, na ordem", () => {
  const servidor: Item[] = [{ id: "a", nome: "Água", pago: false }, { id: "b", nome: "Luz", pago: false }];
  const fila = [
    op("L1", { tipo: "pago", id: "a", v: true }),
    op("L1", { tipo: "add", item: { id: "tmp-1", nome: "Internet", pago: false } }),
    op("L1", { tipo: "pago", id: "tmp-1", v: true }),
    op("L2", { tipo: "excluir", id: "b" }), // outra lista
    op("L1", { tipo: "excluir", id: "b" }, "rev"), // outro escopo
  ];
  const r = aplicarFila(servidor, fila, "fin", "L1", reduzir);
  assert.deepEqual(r, [
    { id: "a", nome: "Água", pago: true },
    { id: "b", nome: "Luz", pago: false },
    { id: "tmp-1", nome: "Internet", pago: true },
  ]);
  assert.equal(servidor[0].pago, false); // não altera os dados originais
});

test("fila vazia devolve os itens do servidor", () => {
  const servidor: Item[] = [{ id: "a", nome: "Água", pago: false }];
  assert.deepEqual(aplicarFila(servidor, [], "fin", "L1", reduzir), servidor);
});
