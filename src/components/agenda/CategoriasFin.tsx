"use client";

import { useActionState, useEffect, useRef } from "react";
import { adicionarCategoria, adicionarSubcategoria, excluirCategoria, removerSubcategoria } from "@/app/(app)/agenda/financas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { btnDangerCls, btnSecondaryCls, inputCls } from "@/components/ui";
import type { CategoriaFin, TipoTransacao } from "@/lib/agenda/types";

export function NovaCategoriaForm({ tipo }: { tipo: TipoTransacao }) {
  const [state, action] = useActionState(adicionarCategoria, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-2">
      <input type="hidden" name="tipo" value={tipo} />
      <div className="flex gap-2">
        <input name="nome" type="text" required maxLength={60} placeholder="Nova categoria" aria-label="Nova categoria" className={inputCls} />
        <SubmitButton className={`${btnSecondaryCls} shrink-0`} pendingText="...">
          ＋
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

function NovaSubcategoria({ categoria }: { categoria: CategoriaFin }) {
  const [state, action] = useActionState(adicionarSubcategoria, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-2">
      <input type="hidden" name="id" value={categoria.id} />
      <div className="flex gap-2">
        <input name="nome" type="text" required maxLength={60} placeholder={`Nova subcategoria de ${categoria.nome}`} aria-label={`Nova subcategoria de ${categoria.nome}`} className={inputCls} />
        <SubmitButton className={`${btnSecondaryCls} shrink-0`} pendingText="...">
          ＋
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function CategoriaItem({ categoria }: { categoria: CategoriaFin }) {
  return (
    <li className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{categoria.nome}</p>
        <form
          action={excluirCategoria}
          onSubmit={(e) => {
            if (!confirm(`Excluir a categoria “${categoria.nome}”? As transações já lançadas não mudam.`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={categoria.id} />
          <SubmitButton className={`${btnDangerCls} min-h-11 px-4 py-2`} pendingText="...">
            Excluir
          </SubmitButton>
        </form>
      </div>
      {categoria.subcategorias.length > 0 && (
        <ul className="space-y-1">
          {categoria.subcategorias.map((s) => (
            <li key={s} className="flex items-center justify-between gap-2 pl-3 text-sm text-slate-600 dark:text-slate-300">
              <span>↳ {s}</span>
              <form action={removerSubcategoria}>
                <input type="hidden" name="id" value={categoria.id} />
                <input type="hidden" name="nome" value={s} />
                <button type="submit" className="h-11 rounded-xl px-3" aria-label={`Remover subcategoria ${s}`}>
                  ✕
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <NovaSubcategoria categoria={categoria} />
    </li>
  );
}
