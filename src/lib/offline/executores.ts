// Registro das ações que podem ser feitas sem internet e subir depois (uso só no navegador).
import * as fin from "@/app/(app)/agenda/financas/listas-actions";
import * as rev from "@/app/(app)/agendamentos/actions";
import { ehErroDeRede, enfileirar, estaOffline, filaAtual, removerOp, trocarId, type OpFila } from "./fila";

type Resultado = { ok: true; id?: string } | { ok: false; erro: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- cada ação tem a sua assinatura
type Executor = (...args: any[]) => Promise<Resultado>;

export const EXECUTORES: Record<string, Executor> = {
  "fin.adicionarItem": fin.adicionarItem,
  "fin.editarItem": fin.editarItem,
  "fin.marcarPago": fin.marcarPago,
  "fin.marcarImportante": fin.marcarImportante,
  "fin.excluirItem": fin.excluirItem,
  "fin.limparPagos": fin.limparPagos,
  "rev.adicionarItem": rev.adicionarItem,
  "rev.editarItem": rev.editarItem,
  "rev.marcarFeito": rev.marcarFeito,
  "rev.marcarImportante": rev.marcarImportante,
  "rev.excluirItem": rev.excluirItem,
  "rev.limparFeitos": rev.limparFeitos,
};

export type ResultadoFila = Resultado & { offline?: boolean };

/** Chama a ação no servidor; sem internet (ou se a rede cair no meio), guarda na fila e devolve ok. */
export async function chamarOuEnfileirar(op: Omit<OpFila, "id" | "em">): Promise<ResultadoFila> {
  const exec = EXECUTORES[op.chave];
  if (!exec) return { ok: false, erro: "Ação desconhecida." };
  // Se já há coisa na fila desta lista, entra na fila também (mantém a ordem das alterações).
  const temFila = filaAtual().some((o) => o.escopo === op.escopo && o.listaId === op.listaId);
  if (estaOffline() || temFila) {
    enfileirar(op);
    if (!estaOffline()) void sincronizar();
    return { ok: true, offline: true };
  }
  try {
    return await exec(...op.args);
  } catch (e) {
    if (!ehErroDeRede(e)) return { ok: false, erro: "Não foi possível salvar. Recarregue a página e tente de novo." };
    enfileirar(op);
    return { ok: true, offline: true };
  }
}

let rodando: Promise<SincResultado> | null = null;
export type SincResultado = { enviados: number; erros: string[]; parou: boolean };

/** Sobe a fila na ordem. Para no primeiro erro de rede (tenta de novo quando a conexão voltar). */
export function sincronizar(): Promise<SincResultado> {
  if (rodando) return rodando;
  rodando = (async () => {
    const res: SincResultado = { enviados: 0, erros: [], parou: false };
    for (;;) {
      const op = filaAtual()[0];
      if (!op) break;
      if (estaOffline()) {
        res.parou = true;
        break;
      }
      // Item criado offline que não conseguiu subir: as operações dele não têm como ir.
      if (op.args.some((a) => typeof a === "string" && a.startsWith("tmp-"))) {
        removerOp(op.id);
        continue;
      }
      const exec = EXECUTORES[op.chave];
      if (!exec) {
        removerOp(op.id);
        continue;
      }
      let r: Resultado;
      try {
        r = await exec(...op.args);
      } catch {
        res.parou = true; // rede caiu de novo (ou versão nova do app: recarregar resolve)
        break;
      }
      removerOp(op.id);
      if (r.ok) {
        res.enviados++;
        if (op.tmpId && r.id) trocarId(op.tmpId, r.id);
      } else {
        res.erros.push(r.erro);
      }
    }
    return res;
  })().finally(() => {
    rodando = null;
  });
  return rodando;
}
