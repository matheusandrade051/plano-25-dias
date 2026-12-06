"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { areaAtual } from "@/lib/area";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  /** Prefixos de rota que deixam o item ativo. */
  ativoEm?: string[];
  /** Só no menu lateral do desktop (no celular a troca é pelo alternador do topo). */
  soDesktop?: boolean;
  /** Rótulo curto para a barra inferior do celular. */
  curto?: string;
};

// Área "Minha Saúde".
const ITENS_SAUDE: NavItem[] = [
  { href: "/", label: "Hoje", icon: "🏠" },
  { href: "/peso", label: "Peso", icon: "⚖️" },
  { href: "/alimentacao", label: "Comida", icon: "🍽️" },
  { href: "/treinos", label: "Treinos", icon: "🏋️" },
  { href: "/agendamentos", label: "Agendamentos", icon: "🩺", curto: "Consultas" },
  { href: "/historico", label: "Histórico", icon: "📅" },
  { href: "/configuracoes", label: "Ajustes", icon: "⚙️" },
];

// Área "Agenda".
const ITENS_AGENDA: NavItem[] = [
  { href: "/agenda", label: "Demandas", icon: "📋", ativoEm: ["/agenda/demandas", "/agenda/colegas"] },
  { href: "/agenda/rotina", label: "Rotina", icon: "🗓️" },
  { href: "/agenda/metas", label: "Metas", icon: "🎯" },
  { href: "/agenda/financas", label: "Finanças", icon: "💰" },
  { href: "/", label: "Minha Saúde", icon: "💪", soDesktop: true },
  { href: "/agenda/favoritos", label: "Favoritos", icon: "⭐" },
  { href: "/configuracoes?de=agenda", label: "Ajustes", icon: "⚙️", ativoEm: ["/configuracoes"] },
];

export function itensDaArea(pathname: string, de: string | null): NavItem[] {
  return areaAtual(pathname, de) === "agenda" ? ITENS_AGENDA : ITENS_SAUDE;
}

export function itemAtivo(item: NavItem, pathname: string): boolean {
  const base = item.href.split("?")[0];
  if (base === "/" || base === "/agenda") {
    if (pathname === base) return true;
  } else if (pathname.startsWith(base)) {
    return true;
  }
  return (item.ativoEm ?? []).some((p) => pathname.startsWith(p));
}

/** Barra inferior (celular e tablet). No desktop quem navega é a SideNav. */
export function BottomNav() {
  const pathname = usePathname();
  const itens = itensDaArea(pathname, useSearchParams().get("de")).filter((i) => !i.soDesktop);
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md">
        {itens.map((item) => {
          const active = itemAtivo(item, pathname);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[10px] font-medium leading-tight min-[400px]:text-[11px] sm:text-xs ${
                  active ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500 dark:text-slate-400"
                }`}
              >
                <span className="text-xl leading-none" aria-hidden>
                  {item.icon}
                </span>
                {item.curto ?? item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
