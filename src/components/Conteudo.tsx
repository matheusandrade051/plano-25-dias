"use client";

import { usePathname } from "next/navigation";

/** Telas de painel da Agenda que aproveitam a largura do desktop. */
const LARGAS = ["/agenda", "/agenda/rotina", "/agenda/metas", "/agenda/financas", "/agenda/financas/mensal", "/agenda/favoritos"];

/**
 * Largura do conteúdo: no celular, coluna estreita (max-w-md);
 * no desktop, painéis da Agenda largos e formulários/Plano 25 dias numa coluna média.
 */
export function Conteudo({ children }: { children: React.ReactNode }) {
  const larga = LARGAS.includes(usePathname());
  return <div className={`mx-auto w-full max-w-md ${larga ? "lg:max-w-6xl" : "lg:max-w-3xl"}`}>{children}</div>;
}
