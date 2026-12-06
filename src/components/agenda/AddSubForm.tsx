"use client";

import { useActionState, useEffect, useRef } from "react";
import { adicionarSub } from "@/app/(app)/agenda/demandas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { inputCls } from "@/components/ui";
import { selectCls } from "./ui";
import type { Colega } from "@/lib/agenda/types";

/** Adicionar subdemanda em uma linha: digite e Enter. Responsável é opcional. */
export function AddSubForm({ demandaId, colegas }: { demandaId: string; colegas: Colega[] }) {
  const [state, action] = useActionState(adicionarSub, null);
  const form = useRef<HTMLFormElement>(null);
  const titulo = useRef<HTMLInputElement>(null);

  // Limpa e devolve o foco para digitar a próxima em seguida.
  useEffect(() => {
    if (state?.ok) {
      form.current?.reset();
      titulo.current?.focus();
    }
  }, [state]);

  return (
    <form ref={form} action={action}>
      <input type="hidden" name="demanda_id" value={demandaId} />
      <div className="flex flex-wrap gap-2 sm:flex-nowrap">
        <input
          ref={titulo}
          name="titulo"
          type="text"
          required
          maxLength={200}
          placeholder="＋ Nova subdemanda (Enter para adicionar)"
          aria-label="Nova subdemanda"
          className={`${inputCls} min-w-0 flex-1 basis-full sm:basis-auto`}
        />
        {colegas.length > 0 && (
          <select name="responsavel_id" defaultValue="" aria-label="Responsável" className={`${selectCls} flex-1 sm:w-44 sm:flex-none`}>
            <option value="">Sem responsável</option>
            {colegas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        )}
        <SubmitButton
          pendingText="..."
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60 lg:min-h-9"
        >
          Adicionar
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
