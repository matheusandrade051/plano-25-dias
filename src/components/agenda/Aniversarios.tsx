"use client";

import { useActionState, useEffect, useRef } from "react";
import { salvarAniversario } from "@/app/(app)/configuracoes/aniversarios-actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { btnSecondaryCls, inputCls } from "@/components/ui";
import { fmtDiaMes, type Aniversario } from "@/lib/agenda/aniversarios";

/** Adicionar (sem `aniversario`) ou editar um aniversariante. */
export function AniversarioForm({ aniversario }: { aniversario?: Aniversario }) {
  const [state, action] = useActionState(salvarAniversario, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && !aniversario) {
      ref.current?.reset();
      ref.current?.querySelector<HTMLInputElement>("input[name=nome]")?.focus();
    }
  }, [state, aniversario]);
  const a = aniversario;
  const k = a?.id ?? "novo";
  const data = a ? `${fmtDiaMes(a.dia, a.mes)}${a.ano ? `/${a.ano}` : ""}` : "";
  return (
    <form ref={ref} action={action} className="space-y-2">
      {a && <input type="hidden" name="id" value={a.id} />}
      <div className="grid gap-2 sm:grid-cols-[1fr_130px_120px]">
        <input name="nome" required maxLength={80} defaultValue={a?.nome ?? ""} placeholder="Nome (ex.: Mãe)" aria-label="Nome" className={inputCls} />
        <input
          name="data"
          required
          inputMode="numeric"
          maxLength={10}
          defaultValue={data}
          placeholder="dd/mm ou dd/mm/aaaa"
          aria-label="Data do aniversário"
          title="15/03 ou 15/03/1990 (com o ano o app mostra a idade)"
          className={inputCls}
          id={`aniv-data-${k}`}
        />
        <input
          name="presente"
          inputMode="decimal"
          defaultValue={a?.presente ? String(a.presente).replace(".", ",") : ""}
          placeholder="Presente R$"
          aria-label="Quanto gastar no presente (opcional)"
          className={inputCls}
        />
      </div>
      <input name="obs" maxLength={200} defaultValue={a?.obs ?? ""} placeholder="Ideia de presente (opcional)" aria-label="Ideia de presente" className={inputCls} />
      <div className="flex items-center gap-2">
        <SubmitButton className={`${btnSecondaryCls} !min-h-9`}>{a ? "Salvar" : "＋ Adicionar aniversariante"}</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
