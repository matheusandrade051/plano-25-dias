"use client";

import { useActionState, useEffect, useRef } from "react";
import { adicionarSub } from "@/app/(app)/agenda/demandas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, inputCls } from "@/components/ui";
import { selectCls } from "./ui";
import type { Colega } from "@/lib/agenda/types";

export function AddSubForm({ demandaId, colegas }: { demandaId: string; colegas: Colega[] }) {
  const [state, action] = useActionState(adicionarSub, null);
  const form = useRef<HTMLFormElement>(null);

  // Limpa o formulário depois de adicionar.
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="space-y-2">
      <input type="hidden" name="demanda_id" value={demandaId} />
      <div>
        <Label htmlFor="nova-sub">Nova subdemanda</Label>
        <input id="nova-sub" name="titulo" type="text" required maxLength={200} className={inputCls} />
      </div>
      <div>
        <Label htmlFor="nova-sub-resp">Responsável</Label>
        <select id="nova-sub-resp" name="responsavel_id" defaultValue="" className={selectCls}>
          <option value="">—</option>
          {colegas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </div>
      <SubmitButton pendingText="Adicionando...">Adicionar subdemanda</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
