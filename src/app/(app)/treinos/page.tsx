import Link from "next/link";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarCargas, carregarTreinos, ultimosPorExercicio } from "@/lib/saude/data";
import { exercicio } from "@/lib/saude/exercicios";
import { fmtKg, sugerirProxima, type Treino } from "@/lib/saude/treinos";
import { Card, PageHeader, btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { ConfirmForm } from "@/components/agenda/ConfirmForm";
import { Badge, Vazio, iconBtnCls, iconBtnDangerCls } from "@/components/agenda/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { Animacao } from "@/components/saude/Animacao";
import { EditarItemForm, EditarTreinoForm, NovoTreinoForm, RegistrarCargaForm } from "@/components/saude/TreinoForms";
import { TreinosAbas } from "@/components/saude/TreinosAbas";
import { excluirItem, excluirTreino, moverItem } from "./actions";

export default async function TreinosPage({ searchParams }: { searchParams: Promise<{ treino?: string }> }) {
  const { supabase, user } = await getSession();
  const [{ treino: sel }, treinos, cargas] = await Promise.all([searchParams, carregarTreinos(supabase, user.id), carregarCargas(supabase, user.id)]);
  const ultimos = ultimosPorExercicio(cargas);
  const atual = treinos.find((t) => t.id === sel) ?? treinos[0];
  const hoje = todayISO();

  return (
    <div>
      <PageHeader
        title="Treinos"
        subtitle="Seus treinos de academia, com animação de cada exercício e evolução de carga."
        actions={
          <Link href="/treinos/catalogo" className={btnSecondaryCls}>
            📚 Catálogo de exercícios
          </Link>
        }
      />
      <TreinosAbas ativa="meus" />

      {treinos.length === 0 ? (
        <div className="space-y-3">
          <Vazio icone="🏋️">
            Você ainda não tem treinos. Comece por um <strong>treino recomendado</strong> para o seu perfil e depois personalize.
          </Vazio>
          <div className="grid gap-2 sm:grid-cols-2">
            <Link href="/treinos/modelos" className={btnPrimaryCls}>
              ⭐ Ver treinos recomendados
            </Link>
            <Link href="/treinos/catalogo" className={btnSecondaryCls}>
              📚 Montar do zero pelo catálogo
            </Link>
          </div>
          <Card title="Ou crie um treino vazio">
            <NovoTreinoForm />
          </Card>
        </div>
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-4 lg:space-y-0">
          {/* Lista de treinos */}
          <nav aria-label="Seus treinos" className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {treinos.map((t) => {
              const on = t.id === atual?.id;
              return (
                <Link
                  key={t.id}
                  href={`/treinos?treino=${t.id}`}
                  aria-current={on ? "page" : undefined}
                  className={`shrink-0 rounded-lg border px-3 py-2 text-sm transition lg:shrink ${
                    on
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : "border-slate-200 bg-white hover:border-emerald-400 dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <span className="block font-semibold">{t.nome}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {t.itens.length} exercício{t.itens.length === 1 ? "" : "s"}
                    {t.foco ? ` · ${t.foco}` : ""}
                  </span>
                </Link>
              );
            })}
            <a href="#novo-treino" className="shrink-0 rounded-lg border border-dashed border-emerald-500 px-3 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              ＋ Novo treino
            </a>
          </nav>

          <div className="space-y-3">{atual && <TreinoDetalhe treino={atual} ultimos={ultimos} hoje={hoje} />}</div>
        </div>
      )}

      {treinos.length > 0 && (
        <div id="novo-treino" className="mt-4 scroll-mt-6 grid gap-3 lg:grid-cols-2">
          <Card title="Novo treino">
            <NovoTreinoForm />
          </Card>
          <Card title="Mais opções">
            <div className="grid gap-2">
              <Link href="/treinos/modelos" className={btnSecondaryCls}>
                ⭐ Adicionar um treino recomendado
              </Link>
              <Link href="/treinos/evolucao" className={btnSecondaryCls}>
                📈 Ver evolução de cargas
              </Link>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

function TreinoDetalhe({ treino, ultimos, hoje }: { treino: Treino; ultimos: Map<string, { carga_kg: number; reps: number; data: string }>; hoje: string }) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{treino.nome}</h2>
          {treino.foco && <p className="text-xs text-slate-500 dark:text-slate-400">{treino.foco}</p>}
        </div>
        <Link href="/treinos/catalogo" className={`${btnSecondaryCls} !min-h-8 px-3`}>
          ＋ Exercício
        </Link>
      </div>

      {treino.itens.length === 0 ? (
        <Vazio icone="📚">
          Treino vazio. <Link href="/treinos/catalogo" className="font-semibold text-emerald-600 underline">Escolha exercícios no catálogo</Link>.
        </Vazio>
      ) : (
        <ol className="space-y-2">
          {treino.itens.map((it, idx) => {
            const ex = exercicio(it.exercicio);
            const ult = ultimos.get(it.exercicio) ?? null;
            const sug = sugerirProxima(it.exercicio, it.reps, ult);
            const nome = ex?.nome ?? it.exercicio;
            return (
              <li key={it.id} className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-3">
                  {ex ? (
                    <Link href={`/treinos/exercicio/${ex.slug}`} title="Ver execução, vídeos e evolução">
                      <Animacao ex={ex} tamanho="xs" />
                    </Link>
                  ) : (
                    <span className="h-14 w-20 shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      <span className="mr-1 text-slate-400">{idx + 1}.</span>
                      {ex ? <Link href={`/treinos/exercicio/${ex.slug}`} className="hover:text-emerald-600">{nome}</Link> : nome}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <strong>{it.series}×{it.reps}</strong>
                      {it.descanso_seg > 0 && <> · descanso {it.descanso_seg}s</>}
                      {it.carga_kg !== null && <> · <strong>{fmtKg(it.carga_kg)}</strong></>}
                    </p>
                    {sug && (
                      <p className="mt-0.5 text-xs">
                        <Badge tom={sug.tipo === "subir" ? "ok" : sug.tipo === "baixar" ? "warn" : "info"}>
                          {sug.tipo === "subir" ? "⬆ Subir" : sug.tipo === "baixar" ? "⬇ Baixar" : "＝ Manter"}
                        </Badge>{" "}
                        <span className="text-slate-500 dark:text-slate-400">{sug.texto}</span>
                      </p>
                    )}
                    {it.obs && <p className="text-xs italic text-slate-500">{it.obs}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col">
                    <form action={moverItem}>
                      <input type="hidden" name="id" value={it.id} />
                      <input type="hidden" name="direcao" value="cima" />
                      <button disabled={idx === 0} className={iconBtnCls} aria-label="Subir">▲</button>
                    </form>
                    <form action={moverItem}>
                      <input type="hidden" name="id" value={it.id} />
                      <input type="hidden" name="direcao" value="baixo" />
                      <button disabled={idx === treino.itens.length - 1} className={iconBtnCls} aria-label="Descer">▼</button>
                    </form>
                  </div>
                </div>

                <details className="group mt-1">
                  <summary className="cursor-pointer list-none text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400">
                    <span className="group-open:hidden">▸ Registrar carga / ajustar</span>
                    <span className="hidden group-open:inline">▾ Fechar</span>
                  </summary>
                  <div className="mt-2 space-y-3 border-t border-slate-100 pt-2 dark:border-slate-800">
                    {!ex?.tempo && (
                      <div>
                        <p className="mb-1 text-xs font-semibold text-slate-500">
                          Registrar carga de hoje{ult && <span className="font-normal"> · último: {fmtKg(ult.carga_kg)} × {ult.reps}</span>}
                        </p>
                        <RegistrarCargaForm exercicio={it.exercicio} itemId={it.id} hoje={hoje} cargaSugerida={sug?.carga ?? it.carga_kg} series={it.series} />
                      </div>
                    )}
                    <div>
                      <p className="mb-1 text-xs font-semibold text-slate-500">Ajustar no treino</p>
                      <EditarItemForm item={it} />
                    </div>
                    <ConfirmForm action={excluirItem} mensagem={`Remover "${nome}" deste treino?`}>
                      <input type="hidden" name="id" value={it.id} />
                      <button className={`${iconBtnDangerCls} !w-auto px-2`}>🗑 Remover do treino</button>
                    </ConfirmForm>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      )}

      <details className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <summary className="cursor-pointer text-sm font-medium">✎ Editar ou excluir este treino</summary>
        <div className="mt-3 space-y-3">
          <EditarTreinoForm id={treino.id} nome={treino.nome} foco={treino.foco} />
          <ConfirmForm action={excluirTreino} mensagem={`Excluir o treino "${treino.nome}" e seus exercícios? O histórico de cargas continua.`}>
            <input type="hidden" name="id" value={treino.id} />
            <SubmitButton className={`${iconBtnDangerCls} !w-auto px-2`} pendingText="Excluindo...">
              🗑 Excluir treino
            </SubmitButton>
          </ConfirmForm>
        </div>
      </details>
    </>
  );
}
