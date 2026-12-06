"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { excluirColega, salvarColega } from "@/app/(app)/agenda/colegas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, btnDangerCls, btnSecondaryCls, inputCls } from "@/components/ui";
import { Avatar, selectCls } from "./ui";
import type { Colega } from "@/lib/agenda/types";

function Campos({ colega }: { colega?: Colega }) {
  return (
    <>
      {colega && <input type="hidden" name="id" value={colega.id} />}
      <div>
        <Label htmlFor={`nome-${colega?.id ?? "novo"}`}>Nome do colega</Label>
        <input id={`nome-${colega?.id ?? "novo"}`} name="nome" type="text" required maxLength={80} defaultValue={colega?.nome ?? ""} className={inputCls} />
      </div>
      <div>
        <Label htmlFor={`email-${colega?.id ?? "novo"}`}>E-mail (opcional)</Label>
        <input
          id={`email-${colega?.id ?? "novo"}`}
          name="email"
          type="email"
          inputMode="email"
          maxLength={120}
          placeholder="nome@empresa.com.br"
          defaultValue={colega?.email ?? ""}
          className={inputCls}
        />
      </div>
      <div>
        <Label htmlFor={`genero-${colega?.id ?? "novo"}`}>Gênero</Label>
        <select id={`genero-${colega?.id ?? "novo"}`} name="genero" defaultValue={colega?.genero ?? ""} className={selectCls}>
          <option value="">Não informar</option>
          <option value="M">Masculino</option>
          <option value="F">Feminino</option>
        </select>
      </div>
    </>
  );
}

export function NovoColegaForm() {
  const [state, action] = useActionState(salvarColega, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-3">
      <Campos />
      <SubmitButton pendingText="Adicionando...">Adicionar colega</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function ColegaItem({ colega }: { colega: Colega }) {
  const [editando, setEditando] = useState(false);
  const [state, action] = useActionState(salvarColega, null);
  useEffect(() => {
    if (state?.ok) setEditando(false);
  }, [state]);

  if (editando) {
    return (
      <li className="rounded-xl border border-emerald-300 p-3 dark:border-emerald-800">
        <form action={action} className="space-y-3">
          <Campos colega={colega} />
          <SubmitButton>Salvar</SubmitButton>
          <FormMessage state={state} />
        </form>
        <button type="button" onClick={() => setEditando(false)} className={`${btnSecondaryCls} mt-2 w-full`}>
          Cancelar
        </button>
      </li>
    );
  }

  return (
    <li className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <div className="flex items-center gap-3">
        <Avatar nome={colega.nome} tamanho="h-10 w-10 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{colega.nome}</p>
          <p className="truncate text-sm text-slate-500 dark:text-slate-400">{colega.email ?? "sem e-mail"}</p>
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => setEditando(true)} className={`${btnSecondaryCls} min-h-11 flex-1 py-2`}>
          Editar
        </button>
        <form
          action={excluirColega}
          className="flex-1"
          onSubmit={(e) => {
            if (!confirm(`Remover ${colega.nome}? Ele(a) sai das demandas em que participa.`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={colega.id} />
          <SubmitButton className={`${btnDangerCls} min-h-11 w-full py-2`} pendingText="Removendo...">
            Remover
          </SubmitButton>
        </form>
      </div>
    </li>
  );
}
