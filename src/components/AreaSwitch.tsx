"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { areaAtual } from "@/lib/area";

const AREAS = [
  { area: "plano", href: "/", label: "Plano 25 dias", icon: "🥗" },
  { area: "agenda", href: "/agenda", label: "Agenda", icon: "📋" },
] as const;

/** Alternador no topo entre as duas áreas do app. */
export function AreaSwitch() {
  const pathname = usePathname();
  const atual = areaAtual(pathname, useSearchParams().get("de"));
  return (
    <nav aria-label="Áreas do app" className="mb-4 grid grid-cols-2 lg:hidden gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800/70">
      {AREAS.map((a) => {
        const ativo = a.area === atual;
        return (
          <Link
            key={a.area}
            href={a.href}
            aria-current={ativo ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition ${
              ativo ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-400" : "text-slate-600 dark:text-slate-300"
            }`}
          >
            <span aria-hidden>{a.icon}</span>
            {a.label}
          </Link>
        );
      })}
    </nav>
  );
}
