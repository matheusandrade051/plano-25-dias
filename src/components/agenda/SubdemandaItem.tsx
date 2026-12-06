"use client";

import { useActionState, useEffect, useState } from "react";
import { alternarSub, excluirSub, moverSub, reordenarSub, salvarSub } from "@/app/(app)/agenda/demandas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, btnSecondaryCls, inputCls } from "@/components/ui";
import { Avatar, iconBtnCls, iconBtnDangerCls, selectCls } from "./ui";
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
  const [movendo, setMovendo] = useState(false);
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

  const meta = [
    cronograma ? `📅 ${cronograma}` : null,
    sub.feita && sub.feita_em ? `✓ ${sub.feita_em.slice(8, 10)}/${sub.feita_em.slice(5, 7)}` : null,
  ].filter(Boolean);

  return (
    <li className="group rounded-lg px-1 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
      <div className="flex items-center gap-2">
        <form action={alternarSub} className="flex">
          <input type="hidden" name="id" value={sub.id} />
          <input type="hidden" name="feita" value={String(!sub.feita)} />
          <button
            type="submit"
            aria-label={sub.feita ? "Marcar como pendente" : "Marcar como feita"}
            aria-pressed={sub.feita}
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[11px] transition active:scale-90 ${
              sub.feita ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-400 hover:border-emerald-500 dark:border-slate-500"
            }`}
          >
            {sub.feita ? "✓" : ""}
          </button>
        </form>

        <div className="min-w-0 flex-1">
          <p className={`truncate text-sm ${sub.feita ? "text-slate-400 line-through" : ""}`} title={sub.titulo}>
            {posicao !== null && <span className="mr-1 text-slate-400">{posicao}.</span>}
            {sub.titulo}
          </p>
          {(responsavel || meta.length > 0) && (
            <p className="flex items-center gap-1.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {responsavel && (
                <>
                  <Avatar nome={responsavel.nome} tamanho="h-4 w-4 text-[8px]" /> {responsavel.nome}
                </>
              )}
              {responsavel && meta.length > 0 && <span aria-hidden>·</span>}
              {meta.join(" · ")}
            </p>
          )}
        </div>

        {/* Ações: sempre visíveis, mais suaves até passar o mouse na linha. */}
        <div className="flex shrink-0 items-center lg:opacity-60 lg:transition lg:group-focus-within:opacity-100 lg:group-hover:opacity-100">
          {!sub.feita && (
            <>
              <form action={reordenarSub} className="flex">
                <input type="hidden" name="id" value={sub.id} />
                <input type="hidden" name="direcao" value="cima" />
                <button type="submit" disabled={primeira} className={iconBtnCls} aria-label="Subir prioridade" title="Subir">
                  ▲
                </button>
              </form>
              <form action={reordenarSub} className="flex">
                <input type="hidden" name="id" value={sub.id} />
                <input type="hidden" name="direcao" value="baixo" />
                <button type="submit" disabled={ultima} className={iconBtnCls} aria-label="Descer prioridade" title="Descer">
                  ▼
                </button>
              </form>
            </>
          )}
          {outrasDemandas.length > 0 && (
            <button type="button" onClick={() => setMovendo((v) => !v)} className={iconBtnCls} aria-label="Mover para outra demanda" title="Mover para outra demanda" aria-expanded={movendo}>
              ⇄
            </button>
          )}
          <button type="button" onClick={() => setEditando(true)} className={iconBtnCls} aria-label="Editar" title="Editar">
            ✎
          </button>
          <form
            action={excluirSub}
            className="flex"
            onSubmit={(e) => {
              if (!confirm("Excluir esta subdemanda?")) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={sub.id} />
            <SubmitButton className={iconBtnDangerCls} pendingText="…" aria-label="Excluir">
              ✕
            </SubmitButton>
          </form>
        </div>
      </div>

      {movendo && outrasDemandas.length > 0 && (
        <form action={moverSub} className="mt-1.5 flex gap-2 pl-7">
          <input type="hidden" name="id" value={sub.id} />
          <select name="destino_id" required defaultValue="" className={`${selectCls} py-1.5`} aria-label="Demanda de destino">
            <option value="" disabled>
              Mover para...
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
      )}
    </li>
  );
}
