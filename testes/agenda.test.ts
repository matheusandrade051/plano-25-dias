// Testes das regras de negócio portadas do app antigo (Streamlit). Rodar: npm test
// Os valores esperados foram calculados à mão a partir das regras de prazos.py, agenda.py, metas.py,
// rotina.py. Dados fictícios.
import assert from "node:assert/strict";
import { test } from "node:test";
import { aposMarcarSubs, aposMoverSub, aposMudarStatus, aposNovaSub, ordenarSubs, ritmoAtual } from "../src/lib/agenda/demandas";
import { fmtBRL } from "../src/lib/agenda/fin-listas";
import { cronograma, formataFatia, horasEntre, proximoUtil, somarHoras } from "../src/lib/agenda/horas-uteis";
import { metaFeita, ordenarMetas, progresso, resumoMetas, seloPrazo } from "../src/lib/agenda/metas";
import { situacaoPrazo } from "../src/lib/agenda/prazos";
import { conflitos, deslocar, diaDaSemana, horasPorCategoria } from "../src/lib/agenda/rotina";
import type { BlocoRotina, Meta } from "../src/lib/agenda/types";

/** Instante ingênuo (relógio de parede) como o código usa. */
const dt = (iso: string) => new Date(iso + "Z");

// ===== prazos.py =====
test("prazo: demanda aberta", () => {
  const base = { status: "em_andamento", entrega_real: null, atualizada_em: null };
  assert.deepEqual(situacaoPrazo({ ...base, prazo: "2026-12-01" }, "2026-12-04").texto, "3 dias em atraso");
  assert.equal(situacaoPrazo({ ...base, prazo: "2026-12-03" }, "2026-12-04").tom, "bad");
  assert.equal(situacaoPrazo({ ...base, prazo: "2026-12-03" }, "2026-12-04").texto, "1 dia em atraso");
  assert.equal(situacaoPrazo({ ...base, prazo: "2026-12-04" }, "2026-12-04").texto, "vence hoje");
  assert.equal(situacaoPrazo({ ...base, prazo: "2026-12-04" }, "2026-12-04").tom, "warn");
  assert.equal(situacaoPrazo({ ...base, prazo: "2026-12-06" }, "2026-12-04").texto, "faltam 2 dias");
  assert.equal(situacaoPrazo({ ...base, prazo: "2026-12-06" }, "2026-12-04").tom, "warn"); // até 2 dias
  assert.equal(situacaoPrazo({ ...base, prazo: "2026-12-07" }, "2026-12-04").tom, "mut"); // 3 dias
  assert.equal(situacaoPrazo({ ...base, prazo: null }, "2026-12-04").texto, "sem prazo");
});

test("prazo: demanda concluída", () => {
  const c = { status: "concluida", atualizada_em: "2026-12-10" };
  assert.equal(situacaoPrazo({ ...c, prazo: "2026-12-05", entrega_real: "2026-12-05" }, "2026-12-20").texto, "entregue no prazo");
  assert.equal(situacaoPrazo({ ...c, prazo: "2026-12-05", entrega_real: "2026-12-04" }, "2026-12-20").texto, "entregue 1 dia antes do prazo");
  const tarde = situacaoPrazo({ ...c, prazo: "2026-12-05", entrega_real: "2026-12-08" }, "2026-12-20");
  assert.equal(tarde.texto, "entregue 3 dias depois do prazo");
  assert.equal(tarde.tom, "bad");
  assert.equal(tarde.desvio, 3);
  // sem entrega registrada: usa a última atualização (data aproximada)
  const aprox = situacaoPrazo({ ...c, prazo: "2026-12-05", entrega_real: null }, "2026-12-20");
  assert.equal(aprox.texto, "entregue 5 dias depois do prazo (data aproximada)");
  assert.equal(aprox.aprox, true);
  assert.equal(situacaoPrazo({ ...c, prazo: null, entrega_real: null }, "2026-12-20").tipo, "conc");
});

// ===== agenda.py (07:30-17:30, seg-sex) =====
test("horas úteis: próximo expediente", () => {
  // 2026-12-04 é sexta; 12-05 sábado; 12-07 segunda
  assert.equal(proximoUtil(dt("2026-12-05T10:00:00")).toISOString(), "2026-12-07T07:30:00.000Z"); // sábado -> segunda 07:30
  assert.equal(proximoUtil(dt("2026-12-04T18:00:00")).toISOString(), "2026-12-07T07:30:00.000Z"); // sexta após o fim
  assert.equal(proximoUtil(dt("2026-12-07T06:00:00")).toISOString(), "2026-12-07T07:30:00.000Z"); // antes do início
  assert.equal(proximoUtil(dt("2026-12-07T10:15:00")).toISOString(), "2026-12-07T10:15:00.000Z"); // dentro: não muda
});

test("horas úteis: horasEntre e somarHoras", () => {
  assert.equal(horasEntre(dt("2026-12-04T16:30:00"), dt("2026-12-07T08:30:00")), 2); // 1 h na sexta + 1 h na segunda
  assert.equal(horasEntre(dt("2026-12-05T08:00:00"), dt("2026-12-06T18:00:00")), 0); // fim de semana
  assert.equal(horasEntre(dt("2026-12-07T08:00:00"), dt("2026-12-07T07:00:00")), 0);
  assert.equal(horasEntre(dt("2026-12-07T00:00:00"), dt("2026-12-07T23:00:00")), 10); // dia útil inteiro
  assert.equal(somarHoras(dt("2026-12-04T16:30:00"), 2).toISOString(), "2026-12-07T08:30:00.000Z");
  assert.equal(somarHoras(dt("2026-12-07T08:00:00"), 3).toISOString(), "2026-12-07T11:00:00.000Z");
  assert.equal(somarHoras(dt("2026-12-07T08:00:00"), 10).toISOString(), "2026-12-08T08:00:00.000Z");
});

test("horas úteis: cronograma divide o tempo entre as pendentes", () => {
  // Segunda 07:30 até o fim do expediente de terça (17:30) = 20 h; 4 subdemandas = 5 h cada.
  const c = cronograma(4, "2026-12-08", dt("2026-12-07T07:30:00"));
  assert.ok(c);
  assert.equal(c.totalHoras, 20);
  assert.equal(c.fatias.length, 4);
  assert.equal(c.fatias[0].horas, 5);
  assert.equal(formataFatia(c.fatias[0]), "07/12 07:30–12:30 (≈ 5,0 h)");
  assert.equal(formataFatia(c.fatias[1]), "07/12 12:30–17:30 (≈ 5,0 h)");
  // Fidelidade ao app antigo: o início exato do fim do expediente (17:30) não é empurrado para o dia seguinte.
  assert.equal(formataFatia(c.fatias[2]), "07/12 17:30 → 08/12 12:30 (≈ 5,0 h)");
  assert.equal(c.fatias[3].fim.toISOString(), "2026-12-08T17:30:00.000Z");
  // prazo já vencido / sem horas
  assert.equal(cronograma(2, "2026-12-04", dt("2026-12-07T08:00:00")), null);
  assert.equal(cronograma(0, "2026-12-08", dt("2026-12-07T08:00:00")), null);
});

// ===== demandas (app.py) =====
test("demandas: status após marcar subdemandas", () => {
  const hoje = "2026-12-04";
  assert.deepEqual(aposMarcarSubs({ status: "em_andamento", entrega_real: null }, 3, 3, hoje), { status: "concluida", entrega_real: hoje });
  // já concluída com entrega registrada: mantém a entrega
  assert.deepEqual(aposMarcarSubs({ status: "concluida", entrega_real: "2026-12-01" }, 3, 3, hoje), { status: "concluida", entrega_real: "2026-12-01" });
  assert.deepEqual(aposMarcarSubs({ status: "nao_iniciada", entrega_real: null }, 1, 3, hoje), { status: "em_andamento", entrega_real: null });
  assert.deepEqual(aposMarcarSubs({ status: "concluida", entrega_real: "2026-12-01" }, 2, 3, hoje), { status: "em_andamento", entrega_real: null });
  assert.deepEqual(aposMarcarSubs({ status: "em_andamento", entrega_real: null }, 1, 3, hoje), { status: "em_andamento", entrega_real: null });
});

test("demandas: mover subdemanda não promove 'não iniciada'", () => {
  const hoje = "2026-12-04";
  assert.deepEqual(aposMoverSub({ status: "nao_iniciada", entrega_real: null }, 1, 3, hoje), { status: "nao_iniciada", entrega_real: null });
  assert.deepEqual(aposMoverSub({ status: "em_andamento", entrega_real: null }, 2, 2, hoje), { status: "concluida", entrega_real: hoje });
  assert.deepEqual(aposMoverSub({ status: "concluida", entrega_real: "2026-12-01" }, 1, 2, hoje), { status: "em_andamento", entrega_real: null });
});

test("demandas: mudar de coluna e nova subdemanda", () => {
  const hoje = "2026-12-04";
  assert.deepEqual(aposMudarStatus({ status: "em_andamento", entrega_real: null }, "concluida", hoje), { status: "concluida", entrega_real: hoje });
  assert.deepEqual(aposMudarStatus({ status: "concluida", entrega_real: hoje }, "em_andamento", hoje), { status: "em_andamento", entrega_real: null });
  assert.deepEqual(aposNovaSub({ status: "concluida", entrega_real: hoje }), { status: "em_andamento", entrega_real: null });
  assert.deepEqual(aposNovaSub({ status: "nao_iniciada", entrega_real: null }), { status: "nao_iniciada", entrega_real: null });
});

test("demandas: pendentes primeiro e ritmo", () => {
  const subs = [
    { id: "a", feita: true, posicao: 0 },
    { id: "b", feita: false, posicao: 2 },
    { id: "c", feita: false, posicao: 1 },
  ];
  assert.deepEqual(ordenarSubs(subs).map((s) => s.id), ["c", "b", "a"]);
  // criada há 10 dias, 2 feitas, 3 pendentes: 5 dias/sub -> 15 dias a partir de hoje
  const r = ritmoAtual({ criadaEm: "2026-11-24", hoje: "2026-12-04", feitas: 2, pendentes: 3, prazo: "2026-12-24" });
  assert.ok(r);
  assert.equal(r.diasPorSub, 5);
  assert.equal(r.previsao, "2026-12-19");
  assert.equal(r.folga, 5);
  assert.equal(ritmoAtual({ criadaEm: "2026-11-24", hoje: "2026-12-04", feitas: 0, pendentes: 3, prazo: null }), null);
});

// ===== metas.py =====
const meta = (p: Partial<Meta>): Meta => ({ id: "m", titulo: "t", categoria: "Pessoal", prazo: null, concluida: false, subs: [], ...p });
const sub = (concluida: boolean) => ({ id: String(Math.random()), meta_id: "m", titulo: "s", prazo: null, concluida, posicao: 0 });

test("metas: progresso e conclusão", () => {
  assert.equal(progresso(meta({ concluida: true })), 1);
  assert.equal(progresso(meta({})), 0);
  assert.equal(progresso(meta({ subs: [sub(true), sub(false), sub(false), sub(true)] })), 0.5);
  assert.equal(metaFeita(meta({ subs: [sub(true), sub(true)] })), true);
  assert.equal(metaFeita(meta({ subs: [sub(true), sub(false)] })), false);
  assert.equal(metaFeita(meta({ concluida: true })), true);
  assert.equal(metaFeita(meta({})), false);
});

test("metas: selo de prazo e resumo", () => {
  const hoje = "2026-12-04";
  assert.equal(seloPrazo(null, false, hoje), null);
  assert.deepEqual(seloPrazo("2026-12-01", false, hoje), { texto: "01/12/2026 · atrasada 3 dia(s)", tom: "bad" });
  assert.deepEqual(seloPrazo("2026-12-10", false, hoje), { texto: "10/12/2026 · 6 dia(s)", tom: "warn" });
  assert.deepEqual(seloPrazo("2026-12-11", false, hoje), { texto: "11/12/2026 · 7 dia(s)", tom: "warn" });
  assert.deepEqual(seloPrazo("2026-12-12", false, hoje), { texto: "12/12/2026 · 8 dias", tom: "mut" });
  assert.deepEqual(seloPrazo("2026-12-01", true, hoje), { texto: "01/12/2026", tom: "mut" });

  const metas = [
    meta({ concluida: true }),
    meta({ prazo: "2026-12-01", subs: [sub(true), sub(false)] }), // atrasada, 50%
    meta({ prazo: "2027-01-01" }),
  ];
  const r = resumoMetas(metas, hoje);
  assert.equal(r.total, 3);
  assert.equal(r.feitas, 1);
  assert.equal(r.atrasadas, 1);
  assert.ok(Math.abs(r.progressoMedio - 0.5) < 1e-9); // (1 + 0.5 + 0) / 3
  // ordem: em aberto por prazo, concluídas por último
  assert.deepEqual(ordenarMetas(metas).map((m) => m.prazo), ["2026-12-01", "2027-01-01", null]);
});

// ===== rotina.py =====
const bloco = (id: string, dia: number, inicio: string, fim: string, categoria: BlocoRotina["categoria"] = "Trabalho"): BlocoRotina => ({
  id,
  dia,
  inicio,
  fim,
  titulo: id,
  categoria,
});

test("rotina: conflitos só no mesmo dia e só com sobreposição real", () => {
  const blocos = [
    bloco("a", 0, "08:00", "09:00"),
    bloco("b", 0, "08:30", "09:30"), // conflita com a
    bloco("c", 0, "09:00", "10:00"), // encosta em a (não conflita) mas conflita com b
    bloco("d", 1, "08:00", "09:00"), // outro dia
  ];
  const pares = conflitos(blocos).map(([x, y]) => `${x.id}-${y.id}`);
  assert.deepEqual(pares, ["a-b", "b-c"]);
});

test("rotina: horas por categoria, deslocar e dia da semana", () => {
  const blocos = [bloco("a", 0, "08:00", "09:30", "Treino"), bloco("b", 1, "08:00", "09:00", "Treino"), bloco("c", 2, "14:00", "15:00", "Estudo")];
  assert.deepEqual(horasPorCategoria(blocos), [
    { categoria: "Estudo", horas: 1 },
    { categoria: "Treino", horas: 2.5 },
  ]);
  assert.deepEqual(deslocar([{ inicio: "08:00", fim: "09:00" }], 30), [{ inicio: "08:30", fim: "09:30" }]);
  assert.equal(deslocar([{ inicio: "00:10", fim: "01:00" }], -30), null);
  assert.equal(deslocar([{ inicio: "22:00", fim: "23:30" }], 60), null);
  assert.equal(diaDaSemana("2026-12-07"), 0); // segunda
  assert.equal(diaDaSemana("2026-12-06"), 6); // domingo
});

// ===== formatação =====
test("fmtBRL formata em reais", () => {
  assert.equal(fmtBRL(1234.5).replace(/ /g, " "), "R$ 1.234,50");
});
