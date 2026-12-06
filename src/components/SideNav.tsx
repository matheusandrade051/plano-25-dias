"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { areaAtual } from "@/lib/area";
import type { Favorito } from "@/lib/agenda/types";
import { FavIcone } from "./agenda/Favoritos";
import { itemAtivo, itensDaArea } from "./BottomNav";

const AREAS = [
  { area: "agenda", href: "/agenda", label: "Agenda", icon: "📋" },
  { area: "saude", href: "/", label: "Minha Saúde", icon: "💪" },
] as const;

/** Menu lateral fixo do desktop (lg+): troca de área e páginas da área atual. */
export function SideNav({ favoritos }: { favoritos: Favorito[] }) {
  const pathname = usePathname();
  const de = useSearchParams().get("de");
  const area = areaAtual(pathname, de);
  const itens = itensDaArea(pathname, de);

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-6 lg:flex dark:border-slate-800 dark:bg-slate-900">
      <Link href="/agenda" className="mb-6 flex items-center gap-3 px-2">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-lg text-white" aria-hidden>
          ✓
        </span>
        <span className="leading-tight">
          <span className="block font-bold">Agenda Tiox</span>
          <span className="block text-xs text-slate-500 dark:text-slate-400">Agenda e Minha Saúde</span>
        </span>
      </Link>

      <nav aria-label="Áreas do app" className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {AREAS.map((a) => {
          const ativo = a.area === area;
          return (
            <Link
              key={a.area}
              href={a.href}
              aria-current={ativo ? "page" : undefined}
              className={`flex min-h-9 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition ${
                ativo
                  ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-950 dark:text-emerald-400"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              <span aria-hidden>{a.icon}</span>
              {a.label}
            </Link>
          );
        })}
      </nav>

      <nav aria-label="Navegação principal">
        <ul className="space-y-1">
          {itens.map((item) => {
            const ativo = itemAtivo(item, pathname);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={ativo ? "page" : undefined}
                  className={`flex min-h-9 items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                    ativo
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  }`}
                >
                  <span className="w-6 text-center text-lg leading-none" aria-hidden>
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

        <nav aria-label="Favoritos" className="mt-6 min-h-0 flex-1 overflow-y-auto border-t border-slate-200 pt-4 dark:border-slate-800">
          <Link href="/agenda/favoritos" className="mb-2 block px-3 text-xs font-semibold uppercase tracking-wide text-slate-500 hover:text-emerald-600 dark:text-slate-400">
            ⭐ Favoritos
          </Link>
          <ul className="space-y-0.5">
            {favoritos.map((f) => (
              <li key={f.id}>
                <a
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <FavIcone fav={f} tamanho="h-6 w-6 rounded-md text-[11px]" />
                  <span className="truncate">{f.nome}</span>
                  <span className="ml-auto text-xs text-slate-400" aria-hidden>
                    ↗
                  </span>
                </a>
              </li>
            ))}
            <li>
              <Link
                href="/agenda/favoritos#novo"
                className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-emerald-700 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md border border-dashed border-emerald-500 text-base leading-none" aria-hidden>
                  ＋
                </span>
                Adicionar favorito
              </Link>
            </li>
          </ul>
        </nav>
    </aside>
  );
}
