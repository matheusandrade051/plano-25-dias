/**
 * Importa os dados do app antigo (Agenda Matheus, Streamlit) para o Supabase, nas tabelas ag_*.
 * Quem roda é o DONO, no computador dele, com a pasta `dados/` do app antigo FORA deste repositório.
 *
 * Por padrão é um ensaio (dry-run): lê os JSON, valida e mostra só CONTAGENS e problemas. Nada é gravado.
 * Com --aplicar: entra com o e-mail e a senha do dono e grava pelas regras de RLS (só enxerga/grava o que é dele).
 *
 * É repetível: grava apenas o que ainda não existe (compara pelo id antigo, guardado em origem_id; colegas e
 * categorias pelo nome). Nunca altera nem apaga o que já está no banco, então editar no app e rodar de novo é seguro.
 *
 * Uso (PowerShell, na pasta do projeto):
 *   npx tsx --env-file=.env.local scripts/importar-agenda.ts --origem "C:\caminho\PROJETO AGENDA MATHEUS\dados"
 *   $env:AGENDA_EMAIL = "voce@exemplo.com"; $env:AGENDA_SENHA = Read-Host "Senha"   # só para --aplicar
 *   npx tsx --env-file=.env.local scripts/importar-agenda.ts --origem "..." --aplicar
 *
 * Variáveis de ambiente (nunca no código): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (do .env.local),
 * AGENDA_EMAIL e AGENDA_SENHA (só com --aplicar).
 *
 * Não lê: fotos dos colegas, financas_senha.txt, reuniões, gadget. Não imprime conteúdo dos registros.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { contar, transformar, type Origem, type Transformado } from "./agenda/transformar";

const LOTE = 200;

function ajuda(): never {
  console.log(`Uso: npx tsx --env-file=.env.local scripts/importar-agenda.ts --origem <pasta dados> [--aplicar]

  --origem <pasta>  pasta "dados" do app antigo (fora deste repositório)
  --dry-run         (padrão) só valida e mostra contagens
  --aplicar         grava no Supabase (exige AGENDA_EMAIL e AGENDA_SENHA no ambiente)
  --ajuda           mostra esta mensagem`);
  process.exit(0);
}

function argumentos(): { origem: string; aplicar: boolean } {
  const args = process.argv.slice(2);
  if (args.includes("--ajuda") || args.includes("-h")) ajuda();
  const i = args.indexOf("--origem");
  const origem = i >= 0 ? args[i + 1] : undefined;
  if (!origem || origem.startsWith("--")) {
    console.error('Informe a pasta com --origem "C:\\caminho\\dados". Use --ajuda para ver o uso.');
    process.exit(2);
  }
  const aplicar = args.includes("--aplicar");
  if (aplicar && args.includes("--dry-run")) {
    console.error("Escolha só um: --dry-run ou --aplicar.");
    process.exit(2);
  }
  return { origem, aplicar };
}

/** Lê um JSON da pasta de origem (aceita BOM). Arquivo ausente = null; JSON inválido = erro. */
function lerJson(pasta: string, arquivo: string): unknown {
  const caminho = path.join(pasta, arquivo);
  if (!existsSync(caminho)) {
    console.warn(`Aviso: ${arquivo} não encontrado (esta parte será ignorada).`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(caminho, "utf-8").replace(/^\uFEFF/, ""));
  } catch {
    console.error(`Erro: ${arquivo} não é um JSON válido. Nada foi importado.`);
    process.exit(1);
  }
}

function resumo(t: Transformado, origem: Origem) {
  console.log("\nTabela                      lidos   importáveis");
  for (const c of contar(t, origem)) console.log(`${c.tabela.padEnd(26)} ${String(c.lidos).padStart(6)} ${String(c.importaveis).padStart(12)}`);

  const erros = t.problemas.filter((p) => p.nivel === "erro");
  const avisos = t.problemas.filter((p) => p.nivel === "aviso");
  if (erros.length > 0) {
    console.log(`\n${erros.length} registro(s) NÃO serão importados:`);
    for (const e of erros.slice(0, 50)) console.log(`  - ${e.tabela}: ${e.ref}: ${e.motivo}`);
    if (erros.length > 50) console.log(`  ... e mais ${erros.length - 50}.`);
  }
  if (avisos.length > 0) {
    const porMotivo = new Map<string, number>();
    for (const a of avisos) {
      const k = `${a.tabela}: ${a.motivo}`;
      porMotivo.set(k, (porMotivo.get(k) ?? 0) + 1);
    }
    console.log(`\n${avisos.length} aviso(s) (os registros entram com o ajuste indicado):`);
    for (const [k, n] of porMotivo) console.log(`  - ${k} (${n}x)`);
  }
  if (erros.length === 0 && avisos.length === 0) console.log("\nNenhum problema encontrado.");
}

// ===== Gravação =====

type Linha = Record<string, unknown>;

class FalhaImportacao extends Error {}

function falha(etapa: string, error: { code?: string; message?: string }): never {
  // Só código e mensagem: o campo "details" do Postgres pode repetir o conteúdo da linha (dado pessoal).
  throw new FalhaImportacao(`Falha em ${etapa} (${error.code ?? "sem código"}): ${error.message ?? "erro desconhecido"}`);
}

async function lerTudo(supabase: SupabaseClient, tabela: string, colunas: string): Promise<Linha[]> {
  const todas: Linha[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from(tabela).select(colunas).range(de, de + 999);
    if (error) falha(`leitura de ${tabela}`, error);
    const bloco = (data ?? []) as unknown as Linha[];
    todas.push(...bloco);
    if (bloco.length < 1000) return todas;
  }
}

async function inserir(supabase: SupabaseClient, tabela: string, linhas: Linha[], colunasRetorno?: string): Promise<Linha[]> {
  const retorno: Linha[] = [];
  for (let i = 0; i < linhas.length; i += LOTE) {
    const lote = linhas.slice(i, i + LOTE);
    const consulta = supabase.from(tabela).insert(lote);
    const { data, error } = colunasRetorno ? await consulta.select(colunasRetorno) : await consulta;
    if (error) falha(`gravação em ${tabela}`, error);
    if (data) retorno.push(...(data as unknown as Linha[]));
  }
  return retorno;
}

type Placar = { tabela: string; novos: number; existentes: number };

async function aplicar(supabase: SupabaseClient, t: Transformado): Promise<Placar[]> {
  const placar: Placar[] = [];
  const agora = new Date().toISOString();
  const marca = (tabela: string, novos: number, existentes: number) => placar.push({ tabela, novos, existentes });

  // --- colegas (por nome) ---
  const colegasExistentes = await lerTudo(supabase, "ag_colegas", "id, nome");
  const idColega = new Map<string, string>(colegasExistentes.map((c) => [String(c.nome).toLowerCase(), String(c.id)]));
  const colegasNovos = t.colegas.filter((c) => !idColega.has(c.nome.toLowerCase()));
  const criados = await inserir(supabase, "ag_colegas", colegasNovos.map((c) => ({ nome: c.nome, genero: c.genero, email: c.email })), "id, nome");
  for (const c of criados) idColega.set(String(c.nome).toLowerCase(), String(c.id));
  marca("ag_colegas", colegasNovos.length, t.colegas.length - colegasNovos.length);

  // --- setores ---
  const setoresExistentes = new Set((await lerTudo(supabase, "ag_setores", "nome")).map((s) => String(s.nome)));
  const setoresNovos = t.setores.filter((s) => !setoresExistentes.has(s));
  await inserir(supabase, "ag_setores", setoresNovos.map((nome) => ({ nome })));
  marca("ag_setores", setoresNovos.length, t.setores.length - setoresNovos.length);

  // --- demandas ---
  const demandasExistentes = await lerTudo(supabase, "ag_demandas", "id, origem_id");
  const idDemanda = new Map<number, string>(demandasExistentes.filter((d) => d.origem_id !== null).map((d) => [Number(d.origem_id), String(d.id)]));
  const demandasNovas = t.demandas.filter((d) => !idDemanda.has(d.origem_id));
  const demandasCriadas = await inserir(
    supabase,
    "ag_demandas",
    demandasNovas.map((d) => ({
      origem_id: d.origem_id,
      titulo: d.titulo,
      descricao: d.descricao,
      setor: d.setor,
      status: d.status,
      prazo: d.prazo,
      entrega_real: d.entrega_real,
      posicao: d.posicao,
      created_at: d.created_at ?? agora,
      updated_at: d.updated_at ?? d.created_at ?? agora,
    })),
    "id, origem_id",
  );
  for (const d of demandasCriadas) idDemanda.set(Number(d.origem_id), String(d.id));
  marca("ag_demandas", demandasNovas.length, t.demandas.length - demandasNovas.length);

  // --- subdemandas ---
  const subsExistentes = new Set((await lerTudo(supabase, "ag_subdemandas", "origem_id")).map((s) => Number(s.origem_id)));
  const subsNovas = t.demandas.flatMap((d) => d.subs.filter((s) => !subsExistentes.has(s.origem_id)).map((s) => ({ d, s })));
  await inserir(
    supabase,
    "ag_subdemandas",
    subsNovas.map(({ d, s }) => ({
      origem_id: s.origem_id,
      demanda_id: idDemanda.get(d.origem_id),
      titulo: s.titulo,
      responsavel_id: s.responsavel ? (idColega.get(s.responsavel.toLowerCase()) ?? null) : null,
      feita: s.feita,
      feita_em: s.feita_em,
      posicao: s.posicao,
    })),
  );
  marca("ag_subdemandas", subsNovas.length, t.demandas.reduce((n, d) => n + d.subs.length, 0) - subsNovas.length);

  // --- responsáveis das demandas ---
  const paresExistentes = new Set((await lerTudo(supabase, "ag_demanda_responsaveis", "demanda_id, colega_id")).map((r) => `${r.demanda_id}|${r.colega_id}`));
  const paresTodos = t.demandas.flatMap((d) =>
    d.responsaveis.map((nome) => ({ demanda_id: idDemanda.get(d.origem_id), colega_id: idColega.get(nome.toLowerCase()) })),
  );
  const paresNovos = paresTodos.filter((p) => !paresExistentes.has(`${p.demanda_id}|${p.colega_id}`));
  await inserir(supabase, "ag_demanda_responsaveis", paresNovos);
  marca("ag_demanda_responsaveis", paresNovos.length, paresTodos.length - paresNovos.length);

  // --- rotina ---
  const blocosExistentes = new Set((await lerTudo(supabase, "ag_rotina_blocos", "origem_id")).map((b) => Number(b.origem_id)));
  const blocosNovos = t.blocos.filter((b) => !blocosExistentes.has(b.origem_id));
  await inserir(supabase, "ag_rotina_blocos", blocosNovos.map((b) => ({ ...b })));
  marca("ag_rotina_blocos", blocosNovos.length, t.blocos.length - blocosNovos.length);

  // --- metas e submetas ---
  const metasExistentes = await lerTudo(supabase, "ag_metas", "id, origem_id");
  const idMeta = new Map<number, string>(metasExistentes.filter((m) => m.origem_id !== null).map((m) => [Number(m.origem_id), String(m.id)]));
  const metasNovas = t.metas.filter((m) => !idMeta.has(m.origem_id));
  const metasCriadas = await inserir(
    supabase,
    "ag_metas",
    metasNovas.map((m) => ({ origem_id: m.origem_id, titulo: m.titulo, categoria: m.categoria, prazo: m.prazo, concluida: m.concluida })),
    "id, origem_id",
  );
  for (const m of metasCriadas) idMeta.set(Number(m.origem_id), String(m.id));
  marca("ag_metas", metasNovas.length, t.metas.length - metasNovas.length);

  const submetasExistentes = new Set((await lerTudo(supabase, "ag_submetas", "origem_id")).map((s) => Number(s.origem_id)));
  const submetasNovas = t.metas.flatMap((m) => m.subs.filter((s) => !submetasExistentes.has(s.origem_id)).map((s) => ({ m, s })));
  await inserir(
    supabase,
    "ag_submetas",
    submetasNovas.map(({ m, s }) => ({ origem_id: s.origem_id, meta_id: idMeta.get(m.origem_id), titulo: s.titulo, prazo: s.prazo, concluida: s.concluida, posicao: s.posicao })),
  );
  marca("ag_submetas", submetasNovas.length, t.metas.reduce((n, m) => n + m.subs.length, 0) - submetasNovas.length);

  // --- categorias de finanças (por tipo + nome) ---
  const catsExistentes = new Set((await lerTudo(supabase, "ag_fin_categorias", "tipo, nome")).map((c) => `${c.tipo}|${c.nome}`));
  const catsNovas = t.categorias.filter((c) => !catsExistentes.has(`${c.tipo}|${c.nome}`));
  await inserir(supabase, "ag_fin_categorias", catsNovas.map((c) => ({ ...c })));
  marca("ag_fin_categorias", catsNovas.length, t.categorias.length - catsNovas.length);

  // --- transações e pagamentos ---
  const txExistentes = await lerTudo(supabase, "ag_fin_transacoes", "id, origem_id");
  const idTx = new Map<number, string>(txExistentes.filter((x) => x.origem_id !== null).map((x) => [Number(x.origem_id), String(x.id)]));
  const txNovas = t.transacoes.filter((x) => !idTx.has(x.origem_id));
  const txCriadas = await inserir(
    supabase,
    "ag_fin_transacoes",
    txNovas.map((x) => ({
      origem_id: x.origem_id,
      tipo: x.tipo,
      descricao: x.descricao,
      valor: x.valor,
      categoria: x.categoria,
      subcategoria: x.subcategoria,
      data: x.data,
      recorrente: x.recorrente,
      data_fim: x.data_fim,
      contracheque: x.contracheque,
      pago: x.pago,
      receita_associada: x.receita_associada,
      created_at: x.created_at ?? agora,
      updated_at: x.created_at ?? agora,
    })),
    "id, origem_id",
  );
  for (const x of txCriadas) idTx.set(Number(x.origem_id), String(x.id));
  marca("ag_fin_transacoes", txNovas.length, t.transacoes.length - txNovas.length);

  const pagExistentes = new Set((await lerTudo(supabase, "ag_fin_pagamentos", "transacao_id, mes")).map((p) => `${p.transacao_id}|${p.mes}`));
  const pagTodos = t.transacoes.flatMap((x) => x.pagamentos.map((p) => ({ transacao_id: idTx.get(x.origem_id), mes: p.mes, pago: p.pago })));
  const pagNovos = pagTodos.filter((p) => !pagExistentes.has(`${p.transacao_id}|${p.mes}`));
  await inserir(supabase, "ag_fin_pagamentos", pagNovos);
  marca("ag_fin_pagamentos", pagNovos.length, pagTodos.length - pagNovos.length);

  return placar;
}

async function main() {
  const { origem: origemArg, aplicar: querAplicar } = argumentos();
  const pasta = path.resolve(origemArg);
  if (!existsSync(pasta)) {
    console.error("A pasta informada em --origem não existe.");
    process.exit(2);
  }
  // Os dados reais nunca devem ficar dentro do repositório (risco de ir para o Git).
  const raiz = path.resolve(__dirname, "..");
  const relativo = path.relative(raiz, pasta);
  if (relativo === "" || (!relativo.startsWith("..") && !path.isAbsolute(relativo))) {
    console.error("A pasta de origem está dentro do repositório. Deixe os dados reais fora dele (risco de ir para o Git).");
    process.exit(2);
  }

  const origem: Origem = {
    cic: lerJson(pasta, "cic.json"),
    demandas: lerJson(pasta, "demandas_cic.json"),
    rotina: lerJson(pasta, "rotina_semana.json"),
    metas: lerJson(pasta, "metas.json"),
    financas: lerJson(pasta, "financas.json"),
  };
  const t = transformar(origem);
  resumo(t, origem);

  if (!querAplicar) {
    console.log("\nEnsaio (dry-run): nada foi gravado. Para gravar, rode de novo com --aplicar.");
    return;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const email = process.env.AGENDA_EMAIL;
  const senha = process.env.AGENDA_SENHA;
  const faltando = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !chave && "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    !email && "AGENDA_EMAIL",
    !senha && "AGENDA_SENHA",
  ].filter(Boolean);
  if (!url || !chave || !email || !senha) {
    console.error(`Faltam variáveis de ambiente: ${faltando.join(", ")}. Veja o cabeçalho deste script.`);
    process.exit(2);
  }

  const supabase = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: erroLogin } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (erroLogin) {
    console.error(`Não foi possível entrar com o e-mail e a senha informados (${erroLogin.code ?? "erro"}). Nada foi gravado.`);
    process.exit(1);
  }
  console.log("\nAutenticado. Gravando o que ainda não existe...");

  try {
    const placar = await aplicar(supabase, t);
    console.log("\nTabela                      novos   já existiam");
    for (const p of placar) console.log(`${p.tabela.padEnd(26)} ${String(p.novos).padStart(6)} ${String(p.existentes).padStart(12)}`);
    console.log("\nConcluído. Rodar de novo é seguro: só entra o que ainda não existe.");
  } catch (e) {
    console.error(e instanceof FalhaImportacao ? e.message : "Falha inesperada na importação.");
    console.error("O que já foi gravado permanece; rode de novo depois de corrigir o problema (o script continua de onde parou).");
    process.exitCode = 1;
  } finally {
    await supabase.auth.signOut();
  }
}

void main();
