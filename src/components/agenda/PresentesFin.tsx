import Link from "next/link";
import { agendarPresente } from "@/app/(app)/configuracoes/aniversarios-actions";
import { fmtDiaMes, nomePresente, proximos, quando, type Aniversario } from "@/lib/agenda/aniversarios";
import { fmtBRL, type ListaFin } from "@/lib/agenda/fin-listas";
import { SubmitButton } from "@/components/SubmitButton";

/** Nas Finanças: aniversários próximos com botão para pôr o presente na lista aberta. */
export function PresentesFin({ aniversarios, lista, hoje, dias = 45 }: { aniversarios: Aniversario[]; lista: ListaFin; hoje: string; dias?: number }) {
  const prox = proximos(aniversarios, hoje, dias);
  if (prox.length === 0) return null;
  const naLista = new Set(lista.itens.map((i) => i.nome));
  return (
    <details open className="mb-3 rounded-xl border border-pink-200 bg-pink-50/60 px-3 py-2 dark:border-pink-900 dark:bg-pink-950/30">
      <summary className="cursor-pointer text-sm font-semibold">
        🎁 Presentes dos próximos {dias} dias ({prox.length})
      </summary>
      <ul className="mt-2 space-y-1">
        {prox.map((a) => {
          const agendado = naLista.has(nomePresente(a));
          return (
            <li key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="min-w-0 flex-1">
                <strong>{a.nome}</strong>
                <span className="text-slate-500 dark:text-slate-400">
                  {" "}
                  · {fmtDiaMes(a.dia, a.mes)} ({quando(a.dias)}){a.presente ? ` · ${fmtBRL(a.presente)}` : ""}
                  {a.obs ? ` · ${a.obs}` : ""}
                </span>
              </span>
              {agendado ? (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">✓ nesta lista</span>
              ) : (
                <form action={agendarPresente}>
                  <input type="hidden" name="aniversario_id" value={a.id} />
                  <input type="hidden" name="lista_id" value={lista.id} />
                  <SubmitButton
                    pendingText="..."
                    className="inline-flex min-h-8 items-center rounded-md bg-pink-600 px-2.5 text-xs font-semibold text-white hover:bg-pink-700"
                    title={`Adicionar o presente como despesa em "${lista.nome}"`}
                  >
                    ＋ Pôr nesta lista
                  </SubmitButton>
                </form>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
        O valor vem do cadastro em <Link href="/configuracoes?de=agenda#aniversarios" className="underline">Ajustes → Aniversariantes</Link>.
      </p>
    </details>
  );
}
