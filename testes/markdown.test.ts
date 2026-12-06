// Markdown das demandas (exportar para o Claude). Rodar: npm test. Dados fictícios.
import assert from "node:assert/strict";
import { test } from "node:test";
import { gerarMarkdown, type DemandaMd } from "../src/lib/agenda/markdown";

const d: DemandaMd = {
  id: "d1",
  titulo: "Relatório\nmensal",
  descricao: "Linha 1\nLinha 2",
  setor: "CIC",
  status: "em_andamento",
  prazo: "2026-12-10",
  situacao: "faltam 4 dias",
  responsaveis: ["Ana", "Bruno"],
  subs: [
    { id: "s1", titulo: "Coletar dados", responsavel: "Ana", feita: true, feita_em: "2026-12-02T10:00:00Z" },
    { id: "s2", titulo: "Montar slides", responsavel: null, feita: false, feita_em: null },
  ],
};

test("markdown: cabeçalho, campos, descrição citada e checklist", () => {
  const md = gerarMarkdown([d], new Set(["s1", "s2"]), "2026-12-06");
  assert.match(md, /^# Demandas \(1\) — exportado em 06\/12\/2026/);
  assert.match(md, /## 1\. Relatório mensal/); // quebra de linha do título vira espaço
  assert.match(md, /- \*\*Status:\*\* Em andamento/);
  assert.match(md, /- \*\*Prazo:\*\* 10\/12\/2026 \(faltam 4 dias\)/);
  assert.match(md, /- \*\*Responsáveis:\*\* Ana, Bruno/);
  assert.match(md, /- \*\*Progresso:\*\* 1\/2 subdemandas concluídas/);
  assert.match(md, /> Linha 1\n> Linha 2/);
  assert.match(md, /- \[x\] Coletar dados — Ana · concluída em 02\/12\/2026/);
  assert.match(md, /- \[ \] Montar slides\n/);
});

test("markdown: só as subdemandas escolhidas e sem descrição quando desligada", () => {
  const md = gerarMarkdown([d], new Set(["s2"]), "2026-12-06", { incluirDescricao: false });
  assert.doesNotMatch(md, /Coletar dados/);
  assert.match(md, /Montar slides/);
  assert.doesNotMatch(md, /Descrição/);
});
