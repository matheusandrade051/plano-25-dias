import Link from "next/link";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarRevisoes } from "@/lib/saude/data";
import { ListaRevisoes, PainelRevisoes } from "@/components/saude/Revisoes";

export default async function AgendamentosPage({ searchParams }: { searchParams: Promise<{ lista?: string }> }) {
  const { lista: escolhida } = await searchParams;
  const { supabase, user } = await getSession();
  const listas = await carregarRevisoes(supabase, user.id);
  const hoje = todayISO();

  // Desktop: abre a escolhida ou a primeira. Celular: sem ?lista mostra só o painel de listas.
  const atual = listas.find((l) => l.id === escolhida) ?? null;
  const exibida = atual ?? listas[0] ?? null;

  return (
    <div className="lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6">
      <div className={`${atual ? "hidden lg:block" : ""} lg:sticky lg:top-6`}>
        <h1 className="mb-1 text-xl font-bold lg:hidden">Agendamentos de saúde</h1>
        <p className="mb-3 text-xs text-slate-500 lg:hidden dark:text-slate-400">Consultas, exames e revisões com data.</p>
        <PainelRevisoes listas={listas} atual={exibida?.id ?? null} hoje={hoje} />
      </div>

      {exibida ? (
        <div className={atual ? "" : "hidden lg:block"}>
          {atual && (
            <Link href="/agendamentos" className="mb-2 inline-flex min-h-8 items-center text-sm font-medium text-emerald-600 lg:hidden dark:text-emerald-400">
              ← Listas
            </Link>
          )}
          <ListaRevisoes key={exibida.id} lista={exibida} hoje={hoje} />
        </div>
      ) : (
        <div className="hidden rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 lg:block dark:border-slate-700 dark:text-slate-400">
          <p className="mb-1 text-2xl" aria-hidden>
            🩺
          </p>
          Crie uma lista à esquerda (ex.: <b>Check-up 2027</b>) ou use <b>✨ Criar check-up sugerido</b>.
          <br />
          Depois adicione as consultas e exames, como no To Do: <b>Cardiologista 15/03</b>.
        </div>
      )}
    </div>
  );
}
