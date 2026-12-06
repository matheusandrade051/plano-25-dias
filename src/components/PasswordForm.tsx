"use client";

import { useActionState, useEffect, useRef } from "react";
import { definirSenha } from "@/app/(app)/configuracoes/actions";
import { FormMessage } from "./FormMessage";
import { SubmitButton } from "./SubmitButton";
import { Label, inputCls } from "./ui";

/** Define ou troca a senha da conta (pendência antiga: antes só dava para criar pela tela do Supabase). */
export function PasswordForm() {
  const [state, action] = useActionState(definirSenha, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-3">
      <div>
        <Label htmlFor="senha">Nova senha</Label>
        <input id="senha" name="senha" type="password" autoComplete="new-password" minLength={8} maxLength={72} required className={inputCls} />
      </div>
      <div>
        <Label htmlFor="confirmacao">Repita a nova senha</Label>
        <input id="confirmacao" name="confirmacao" type="password" autoComplete="new-password" minLength={8} maxLength={72} required className={inputCls} />
      </div>
      <SubmitButton pendingText="Salvando...">Definir senha</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
