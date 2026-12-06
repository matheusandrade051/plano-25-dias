import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarCargas, carregarTreinos } from "@/lib/saude/data";
import { GRUPO_ICONE, exercicio, linksVideo } from "@/lib/saude/exercicios";
import { fmtKg, pontosEvolucao, resumoEvolucao, sugerirProxima, umRM } from "@/lib/saude/treinos";
import { Card, PageHeader } from "@/components/ui";
import { Badge, VoltarLink, iconBtnDangerCls } from "@/components/agenda/ui";
import { ConfirmForm } from "@/components/agenda/ConfirmForm";
import { Animacao } from "@/components/saude/Animacao";
import { EvolucaoChart } from "@/components/saude/EvolucaoChart";
import { AdicionarAoTreino, RegistrarCargaForm } from "@/components/saude/TreinoForms";
import { excluirCarga } from "../../actions";

const dataBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export default async function ExercicioPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ex = exercicio(slug);
  if (!ex) notFound();
  const { supabase, user } = await getSession();
  const [treinos, registros] = await Promise.all([carregarTreinos(supabase, user.id), carregarCargas(supabase, user.id, ex.slug)]);
  const v = linksVideo(ex);
  const resumo = resumoEvolucao(registros);
  const pontos = pontosEvolucao(registros);
  const noTreino = treinos.flatMap((t) => t.itens.filter((i) => i.exercicio === ex.slug).map((i) => ({ ...i, treino: t.nome })));
  const ultimo = registros.at(-1) ?? null;
  const sug = noTreino[0] ? sugerirProxima(ex.slug, noTreino[0].reps, ultimo) : null;

  return (
    <div>
      <VoltarLink href="/treinos/catalogo">Catálogo</VoltarLink>
      <PageHeader title={ex.nome} subtitle={`${GRUPO_ICONE[ex.grupo]} ${ex.grupo} · ${ex.equipamento} · ${ex.musculos}`} />

      <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-4 lg:space-y-0">
        <div className="space-y-3">
          <Card>
            <Animacao ex={ex} tamanho="lg" prioridade />
            <p className="mt-1 text-center text-[11px] text-slate-500">Posição inicial ↔ final, em loop. Passe o mouse para acelerar.</p>
          </Card>
          <Card title="Como executar">
            <ol className="list-decimal space-y-1 pl-5 text-sm">
              {ex.dicas.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ol>
          </Card>
          <Card title="Vídeos de execução">
            <div className="grid gap-2 sm:grid-cols-2">
              <a
                href={v.pt}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-10 items-center justify-center gap-2 rounded-lg bg-red-600 px-3 text-sm font-semibold text-white hover:bg-red-700"
              >
                ▶ Vídeos em português
              </a>
              <a
                href={v.en}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-red-300 px-3 text-sm font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
              >
                ▶ Vídeos em inglês
              </a>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Abre a busca no YouTube por “execução correta”. Prefira vídeos de canais de educadores físicos, com vista lateral e explicação dos erros comuns.
            </p>
          </Card>
        </div>

        <div className="space-y-3">
          {!ex.tempo && (
            <Card title="Evolução de carga">
              {resumo ? (
                <>
                  <div className="mb-2 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950/60">
                      <p className="text-[11px] text-slate-500">Última</p>
                      <p className="text-sm font-bold">{fmtKg(resumo.ultima.carga)} × {resumo.ultima.reps}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950/60">
                      <p className="text-[11px] text-slate-500">Recorde</p>
                      <p className="text-sm font-bold">{fmtKg(resumo.recordeCarga)}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950/60">
                      <p className="text-[11px] text-slate-500">Evolução</p>
                      <p className={`text-sm font-bold ${resumo.ganhoPct > 0 ? "text-emerald-600" : resumo.ganhoPct < 0 ? "text-red-600" : ""}`}>
                        {resumo.ganhoPct > 0 ? "+" : ""}
                        {resumo.ganhoPct}%
                      </p>
                    </div>
                  </div>
                  {pontos.length > 1 ? <EvolucaoChart pontos={pontos} /> : <p className="text-xs text-slate-500">Registre mais um dia para ver o gráfico.</p>}
                </>
              ) : (
                <p className="mb-2 text-sm text-slate-500">Nenhuma carga registrada ainda. Registre abaixo depois de treinar.</p>
              )}
              {sug && (
                <p className="mt-2 text-sm">
                  <Badge tom={sug.tipo === "subir" ? "ok" : sug.tipo === "baixar" ? "warn" : "info"}>Próximo treino</Badge> {sug.texto}
                </p>
              )}
              <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <RegistrarCargaForm exercicio={ex.slug} itemId={noTreino[0]?.id} hoje={todayISO()} cargaSugerida={sug?.carga ?? noTreino[0]?.carga_kg ?? ultimo?.carga_kg} series={noTreino[0]?.series ?? 3} />
              </div>
            </Card>
          )}

          <Card title={noTreino.length ? `Está em ${noTreino.length} treino(s)` : "Adicionar a um treino"}>
            {noTreino.length > 0 && (
              <ul className="mb-2 space-y-1 text-sm">
                {noTreino.map((i) => (
                  <li key={i.id}>
                    <a href={`/treinos?treino=${i.treino_id}`} className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
                      {i.treino}
                    </a>{" "}
                    <span className="text-slate-500">
                      · {i.series}×{i.reps}
                      {i.carga_kg !== null && ` · ${fmtKg(i.carga_kg)}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <AdicionarAoTreino exercicio={ex.slug} treinos={treinos.map((t) => ({ id: t.id, nome: t.nome }))} tempo={ex.tempo} />
          </Card>

          {registros.length > 0 && (
            <Card title={`Histórico (${registros.length})`}>
              <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto text-sm dark:divide-slate-800">
                {[...registros].reverse().map((r) => (
                  <li key={r.id} className="flex items-center gap-2 py-1">
                    <span className="w-24 shrink-0 text-xs text-slate-500">{dataBR(r.data)}</span>
                    <span className="flex-1">
                      <strong>{fmtKg(r.carga_kg)}</strong> × {r.reps} reps{r.series > 1 ? ` · ${r.series} séries` : ""}
                      <span className="ml-1 text-xs text-slate-400">1RM≈{umRM(r.carga_kg, r.reps)}</span>
                    </span>
                    <ConfirmForm action={excluirCarga} mensagem="Excluir este registro de carga?">
                      <input type="hidden" name="id" value={r.id} />
                      <button className={iconBtnDangerCls} aria-label="Excluir registro">✕</button>
                    </ConfirmForm>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
