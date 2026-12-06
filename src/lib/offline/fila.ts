// Fila de alterações feitas sem internet (só no navegador; nunca importe em Server Component).
// Cada operação guarda: qual ação chamar no servidor, os argumentos e a "ação de tela" (para continuar
// aparecendo na lista enquanto não sobe). Fica no localStorage: sobrevive a fechar o app.
import { useSyncExternalStore } from "react";

export type Escopo = "fin" | "rev";

export type OpFila = {
  id: string;
  escopo: Escopo;
  listaId: string;
  /** Nome da ação no registro de executores (ex.: "fin.adicionarItem"). */
  chave: string;
  args: unknown[];
  /** Ação aplicada na tela (reducer do componente). */
  acao: unknown;
  /** Id provisório do item criado offline (trocado pelo real ao subir). */
  tmpId?: string;
  em: number;
};

const CHAVE = "agenda-tiox:fila-offline";
const VAZIA: OpFila[] = [];
let cache: OpFila[] | null = null;
const ouvintes = new Set<() => void>();

function ler(): OpFila[] {
  if (typeof window === "undefined") return VAZIA;
  if (cache) return cache;
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    cache = bruto ? (JSON.parse(bruto) as OpFila[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function gravar(ops: OpFila[]) {
  cache = ops;
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(ops));
  } catch {
    /* armazenamento cheio/bloqueado: fica só na memória */
  }
  ouvintes.forEach((f) => f());
}

export function filaAtual(): OpFila[] {
  return ler();
}

export function enfileirar(op: Omit<OpFila, "id" | "em">) {
  gravar([...ler(), { ...op, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, em: Date.now() }]);
}

export function removerOp(id: string) {
  gravar(ler().filter((o) => o.id !== id));
}

/** Depois que um item criado offline sobe, troca o id provisório pelo real nas operações seguintes. */
export function trocarId(tmpId: string, real: string) {
  const troca = (v: unknown): unknown => (v === tmpId ? real : v);
  gravar(ler().map((o) => ({ ...o, args: o.args.map(troca) })));
}

function assinar(f: () => void) {
  ouvintes.add(f);
  const deOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE) {
      cache = null;
      f();
    }
  };
  window.addEventListener("storage", deOutraAba);
  return () => {
    ouvintes.delete(f);
    window.removeEventListener("storage", deOutraAba);
  };
}

/** Fila reativa (re-renderiza quando muda). */
export function useFila(): OpFila[] {
  return useSyncExternalStore(assinar, ler, () => VAZIA);
}

/** Aplica as operações pendentes de uma lista sobre os itens vindos do servidor. */
export function aplicarFila<T>(itens: T[], fila: OpFila[], escopo: Escopo, listaId: string, reduzir: (itens: T[], acao: never) => T[]): T[] {
  return fila.filter((o) => o.escopo === escopo && o.listaId === listaId && o.acao).reduce((acc, o) => reduzir(acc, o.acao as never), itens);
}

export function estaOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** Erro de rede (fetch falhou) — diferente de erro de validação devolvido pelo servidor. */
export function ehErroDeRede(e: unknown): boolean {
  return estaOffline() || (e instanceof TypeError && /fetch|network|load failed/i.test(e.message));
}
