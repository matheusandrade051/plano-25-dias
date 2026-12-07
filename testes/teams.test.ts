// Pauta e link de reunião do Teams. Rodar: npm test. Dados fictícios.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { DemandaMd } from "../src/lib/agenda/markdown";
import { gerarPauta, linkTeams, validarReuniao } from "../src/lib/agenda/teams";

const d: DemandaMd = {
  id: "d1",
  titulo: "Comissões de vendas",
  descricao: "Automatizar o cálculo",
  setor: "CIC",
  status: "em_andamento",
  prazo: "2026-12-25",
  situacao: "faltam 18 dias",
  responsaveis: ["Ana"],
  subs: [
    { id: "s1", titulo: "Testar RPA", responsavel: "Ana", feita: false, feita_em: null },
    { id: "s2", titulo: "Ler nota fiscal", responsavel: null, feita: true, feita_em: "2026-12-02T10:00:00Z" },
  ],
};

test("pauta: demanda, subdemandas numeradas e progresso", () => {
  const t = gerarPauta(d, { objetivo: "Alinhar prazos" });
  assert.match(t, /^Alinhar prazos\n\nPAUTA: Comissões de vendas/);
  assert.match(t, /Prazo: 25\/12\/2026 \(faltam 18 dias\)/);
  assert.match(t, /Progresso: 1\/2/);
  assert.match(t, /1\. \[ \] Testar RPA — Ana/);
  assert.match(t, /2\. \[x\] Ler nota fiscal — concluída em 02\/12\/2026/);
});

test("pauta: só pendentes e sem descrição", () => {
  const t = gerarPauta(d, { somentePendentes: true, incluirDescricao: false });
  assert.doesNotMatch(t, /Ler nota fiscal/);
  assert.doesNotMatch(t, /Descrição/);
});

test("link: assunto, horário com fuso, convidados e conteúdo codificados", () => {
  const url = new URL(linkTeams({ assunto: "Alinhamento X", data: "2026-12-10", inicio: "09:00", fim: "09:30", emails: ["a@x.com", "b@x.com"], conteudo: "Linha 1\nLinha 2" }));
  assert.equal(url.origin + url.pathname, "https://teams.microsoft.com/l/meeting/new");
  assert.equal(url.searchParams.get("subject"), "Alinhamento X");
  assert.equal(url.searchParams.get("startTime"), "2026-12-10T09:00:00-03:00");
  assert.equal(url.searchParams.get("endTime"), "2026-12-10T09:30:00-03:00");
  assert.equal(url.searchParams.get("attendees"), "a@x.com,b@x.com");
  assert.equal(url.searchParams.get("content"), "Linha 1\nLinha 2");
});

test("validação: fim depois do início e assunto preenchido", () => {
  assert.ok(validarReuniao({ assunto: "", data: "2026-12-10", inicio: "09:00", fim: "10:00" }));
  assert.ok(validarReuniao({ assunto: "X", data: "2026-12-10", inicio: "10:00", fim: "09:00" }));
  assert.equal(validarReuniao({ assunto: "X", data: "2026-12-10", inicio: "09:00", fim: "10:00" }), null);
});
