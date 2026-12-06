import Link from "next/link";
import { getSession } from "@/lib/auth";
import { carregarAniversarios, carregarListasFin } from "@/lib/agenda/data";
import { todayISO } from "@/lib/dates";
import { PresentesFin } from "@/components/agenda/PresentesFin";
import { ListaTodo, PainelListas } from "@/components/agenda/FinListas";

export default async function FinancasPage({ searchParams }: { searchParams: Promise<{ lista?: string }> }) {
  const { lista: escolhida } = await searchParams;
  const { supabase, user } = await getSession();
  const [listas, aniversarios] = await Promise.all([carregarListasFin(supabase, user.id), carregarAniversarios(supabase, user.id).catch(() => [])]);

  // Desktop: abre a escolhida ou a primeira. Celular: sem ?lista mostra só o painel de listas.
  const atual = listas.find((l) => l.id === escolhida) ?? null;
  const exibida = atual ?? listas[0] ?? null;

  return (
    <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6">
      <div className={`${atual ? "hidden lg:block" : ""} lg:sticky lg:top-6`}>
        <h1 className="mb-3 text-xl font-bold lg:hidden">Finanças</h1>
        <PainelListas listas={listas} atual={exibida?.id ?? null} />
      </div>

      {exibida ? (
        <div className={atual ? "" : "hidden lg:block"}>
          {atual && (
            <Link href="/agenda/financas" className="mb-2 inline-flex min-h-8 items-center text-sm font-medium text-indigo-600 lg:hidden dark:text-indigo-400">
              ← Listas
            </Link>
          )}
          {/* key: ao trocar de lista, zera o estado da tela anterior. */}
          <PresentesFin aniversarios={aniversarios} lista={exibida} hoje={todayISO()} />
          <ListaTodo key={exibida.id} lista={exibida} />
        </div>
      ) : (
        <div className="hidden rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 lg:block dark:border-slate-700 dark:text-slate-400">
          <p className="mb-1 text-2xl" aria-hidden>
            📋
          </p>
          Crie uma lista à esquerda, por exemplo <b>Quinzena Dezembro 1835</b>: o número no fim é a receita.
          <br />
          Depois adicione as despesas dentro dela, como no To Do.
        </div>
      )}
    </div>
  );
}
