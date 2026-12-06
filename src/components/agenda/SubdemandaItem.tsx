"use client";

import { useActionState, useEffect, useState } from "react";
import { alternarSub, excluirSub, moverSub, reordenarSub, salvarSub } from "@/app/(app)/agenda/demandas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, btnDangerCls, btnSecondaryCls, inputCls } from "@/components/ui";
import { Avatar, iconBtnCls, selectCls } from "./ui";
import type { Colega, Subdemanda } from "@/lib/agenda/types";

export function SubdemandaItem({
  sub,
  posicao,
  colegas,
  outrasDemandas,
  cronograma,
  primeira,
  ultima,
}: {
  sub: Subdemanda;
  /** Posição de prioridade (1 = mais prioritária); null quando já concluída. */
  posicao: number | null;
  colegas: Colega[];
  outrasDemandas: Array<{ id: string; titulo: string }>;
  /** Janela estimada em horas úteis (só para pendentes). */
  cronograma?: string;
  primeira: boolean;
  ultima: boolean;
}) {
  const [editando, setEditando] = useState(false);
  const [state, action] = useActionState(salvarSub, null);
  const responsavel = colegas.find((c) => c.id === sub.responsavel_id);

  // Fecha a edição depois de salvar com sucesso.
  useEffect(() => {
    if (state?.ok) setEditando(false);
  }, [state]);

  if (editando) {
    return (
      <li className="space-y-2 rounded-xl border border-emerald-300 p-3 dark:border-emerald-800">
        <form action={action} className="space-y-2">
          <input type="hidden" name="id" value={sub.id} />
          <div>
            <Label htmlFor={`st-${sub.id}`}>Subdemanda</Label>
            <input id={`st-${sub.id}`} name="titulo" type="text" required maxLength={200} defaultValue={sub.titulo} className={inputCls} />
          </div>
          <div>
            <Label htmlFor={`sr-${sub.id}`}>Responsável</Label>
            <select id={`sr-${sub.id}`} name="responsavel_id" defaultValue={sub.responsavel_id ?? ""} className={selectCls}>
              <option value="">—</option>
              {colegas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton>Salvar</SubmitButton>
          <FormMessage state={state} />
        </form>
        <button type="button" onClick={() => setEditando(false)} className={`${btnSecondaryCls} w-full`}>
          Cancelar
        </button>
      </li>
    );
  }

  return (
    <li className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <div className="flex items-start gap-3">
        <form action={alternarSub}>
          <input type="hidden" name="id" value={sub.id} />
          <input type="hidden" name="feita" value={String(!sub.feita)} />
          <button
            type="submit"
            aria-label={sub.feita ? "Marcar como pendente" : "Marcar como feita"}
            aria-pressed={sub.feita}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 text-lg transition active:scale-95 ${
              sub.feita ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
            }`}
          >
            {sub.feita ? "✓" : ""}
          </button>
        </form>
        <div className="min-w-0 flex-1">
          <p className={`font-medium leading-snug ${sub.feita ? "text-slate-400 line-through" : ""}`}>
            {posicao !== null && <span className="mr-1 text-slate-400">{posicao}.</span>}
            {sub.titulo}
          </p>
          {responsavel && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Avatar nome={responsavel.nome} tamanho="h-5 w-5 text-[9px]" /> {responsavel.nome}
            </p>
          )}
          {cronograma && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">📅 {cronograma}</p>}
          {sub.feita && sub.feita_em && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              ✅ concluída em {sub.feita_em.slice(8, 10)}/{sub.feita_em.slice(5, 7)}
            </p>
          )}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setEditando(true)} className={`${btnSecondaryCls} min-h-11 px-4 py-2`}>
          Editar
        </button>
        {!sub.feita && (
          <>
            <form action={reordenarSub}>
              <input type="hidden" name="id" value={sub.id} />
              <input type="hidden" name="direcao" value="cima" />
              <button type="submit" disabled={primeira} className={iconBtnCls} aria-label="Subir prioridade">
                ▲
              </button>
            </form>
            <form action={reordenarSub}>
              <input type="hidden" name="id" value={sub.id} />
              <input type="hidden" name="direcao" value="baixo" />
              <button type="submit" disabled={ultima} className={iconBtnCls} aria-label="Descer prioridade">
                ▼
              </button>
            </form>
          </>
        )}
        <form
          action={excluirSub}
          className="ml-auto"
          onSubmit={(e) => {
            if (!confirm("Excluir esta subdemanda?")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={sub.id} />
          <SubmitButton className={`${btnDangerCls} min-h-11 px-4 py-2`} pendingText="Excluindo...">
            Excluir
          </SubmitButton>
        </form>
      </div>

      {outrasDemandas.length > 0 && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2 text-sm text-slate-600 dark:text-slate-300">⇄ Mover para outra demanda</summary>
          <form action={moverSub} className="mt-1 flex gap-2">
            <input type="hidden" name="id" value={sub.id} />
            <select name="destino_id" required defaultValue="" className={selectCls} aria-label="Demanda de destino">
              <option value="" disabled>
                Escolha a demanda...
              </option>
              {outrasDemandas.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.titulo}
                </option>
              ))}
            </select>
            <SubmitButton className={`${btnSecondaryCls} shrink-0`} pendingText="...">
              Mover
            </SubmitButton>
          </form>
        </details>
      )}
    </li>
  );
}
