"use client";

import { usePathname } from "next/navigation";

/** Telas de painel da Agenda que aproveitam a largura do desktop. */
const LARGAS = ["/agenda", "/agenda/rotina", "/agenda/metas", "/agenda/financas", "/agenda/favoritos", "/treinos", "/treinos/catalogo", "/treinos/modelos", "/treinos/evolucao", "/agendamentos"];

/**
 * Largura do conteúdo: no celular, coluna estreita (max-w-md);
 * no desktop, painéis da Agenda largos e formulários/Minha Saúde numa coluna média.
 */
export function Conteudo({ children }: { children: React.ReactNode }) {
  const larga = LARGAS.includes(usePathname());
  return <div className={`mx-auto w-full max-w-md ${larga ? "lg:max-w-6xl" : "lg:max-w-3xl"}`}>{children}</div>;
}
