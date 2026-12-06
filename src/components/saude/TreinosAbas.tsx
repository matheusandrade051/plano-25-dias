import Link from "next/link";

const ABAS = [
  { id: "meus", href: "/treinos", label: "Meus treinos", icon: "🏋️" },
  { id: "modelos", href: "/treinos/modelos", label: "Recomendados", icon: "⭐" },
  { id: "catalogo", href: "/treinos/catalogo", label: "Catálogo", icon: "📚" },
  { id: "evolucao", href: "/treinos/evolucao", label: "Evolução", icon: "📈" },
] as const;

export type AbaTreino = (typeof ABAS)[number]["id"];

/** Abas da seção Treinos (rolam na horizontal no celular). */
export function TreinosAbas({ ativa }: { ativa: AbaTreino }) {
  return (
    <nav aria-label="Seções de treino" className="-mx-1 mb-3 flex gap-1 overflow-x-auto px-1 pb-1">
      {ABAS.map((a) => {
        const on = a.id === ativa;
        return (
          <Link
            key={a.id}
            href={a.href}
            aria-current={on ? "page" : undefined}
            className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition ${
              on
                ? "bg-emerald-600 text-white"
                : "bg-slate-200/70 text-slate-700 hover:bg-slate-300/70 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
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
