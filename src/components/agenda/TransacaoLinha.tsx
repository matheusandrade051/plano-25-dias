import Link from "next/link";
import { alternarPago } from "@/app/(app)/agenda/financas/actions";
import { fmtBRL } from "@/lib/agenda/financas";
import type { TransacaoMes } from "@/lib/agenda/types";

function dataBR(iso: string): string {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

/** Uma linha do mês: descrição, categoria, data, valor, "paga" (despesas) e link para editar. */
export function TransacaoLinha({ t, mes }: { t: TransacaoMes; mes: string }) {
  const receita = t.tipo === "receita";
  const apagada = t.virtual && !t.pagoNoMes; // projeção ainda não paga: aparece mais clara
  return (
    <div className={`flex items-center gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60 ${apagada ? "opacity-60" : ""}`}>
      {!receita && (
        <form action={alternarPago}>
          <input type="hidden" name="id" value={t.id} />
          <input type="hidden" name="mes" value={mes} />
          <input type="hidden" name="pago" value={String(!t.pagoNoMes)} />
          <button
            type="submit"
            aria-pressed={t.pagoNoMes}
            aria-label={t.pagoNoMes ? "Marcar como não paga" : "Marcar como paga"}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 text-lg active:scale-95 ${
              t.pagoNoMes ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
            }`}
          >
            {t.pagoNoMes ? "✓" : ""}
          </button>
        </form>
      )}
      <Link href={`/agenda/financas/${t.id}?mes=${mes}`} className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {t.descricao}
          {t.recorrente && <span title="Recorrente"> 🔄</span>}
          {t.contracheque && <span title="Vem no contracheque"> 📋</span>}
        </p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          {t.categoria}
          {t.subcategoria ? ` · ${t.subcategoria}` : ""}
          {t.receita_associada ? ` · 🔗 ${t.receita_associada}` : ""} · {dataBR(t.data)}
          {t.recorrente && t.data_fim ? ` · até ${t.data_fim.slice(5, 7)}/${t.data_fim.slice(0, 4)}` : ""}
        </p>
      </Link>
      <p className={`shrink-0 text-right font-bold ${receita ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
        {receita ? "+" : "−"} {fmtBRL(t.valor)}
      </p>
    </div>
  );
}
