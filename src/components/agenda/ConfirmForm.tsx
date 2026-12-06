"use client";

import type { ReactNode } from "react";

/** Formulário que pede confirmação antes de enviar (ações destrutivas). */
export function ConfirmForm({
  action,
  mensagem,
  children,
  className,
}: {
  action: (formData: FormData) => void | Promise<void>;
  mensagem: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={(e) => {
        if (!confirm(mensagem)) e.preventDefault();
      }}
    >
      {children}
    </form>
  );
}
