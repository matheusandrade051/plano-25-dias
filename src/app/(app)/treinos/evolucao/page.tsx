import Link from "next/link";
import { getSession } from "@/lib/auth";
import { carregarCargas } from "@/lib/saude/data";
import { exercicio } from "@/lib/saude/exercicios";
import { fmtKg, resumoEvolucao, type RegistroCarga } from "@/lib/saude/treinos";
import { PageHeader } from "@/components/ui";
import { Vazio } from "@/components/agenda/ui";
import { Animacao } from "@/components/saude/Animacao";
import { TreinosAbas } from "@/components/saude/TreinosAbas";

const dataBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

export default async function EvolucaoPage() {
  const { supabase, user } = await getSession();
  const registros = await carregarCargas(supabase, user.id);
  const porEx = new Map<string, RegistroCarga[]>();
  for (const r of registros) porEx.set(r.exercicio, [...(porEx.get(r.exercicio) ?? []), r]);
  const linhas = [...porEx.entries()]
    .map(([slug, regs]) => ({ ex: exercicio(slug), slug, resumo: resumoEvolucao(regs)! }))
    .filter((l) => l.ex && l.resumo)
    .sort((a, b) => b.resumo.ultima.data.localeCompare(a.resumo.ultima.data));
  const diasTreinados = new Set(registros.map((r) => r.data)).size;

  return (
    <div>
      <PageHeader title="Evolução de carga" subtitle="Quanto você progrediu em cada exercício. Toque para ver o gráfico." />
      <TreinosAbas ativa="evolucao" />

      {linhas.length === 0 ? (
        <Vazio icone="📈">
          Ainda sem registros. Em <Link href="/treinos" className="font-semibold text-emerald-600 underline">Meus treinos</Link>, abra um exercício e use
          “Registrar carga” depois de cada treino.
        </Vazio>
      ) : (
        <>
          <p className="mb-2 text-sm text-slate-600 dark:text-slate-300">
            <strong>{diasTreinados}</strong> dia(s) com registro · <strong>{linhas.length}</strong> exercício(s) acompanhados
          </p>
          <ul className="grid gap-2 lg:grid-cols-2">
            {linhas.map(({ ex, slug, resumo }) => (
              <li key={slug}>
                <Link
                  href={`/treinos/exercicio/${slug}`}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 transition hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
                >
                  <Animacao ex={ex!} tamanho="xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{ex!.nome}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {fmtKg(resumo.primeira.carga)} ({dataBR(resumo.primeira.data)}) → <strong>{fmtKg(resumo.ultima.carga)}</strong> ({dataBR(resumo.ultima.data)}) ·{" "}
                      {resumo.sessoes} dia(s)
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                      resumo.ganhoPct > 0
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : resumo.ganhoPct < 0
                          ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {resumo.ganhoPct > 0 ? "+" : ""}
                    {resumo.ganhoPct}%
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
