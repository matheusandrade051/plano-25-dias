import Link from "next/link";
import { fmtDiaMes, proximos, quando, type Aniversario } from "@/lib/agenda/aniversarios";

/** Faixa de lembrete com os aniversários dos próximos dias (some quando não há nenhum). */
export function AniversariosAviso({ lista, hoje, dias = 7 }: { lista: Aniversario[]; hoje: string; dias?: number }) {
  const prox = proximos(lista, hoje, dias);
  if (prox.length === 0) return null;
  const hojeTem = prox.some((a) => a.dias === 0);
  return (
    <div
      className={`mb-3 rounded-xl border px-3 py-2 text-sm ${
        hojeTem ? "border-pink-300 bg-pink-50 dark:border-pink-900 dark:bg-pink-950/50" : "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40"
      }`}
    >
      <p className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
        <span>🎂 Aniversários</span>
        <Link href="/configuracoes?de=agenda#aniversarios" className="font-medium normal-case tracking-normal text-slate-500 hover:underline">
          gerenciar
        </Link>
      </p>
      <ul className="space-y-0.5">
        {prox.map((a) => (
          <li key={a.id}>
            <strong>{a.dias === 0 ? "🎉 Hoje" : quando(a.dias)}</strong> · {a.nome}
            {a.idade !== null && <span className="text-slate-500 dark:text-slate-400"> (faz {a.idade})</span>}
            <span className="text-slate-500 dark:text-slate-400"> · {fmtDiaMes(a.dia, a.mes)}</span>
            {a.obs && <span className="text-slate-500 dark:text-slate-400"> · 🎁 {a.obs}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
