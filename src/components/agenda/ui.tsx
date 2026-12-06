import Link from "next/link";
import type { ReactNode } from "react";

export type Tom = "ok" | "warn" | "bad" | "mut" | "info";

const TONS: Record<Tom, string> = {
  ok: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  warn: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300",
  bad: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  mut: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  info: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
};

export function Badge({ tom = "mut", children }: { tom?: Tom; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TONS[tom]}`}>{children}</span>;
}

/** Iniciais de um nome (até 2 letras). */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const a = partes[0][0] ?? "";
  const b = partes.length > 1 ? (partes[partes.length - 1][0] ?? "") : "";
  return (a + b).toUpperCase();
}

const CORES_AVATAR = ["bg-indigo-500", "bg-sky-500", "bg-violet-500", "bg-emerald-500", "bg-amber-500", "bg-pink-500", "bg-teal-500"];

/** Avatar com iniciais (as fotos dos colegas não são migradas). */
export function Avatar({ nome, tamanho = "h-7 w-7 text-[11px]" }: { nome: string; tamanho?: string }) {
  let h = 0;
  for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      title={nome}
      aria-label={nome}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${CORES_AVATAR[h % CORES_AVATAR.length]} ${tamanho}`}
    >
      {iniciais(nome)}
    </span>
  );
}

export type AbaLink = { href: string; label: string; ativa: boolean; contagem?: number };

/** Abas como links (a rota guarda o estado: sem JavaScript no cliente). */
export function AbasLink({ abas, rotulo }: { abas: AbaLink[]; rotulo: string }) {
  return (
    <nav aria-label={rotulo} className="flex gap-0.5 overflow-x-auto rounded-lg bg-slate-200/70 p-0.5 dark:bg-slate-800/70">
      {abas.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-current={a.ativa ? "page" : undefined}
          className={`flex min-h-8 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md px-3 text-sm font-medium transition ${
            a.ativa ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-400" : "text-slate-600 dark:text-slate-300"
          }`}
        >
          {a.label}
          {a.contagem !== undefined && (
            <span className="rounded-full bg-slate-300/70 px-1.5 text-xs dark:bg-slate-700">{a.contagem}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}

export function VoltarLink({ href, children = "Voltar" }: { href: string; children?: ReactNode }) {
  return (
    <Link href={href} className="mb-1 inline-flex min-h-8 items-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
      ← {children}
    </Link>
  );
}

/** Estado vazio com chamada para ação. */
export function Vazio({ icone, children }: { icone: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
      <p className="mb-1 text-2xl" aria-hidden>
        {icone}
      </p>
      {children}
    </div>
  );
}

export const selectCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 lg:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

/** Botão de ícone discreto (sem borda; aparece no hover). */
export const iconBtnCls =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-xs text-slate-500 transition hover:bg-slate-200 hover:text-slate-900 active:scale-95 disabled:pointer-events-none disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white";

/** Variante para excluir. */
export const iconBtnDangerCls =
  "inline-flex h-8 w-8 items-center justify-center rounded-md text-xs text-slate-500 transition hover:bg-red-100 hover:text-red-700 active:scale-95 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-red-950 dark:hover:text-red-400";

export const chipCls =
  "inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-3 text-sm has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50 has-[:checked]:text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:has-[:checked]:bg-emerald-950 dark:has-[:checked]:text-emerald-200";
