// Transforma os JSON do app antigo (Agenda Matheus, Streamlit) nas linhas das tabelas ag_* do Supabase.
// Funções puras (sem rede e sem disco): o CLI scripts/importar-agenda.ts lê os arquivos e grava.
//
// Regras:
//  * nada é inventado: registro inválido vira "erro" (não é importado) e valor fora do limite de texto vira "aviso" (é truncado);
//  * os problemas guardam só o id antigo e o motivo, nunca o conteúdo do registro (dado pessoal);
//  * fotos dos colegas e a senha das finanças NÃO são lidas.

export type Problema = { nivel: "erro" | "aviso"; tabela: string; ref: string; motivo: string };

export type ColegaRow = { nome: string; genero: "M" | "F" | null; email: string | null };
export type SubdemandaRow = {
  origem_id: number;
  titulo: string;
  responsavel: string | null; // nome do colega
  feita: boolean;
  feita_em: string | null;
  posicao: number;
};
export type DemandaRow = {
  origem_id: number;
  titulo: string;
  descricao: string | null;
  setor: string | null;
  status: "nao_iniciada" | "em_andamento" | "concluida";
  prazo: string | null;
  entrega_real: string | null;
  posicao: number;
  created_at: string | null;
  updated_at: string | null;
  responsaveis: string[]; // nomes de colegas
  subs: SubdemandaRow[];
};
export type BlocoRow = { origem_id: number; dia: number; inicio: string; fim: string; titulo: string; categoria: string };
export type SubmetaRow = { origem_id: number; titulo: string; prazo: string | null; concluida: boolean; posicao: number };
export type MetaRow = { origem_id: number; titulo: string; categoria: string; prazo: string | null; concluida: boolean; subs: SubmetaRow[] };
export type CategoriaRow = { tipo: "receita" | "despesa"; nome: string; subcategorias: string[] };
export type TransacaoRow = {
  origem_id: number;
  tipo: "receita" | "despesa";
  descricao: string;
  valor: number;
  categoria: string;
  subcategoria: string | null;
  data: string;
  recorrente: boolean;
  data_fim: string | null;
  contracheque: boolean;
  pago: boolean;
  receita_associada: string | null;
  created_at: string | null;
  pagamentos: Array<{ mes: string; pago: boolean }>;
};

export type Origem = {
  cic?: unknown;
  demandas?: unknown;
  rotina?: unknown;
  metas?: unknown;
  financas?: unknown;
};

export type Transformado = {
  colegas: ColegaRow[];
  setores: string[];
  demandas: DemandaRow[];
  blocos: BlocoRow[];
  metas: MetaRow[];
  categorias: CategoriaRow[];
  transacoes: TransacaoRow[];
  problemas: Problema[];
};

export const CATEGORIAS_ROTINA = ["Trabalho", "Reunião", "Estudo", "Treino", "Refeição", "Pessoal", "Descanso", "Outros"];
export const CATEGORIAS_META = ["Carreira", "Finanças", "Estudos", "Saúde", "Pessoal", "Família", "Outros"];

const STATUS: Record<string, DemandaRow["status"]> = {
  "Não iniciada": "nao_iniciada",
  "Em andamento": "em_andamento",
  Concluída: "concluida",
};

type Obj = Record<string, unknown>;

function obj(v: unknown): Obj {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {};
}
function lista(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : v === null || v === undefined ? "" : String(v).trim();
}

/** AAAA-MM-DD válido (aceita "AAAA-MM-DD HH:MM") ou null. */
export function dataISO(v: unknown): string | null {
  const s = str(v).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(s + "T12:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : null;
}

/** "AAAA-MM-DD HH:MM" (relógio de São Paulo, sem horário de verão desde 2019) -> timestamptz ISO com -03:00. */
export function timestampSP(v: unknown): string | null {
  const s = str(v);
  const data = dataISO(s);
  if (!data) return null;
  const m = /^\d{4}-\d{2}-\d{2}[ T](\d{2}):(\d{2})/.exec(s);
  const hh = m && Number(m[1]) < 24 ? m[1] : "00";
  const mm = m && Number(m[2]) < 60 ? m[2] : "00";
  return `${data}T${hh}:${mm}:00-03:00`;
}

function horaHHMM(v: unknown): string | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(str(v));
  if (!m) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
}

function idAntigo(v: unknown): number | null {
  if (typeof v !== "number" && str(v) === "") return null; // Number("") seria 0
  const n = typeof v === "number" ? v : Number(str(v));
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export function transformar(origem: Origem): Transformado {
  const problemas: Problema[] = [];
  const erro = (tabela: string, ref: string, motivo: string) => problemas.push({ nivel: "erro", tabela, ref, motivo });
  const aviso = (tabela: string, ref: string, motivo: string) => problemas.push({ nivel: "aviso", tabela, ref, motivo });

  /** Texto com limite: acima do limite é truncado (aviso). */
  const texto = (v: unknown, max: number, tabela: string, ref: string, campo: string): string => {
    const s = str(v);
    if (s.length > max) {
      aviso(tabela, ref, `${campo} maior que ${max} caracteres (truncado)`);
      return s.slice(0, max);
    }
    return s;
  };
  const textoOuNull = (v: unknown, max: number, tabela: string, ref: string, campo: string): string | null => texto(v, max, tabela, ref, campo) || null;

  const dataOuNull = (v: unknown, tabela: string, ref: string, campo: string): string | null => {
    if (str(v) === "") return null;
    const d = dataISO(v);
    if (!d) aviso(tabela, ref, `${campo} inválida (ignorada)`);
    return d;
  };

  // ===== Colegas (cic.json) =====
  const colegas: ColegaRow[] = [];
  const nomesColegas = new Set<string>();
  lista(obj(origem.cic).colegas).forEach((c, i) => {
    const o = obj(c);
    const ref = `colega #${i + 1}`;
    const nome = texto(o.nome, 80, "ag_colegas", ref, "nome");
    if (!nome) return erro("ag_colegas", ref, "sem nome");
    if (nomesColegas.has(nome.toLowerCase())) return aviso("ag_colegas", ref, "nome repetido (ignorado)");
    nomesColegas.add(nome.toLowerCase());
    const g = str(o.genero).toUpperCase().slice(0, 1);
    const email = textoOuNull(o.email, 120, "ag_colegas", ref, "e-mail");
    colegas.push({ nome, genero: g === "M" || g === "F" ? g : null, email });
  });

  /** Garante que um nome citado numa demanda exista como colega (nome sem cadastro vira colega só com o nome). */
  const garantirColega = (nome: string): string | null => {
    const n = nome.trim().slice(0, 80);
    if (!n) return null;
    const chave = n.toLowerCase();
    if (!nomesColegas.has(chave)) {
      nomesColegas.add(chave);
      colegas.push({ nome: n, genero: null, email: null });
      aviso("ag_colegas", "responsável de demanda", "nome sem cadastro em cic.json: criado só com o nome");
    }
    return colegas.find((c) => c.nome.toLowerCase() === chave)?.nome ?? n;
  };

  // ===== Demandas (demandas_cic.json) =====
  const dm = obj(origem.demandas);
  const setores: string[] = [];
  for (const s of lista(dm.setores)) {
    const nome = str(s).slice(0, 60);
    if (nome && !setores.includes(nome)) setores.push(nome);
  }
  const demandas: DemandaRow[] = [];
  const idsDemanda = new Set<number>();
  const idsSub = new Set<number>();
  const contagemStatus: Record<string, number> = {};
  lista(dm.demandas).forEach((d, i) => {
    const o = obj(d);
    const id = idAntigo(o.id);
    const ref = `demanda id ${id ?? `#${i + 1}`}`;
    if (id === null) return erro("ag_demandas", ref, "id inválido");
    if (idsDemanda.has(id)) return erro("ag_demandas", ref, "id repetido");
    const titulo = texto(o.titulo, 200, "ag_demandas", ref, "título");
    if (!titulo) return erro("ag_demandas", ref, "sem título");
    idsDemanda.add(id);

    let status = STATUS[str(o.status)];
    if (!status) {
      aviso("ag_demandas", ref, "status desconhecido (assumido: não iniciada)");
      status = "nao_iniciada";
    }
    const posicao = contagemStatus[status] ?? 0;
    contagemStatus[status] = posicao + 1;

    const setor = textoOuNull(o.setor, 60, "ag_demandas", ref, "setor");
    if (setor && !setores.includes(setor)) setores.push(setor);

    const responsaveis: string[] = [];
    for (const r of lista(o.responsaveis)) {
      const nome = garantirColega(str(r));
      if (nome && !responsaveis.includes(nome)) responsaveis.push(nome);
    }

    const subs: SubdemandaRow[] = [];
    lista(o.subs).forEach((sx, j) => {
      const so = obj(sx);
      const sid = idAntigo(so.id);
      const sref = `${ref}, sub id ${sid ?? `#${j + 1}`}`;
      if (sid === null) return erro("ag_subdemandas", sref, "id inválido");
      if (idsSub.has(sid)) return erro("ag_subdemandas", sref, "id repetido");
      const st = texto(so.titulo, 200, "ag_subdemandas", sref, "título");
      if (!st) return erro("ag_subdemandas", sref, "sem título");
      idsSub.add(sid);
      const feita = so.feita === true;
      subs.push({
        origem_id: sid,
        titulo: st,
        responsavel: str(so.responsavel) ? garantirColega(str(so.responsavel)) : null,
        feita,
        feita_em: feita ? timestampSP(so.feita_em) : null,
        posicao: subs.length,
      });
    });

    demandas.push({
      origem_id: id,
      titulo,
      descricao: textoOuNull(o.descricao, 2000, "ag_demandas", ref, "descrição"),
      setor,
      status,
      prazo: dataOuNull(o.prazo, "ag_demandas", ref, "prazo"),
      entrega_real: status === "concluida" ? dataOuNull(o.entrega_real, "ag_demandas", ref, "entrega real") : null,
      posicao,
      created_at: timestampSP(o.criada_em),
      updated_at: timestampSP(o.atualizada_em),
      responsaveis,
      subs,
    });
  });

  // ===== Rotina (rotina_semana.json) =====
  const blocos: BlocoRow[] = [];
  const idsBloco = new Set<number>();
  lista(obj(origem.rotina).blocos).forEach((b, i) => {
    const o = obj(b);
    const id = idAntigo(o.id);
    const ref = `bloco id ${id ?? `#${i + 1}`}`;
    if (id === null) return erro("ag_rotina_blocos", ref, "id inválido");
    if (idsBloco.has(id)) return erro("ag_rotina_blocos", ref, "id repetido");
    const dia = typeof o.dia === "number" ? o.dia : Number(str(o.dia));
    if (!Number.isInteger(dia) || dia < 0 || dia > 6) return erro("ag_rotina_blocos", ref, "dia fora de 0-6");
    const inicio = horaHHMM(o.inicio);
    const fim = horaHHMM(o.fim);
    if (!inicio || !fim) return erro("ag_rotina_blocos", ref, "horário inválido");
    if (inicio >= fim) return erro("ag_rotina_blocos", ref, "fim não é depois do início");
    const titulo = texto(o.titulo, 100, "ag_rotina_blocos", ref, "atividade");
    if (!titulo) return erro("ag_rotina_blocos", ref, "sem atividade");
    let categoria = str(o.categoria);
    if (!CATEGORIAS_ROTINA.includes(categoria)) {
      if (categoria) aviso("ag_rotina_blocos", ref, "categoria desconhecida (assumida: Outros)");
      categoria = "Outros";
    }
    idsBloco.add(id);
    blocos.push({ origem_id: id, dia, inicio, fim, titulo, categoria });
  });

  // ===== Metas (metas.json) =====
  const metas: MetaRow[] = [];
  const idsMeta = new Set<number>();
  const idsSubmeta = new Set<number>();
  lista(obj(origem.metas).metas).forEach((m, i) => {
    const o = obj(m);
    const id = idAntigo(o.id);
    const ref = `meta id ${id ?? `#${i + 1}`}`;
    if (id === null) return erro("ag_metas", ref, "id inválido");
    if (idsMeta.has(id)) return erro("ag_metas", ref, "id repetido");
    const titulo = texto(o.titulo, 200, "ag_metas", ref, "título");
    if (!titulo) return erro("ag_metas", ref, "sem título");
    idsMeta.add(id);
    let categoria = str(o.categoria);
    if (!CATEGORIAS_META.includes(categoria)) {
      if (categoria) aviso("ag_metas", ref, "categoria desconhecida (assumida: Outros)");
      categoria = "Outros";
    }
    const subs: SubmetaRow[] = [];
    lista(o.subs).forEach((sx, j) => {
      const so = obj(sx);
      const sid = idAntigo(so.id);
      const sref = `${ref}, submeta id ${sid ?? `#${j + 1}`}`;
      if (sid === null) return erro("ag_submetas", sref, "id inválido");
      if (idsSubmeta.has(sid)) return erro("ag_submetas", sref, "id repetido");
      const st = texto(so.titulo, 200, "ag_submetas", sref, "título");
      if (!st) return erro("ag_submetas", sref, "sem título");
      idsSubmeta.add(sid);
      subs.push({ origem_id: sid, titulo: st, prazo: dataOuNull(so.prazo, "ag_submetas", sref, "prazo"), concluida: so.concluida === true, posicao: subs.length });
    });
    metas.push({ origem_id: id, titulo, categoria, prazo: dataOuNull(o.prazo, "ag_metas", ref, "prazo"), concluida: o.concluida === true, subs });
  });

  // ===== Finanças (financas.json) =====
  const fin = obj(origem.financas);
  const categorias: CategoriaRow[] = [];
  for (const [tipo, chaveLista, chaveSub] of [
    ["receita", "categorias_receita", "subcategorias_receita"],
    ["despesa", "categorias_despesa", "subcategorias_despesa"],
  ] as const) {
    const subs = obj(fin[chaveSub]);
    const vistos = new Set<string>();
    for (const c of lista(fin[chaveLista])) {
      const nome = str(c).slice(0, 60);
      if (!nome || vistos.has(nome)) continue;
      vistos.add(nome);
      const subcategorias = [...new Set(lista(subs[nome]).map((s) => str(s).slice(0, 60)).filter(Boolean))].slice(0, 50);
      categorias.push({ tipo, nome, subcategorias });
    }
  }

  const transacoes: TransacaoRow[] = [];
  const idsTx = new Set<number>();
  lista(fin.transacoes).forEach((t, i) => {
    const o = obj(t);
    const id = idAntigo(o.id);
    const ref = `transação id ${id ?? `#${i + 1}`}`;
    if (id === null) return erro("ag_fin_transacoes", ref, "id inválido");
    if (idsTx.has(id)) return erro("ag_fin_transacoes", ref, "id repetido");
    const tipo = str(o.tipo);
    if (tipo !== "receita" && tipo !== "despesa") return erro("ag_fin_transacoes", ref, "tipo inválido");
    const descricao = texto(o.descricao, 120, "ag_fin_transacoes", ref, "descrição");
    if (!descricao) return erro("ag_fin_transacoes", ref, "sem descrição");
    const valorBruto = typeof o.valor === "number" ? o.valor : Number(str(o.valor));
    if (!Number.isFinite(valorBruto) || valorBruto <= 0 || valorBruto >= 1_000_000_000) return erro("ag_fin_transacoes", ref, "valor inválido (precisa ser maior que zero)");
    const data = dataISO(o.data);
    if (!data) return erro("ag_fin_transacoes", ref, "data inválida");
    const categoria = texto(o.categoria, 60, "ag_fin_transacoes", ref, "categoria");
    if (!categoria) return erro("ag_fin_transacoes", ref, "sem categoria");
    idsTx.add(id);

    const pagamentos: Array<{ mes: string; pago: boolean }> = [];
    for (const [mes, pago] of Object.entries(obj(o.pagamentos))) {
      if (/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) pagamentos.push({ mes, pago: pago === true });
      else aviso("ag_fin_pagamentos", ref, "mês de pagamento inválido (ignorado)");
    }
    const recorrente = o.recorrente === true;

    transacoes.push({
      origem_id: id,
      tipo,
      descricao,
      valor: Math.round(valorBruto * 100) / 100,
      categoria,
      subcategoria: textoOuNull(o.subcategoria, 60, "ag_fin_transacoes", ref, "subcategoria"),
      data,
      recorrente,
      data_fim: recorrente ? dataOuNull(o.data_fim, "ag_fin_transacoes", ref, "data final") : null,
      contracheque: o.contracheque === true,
      pago: o.pago === true,
      receita_associada: tipo === "despesa" ? textoOuNull(o.receita_associada, 120, "ag_fin_transacoes", ref, "receita associada") : null,
      created_at: timestampSP(o.criada_em),
      pagamentos: recorrente ? pagamentos : [],
    });
  });

  return { colegas, setores, demandas, blocos, metas, categorias, transacoes, problemas };
}

export type Contagem = { tabela: string; lidos: number; importaveis: number };

/** Contagens para o dry-run (sem valores). */
export function contar(t: Transformado, origem: Origem): Contagem[] {
  const lidos = (v: unknown) => lista(v).length;
  const subsDem = t.demandas.reduce((s, d) => s + d.subs.length, 0);
  const subsMeta = t.metas.reduce((s, m) => s + m.subs.length, 0);
  const lidosSubsDem = lista(obj(origem.demandas).demandas).reduce<number>((s, d) => s + lista(obj(d).subs).length, 0);
  const lidosSubsMeta = lista(obj(origem.metas).metas).reduce<number>((s, m) => s + lista(obj(m).subs).length, 0);
  const lidosCats = lista(obj(origem.financas).categorias_receita).length + lista(obj(origem.financas).categorias_despesa).length;
  return [
    { tabela: "ag_colegas", lidos: lidos(obj(origem.cic).colegas), importaveis: t.colegas.length },
    { tabela: "ag_setores", lidos: lidos(obj(origem.demandas).setores), importaveis: t.setores.length },
    { tabela: "ag_demandas", lidos: lidos(obj(origem.demandas).demandas), importaveis: t.demandas.length },
    { tabela: "ag_subdemandas", lidos: lidosSubsDem, importaveis: subsDem },
    { tabela: "ag_demanda_responsaveis", lidos: t.demandas.reduce((s, d) => s + d.responsaveis.length, 0), importaveis: t.demandas.reduce((s, d) => s + d.responsaveis.length, 0) },
    { tabela: "ag_rotina_blocos", lidos: lidos(obj(origem.rotina).blocos), importaveis: t.blocos.length },
    { tabela: "ag_metas", lidos: lidos(obj(origem.metas).metas), importaveis: t.metas.length },
    { tabela: "ag_submetas", lidos: lidosSubsMeta, importaveis: subsMeta },
    { tabela: "ag_fin_categorias", lidos: lidosCats, importaveis: t.categorias.length },
    { tabela: "ag_fin_transacoes", lidos: lidos(obj(origem.financas).transacoes), importaveis: t.transacoes.length },
    { tabela: "ag_fin_pagamentos", lidos: t.transacoes.reduce((s, x) => s + x.pagamentos.length, 0), importaveis: t.transacoes.reduce((s, x) => s + x.pagamentos.length, 0) },
  ];
}
