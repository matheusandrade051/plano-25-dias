// Validação dos favoritos (atalhos). Rodar: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { favoritoSchema } from "../src/lib/agenda/validation";

test("favorito: completa https:// quando falta o protocolo", () => {
  const r = favoritoSchema.safeParse({ nome: "GitHub", url: "github.com/exemplo" });
  assert.ok(r.success);
  assert.equal(r.data.url, "https://github.com/exemplo");
});

test("favorito: mantém http(s) informado", () => {
  const r = favoritoSchema.safeParse({ nome: " Vercel ", url: "https://vercel.com/time" });
  assert.ok(r.success);
  assert.equal(r.data.nome, "Vercel");
  assert.equal(r.data.url, "https://vercel.com/time");
});

test("favorito: recusa protocolos perigosos e endereços sem domínio", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,oi", "ftp://x.com", "localhost", ""]) {
    assert.equal(favoritoSchema.safeParse({ nome: "x", url }).success, false, url);
  }
});

test("favorito: exige nome", () => {
  assert.equal(favoritoSchema.safeParse({ nome: "  ", url: "https://a.com" }).success, false);
});
