// Testes da transformação usada por scripts/importar-agenda.ts. Dados 100% fictícios.
import assert from "node:assert/strict";
import { test } from "node:test";
import { contar, dataISO, timestampSP, transformar } from "../scripts/agenda/transformar";

const origemFicticia = {
  cic: { colegas: [{ nome: "Ana Teste", genero: "Feminino", email: "ana@exemplo.test", foto: "fotos/ana.jpg" }, { nome: "Bruno Teste", genero: "M" }, { nome: "ana teste", genero: "F" }, { nome: "" }] },
  demandas: {
    setores: ["Real", "Espera"],
    demandas: [
      {
        id: 1001,
        titulo: "Relatório mensal",
        descricao: "Texto",
        setor: "Real",
        responsaveis: ["Ana Teste", "Carla Sem Cadastro"],
        status: "Em andamento",
        prazo: "2026-12-10",
        criada_em: "2026-12-01 09:30",
        atualizada_em: "2026-12-02 10:00",
        entrega_real: "2026-12-05", // ignorado: não está concluída
        subs: [
          { id: 2001, titulo: "Coletar dados", responsavel: "Bruno Teste", feita: true, feita_em: "2026-12-02 08:15" },
          { id: 2002, titulo: "Montar gráfico", responsavel: "", feita: false },
          { id: 2002, titulo: "Duplicada", feita: false },
        ],
      },
      { id: 1002, titulo: "Entrega antiga", status: "Concluída", prazo: "2026-11-20", entrega_real: "2026-11-22", responsaveis: [], subs: [] },
      { id: 1003, titulo: "Status estranho", status: "Parado", prazo: "20/11/2026", responsaveis: [] },
      { id: 1001, titulo: "Id repetido" },
      { titulo: "Sem id" },
      { id: 1004, titulo: "" },
    ],
  },
  rotina: {
    pref: {},
    blocos: [
      { id: 1, dia: 0, inicio: "07:30", fim: "08:30", titulo: "Academia", categoria: "Treino" },
      { id: 2, dia: 0, inicio: "09:00", fim: "08:00", titulo: "Invertido", categoria: "Trabalho" },
      { id: 3, dia: 9, inicio: "09:00", fim: "10:00", titulo: "Dia ruim", categoria: "Trabalho" },
      { id: 4, dia: 1, inicio: "9:00", fim: "10:00", titulo: "Categoria nova", categoria: "Inventada" },
    ],
  },
  metas: {
    metas: [
      { id: 3001, titulo: "Meta A", categoria: "Saúde", prazo: "2027-01-31", concluida: false, subs: [{ id: 3002, titulo: "Sub A1", concluida: true, prazo: "" }, { id: 3003, titulo: "Sub A2", concluida: false, prazo: "2026-12-20" }] },
      { id: 3004, titulo: "Meta B", categoria: "Outra", prazo: "", concluida: true },
    ],
  },
  financas: {
    categorias_receita: ["Salário", "Outros"],
    categorias_despesa: ["Moradia", "Lazer"],
    subcategorias_receita: {},
    subcategorias_despesa: { Moradia: ["Aluguel", "Luz", "Aluguel"] },
    transacoes: [
      { id: 4001, tipo: "receita", descricao: "Salário", valor: 5000, categoria: "Salário", data: "2026-12-05", recorrente: true, data_fim: "", criada_em: "2026-12-05 08:00" },
      { id: 4002, tipo: "despesa", descricao: "Aluguel", valor: 1500.555, categoria: "Moradia", subcategoria: "Aluguel", data: "2026-12-06", recorrente: true, pagamentos: { "2026-12": true, "2027-01": false, "x": true }, receita_associada: "Salário", contracheque: true },
      { id: 4003, tipo: "despesa", descricao: "Cinema", valor: 0, categoria: "Lazer", data: "2026-12-07" },
      { id: 4004, tipo: "outro", descricao: "Tipo ruim", valor: 10, categoria: "Lazer", data: "2026-12-07" },
      { id: 4005, tipo: "despesa", descricao: "Data ruim", valor: 10, categoria: "Lazer", data: "2026-02-30" },
      { id: 4006, tipo: "despesa", descricao: "Pago simples", valor: 20, categoria: "Lazer", data: "2026-12-08", pago: true, recorrente: false, pagamentos: { "2026-12": true } },
    ],
  },
};

test("importação: converte formatos do app antigo", () => {
  assert.equal(dataISO("2026-12-10 09:30"), "2026-12-10");
  assert.equal(dataISO("2026-02-30"), null);
  assert.equal(dataISO("10/12/2026"), null);
  assert.equal(dataISO(""), null);
  assert.equal(timestampSP("2026-12-01 09:30"), "2026-12-01T09:30:00-03:00");
  assert.equal(timestampSP("2026-12-01"), "2026-12-01T00:00:00-03:00");
  assert.equal(timestampSP("lixo"), null);
});

test("importação: colegas (sem foto, sem duplicar, cria o que as demandas citam)", () => {
  const t = transformar(origemFicticia);
  assert.deepEqual(t.colegas.map((c) => c.nome), ["Ana Teste", "Bruno Teste", "Carla Sem Cadastro"]);
  assert.deepEqual(t.colegas[0], { nome: "Ana Teste", genero: "F", email: "ana@exemplo.test" });
  assert.equal(JSON.stringify(t).includes("foto"), false); // fotos nunca entram
});

test("importação: demandas, subdemandas e posições por coluna", () => {
  const t = transformar(origemFicticia);
  assert.deepEqual(t.demandas.map((d) => d.origem_id), [1001, 1002, 1003]);
  const d1 = t.demandas[0];
  assert.equal(d1.status, "em_andamento");
  assert.equal(d1.entrega_real, null); // só concluída tem entrega
  assert.deepEqual(d1.responsaveis, ["Ana Teste", "Carla Sem Cadastro"]);
  assert.equal(d1.created_at, "2026-12-01T09:30:00-03:00");
  assert.deepEqual(d1.subs.map((s) => [s.origem_id, s.responsavel, s.feita, s.feita_em, s.posicao]), [
    [2001, "Bruno Teste", true, "2026-12-02T08:15:00-03:00", 0],
    [2002, null, false, null, 1],
  ]);
  assert.equal(t.demandas[1].status, "concluida");
  assert.equal(t.demandas[1].entrega_real, "2026-11-22");
  assert.equal(t.demandas[2].status, "nao_iniciada"); // status desconhecido
  assert.equal(t.demandas[2].prazo, null); // data inválida ignorada
  assert.deepEqual(t.setores, ["Real", "Espera"]);
  // posição = ordem dentro do mesmo status
  assert.deepEqual(t.demandas.map((d) => d.posicao), [0, 0, 0]);
});

test("importação: rotina descarta horário/dia inválidos e normaliza", () => {
  const t = transformar(origemFicticia);
  assert.deepEqual(t.blocos.map((b) => [b.origem_id, b.inicio, b.fim, b.categoria]), [
    [1, "07:30", "08:30", "Treino"],
    [4, "09:00", "10:00", "Outros"],
  ]);
});

test("importação: metas e finanças", () => {
  const t = transformar(origemFicticia);
  assert.deepEqual(t.metas.map((m) => [m.origem_id, m.categoria, m.prazo, m.concluida, m.subs.length]), [
    [3001, "Saúde", "2027-01-31", false, 2],
    [3004, "Outros", null, true, 0],
  ]);
  assert.equal(t.metas[0].subs[1].prazo, "2026-12-20");
  assert.deepEqual(t.categorias.find((c) => c.nome === "Moradia")?.subcategorias, ["Aluguel", "Luz"]);
  assert.equal(t.categorias.length, 4);
  assert.deepEqual(t.transacoes.map((x) => x.origem_id), [4001, 4002, 4006]);
  const aluguel = t.transacoes[1];
  assert.equal(aluguel.valor, 1500.56); // arredondado para centavos
  assert.deepEqual(aluguel.pagamentos, [{ mes: "2026-12", pago: true }, { mes: "2027-01", pago: false }]); // "x" descartado
  assert.equal(aluguel.receita_associada, "Salário");
  assert.equal(aluguel.contracheque, true);
  assert.equal(t.transacoes[2].pagamentos.length, 0); // pagamentos só valem para recorrentes
  assert.equal(t.transacoes[2].pago, true);
});

test("importação: problemas não vazam conteúdo e as contagens fecham", () => {
  const t = transformar(origemFicticia);
  const texto = JSON.stringify(t.problemas);
  for (const segredo of ["Relatório mensal", "Cinema", "Salário", "ana@exemplo.test", "Tipo ruim"]) assert.equal(texto.includes(segredo), false, segredo);
  const erros = t.problemas.filter((p) => p.nivel === "erro");
  assert.equal(erros.length, 10);
  const c = Object.fromEntries(contar(t, origemFicticia).map((x) => [x.tabela, x]));
  assert.deepEqual([c.ag_demandas.lidos, c.ag_demandas.importaveis], [6, 3]);
  assert.deepEqual([c.ag_subdemandas.lidos, c.ag_subdemandas.importaveis], [3, 2]);
  assert.deepEqual([c.ag_fin_transacoes.lidos, c.ag_fin_transacoes.importaveis], [6, 3]);
  assert.deepEqual([c.ag_rotina_blocos.lidos, c.ag_rotina_blocos.importaveis], [4, 2]);
});

test("importação: entradas vazias ou malformadas não quebram", () => {
  const t = transformar({ cic: null, demandas: "x", rotina: [], metas: 5, financas: undefined });
  assert.equal(t.colegas.length + t.demandas.length + t.blocos.length + t.metas.length + t.transacoes.length, 0);
  assert.equal(t.problemas.length, 0);
});
