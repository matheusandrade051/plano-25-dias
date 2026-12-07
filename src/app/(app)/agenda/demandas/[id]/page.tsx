import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { fullDateBR, todayISO } from "@/lib/dates";
import { carregarColegas, carregarDemanda, carregarDemandas, carregarSetores } from "@/lib/agenda/data";
import { dataSP } from "@/lib/agenda/datas";
import { ordenarSubs, ritmoAtual } from "@/lib/agenda/demandas";
import { agoraSP, cronograma, formataFatia } from "@/lib/agenda/horas-uteis";
import { situacaoPrazo } from "@/lib/agenda/prazos";
import { STATUS_ICONES, STATUS_LABELS } from "@/lib/agenda/types";
import { idSchema } from "@/lib/agenda/validation";
import Link from "next/link";
import { PageHeader, ProgressBar, btnDangerCls, btnSecondarySmCls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AddSubForm } from "@/components/agenda/AddSubForm";
import { ConfirmForm } from "@/components/agenda/ConfirmForm";
import { DemandaForm } from "@/components/agenda/DemandaForm";
import { SubdemandaItem } from "@/components/agenda/SubdemandaItem";
import { Badge, VoltarLink, type Tom } from "@/components/agenda/ui";
import { excluirDemanda, limparSubs } from "../actions";

const linkBtnCls =
  "inline-flex h-7 items-center rounded-md px-2 text-xs text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white";

export default async function DemandaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();

  const { supabase, user } = await getSession();
  const demanda = await carregarDemanda(supabase, user.id, id);
  if (!demanda) notFound();
  const [colegas, setores, todas] = await Promise.all([
    carregarColegas(supabase, user.id),
    carregarSetores(supabase, user.id),
    carregarDemandas(supabase, user.id),
  ]);

  const hoje = todayISO();
  const sit = situacaoPrazo({ status: demanda.status, prazo: demanda.prazo, entrega_real: demanda.entrega_real, atualizada_em: dataSP(demanda.updated_at) }, hoje);
  const subs = ordenarSubs(demanda.subs);
  const pendentes = subs.filter((s) => !s.feita);
  const feitas = subs.length - pendentes.length;
  const outras = todas.filter((d) => d.id !== demanda.id).map((d) => ({ id: d.id, titulo: d.titulo }));

  // Estimativa em horas úteis (seg-sex, 07:30-17:30): divide o tempo até o prazo entre as pendentes, na ordem de prioridade.
  const janelas = new Map<string, string>();
  let avisoEstimativa: string | null = null;
  let resumoEstimativa: string | null = null;
  if (pendentes.length > 0 && demanda.status !== "concluida") {
    if (!demanda.prazo) {
      avisoEstimativa = "Defina um prazo na demanda para ver a estimativa por subdemanda.";
    } else {
      const cron = demanda.prazo >= hoje ? cronograma(pendentes.length, demanda.prazo, agoraSP()) : null;
      if (!cron) {
        avisoEstimativa = `Prazo vencido ou sem horas úteis restantes · ${pendentes.length} subdemanda(s) pendente(s).`;
      } else {
        pendentes.forEach((s, i) => janelas.set(s.id, formataFatia(cron.fatias[i])));
        resumoEstimativa = `${cron.totalHoras.toFixed(1).replace(".", ",")} h úteis até o prazo · ≈ ${cron.fatias[0].horas.toFixed(1).replace(".", ",")} h por subdemanda (seg–sex, 07:30–17:30; a ordem abaixo é a prioridade).`;
      }
    }
  }
  const ritmo =
    demanda.status !== "concluida"
      ? ritmoAtual({
          criadaEm: dataSP(demanda.created_at),
          hoje,
          feitas: subs.filter((s) => s.feita && s.feita_em).length,
          pendentes: pendentes.length,
          prazo: demanda.prazo,
        })
      : null;

  return (
    <div className="space-y-3">
      <VoltarLink href="/agenda">Demandas</VoltarLink>
      <div className="flex items-start justify-between gap-3">
        <PageHeader title={demanda.titulo} />
        <div className="flex shrink-0 gap-2">
          <Link href={`/agenda/demandas/${demanda.id}/reuniao`} className={btnSecondarySmCls} title="Agendar uma reunião no Teams com a pauta desta demanda e das subdemandas">
            📅 Agendar no Teams
          </Link>
          <Link href={`/agenda/demandas/exportar?ids=${demanda.id}`} className={btnSecondarySmCls} title="Gerar Markdown desta demanda para mandar ao Claude">
            📝 Gerar MD
          </Link>
        </div>
      </div>
      <div className="-mt-2 flex flex-wrap items-center gap-1">
        <Badge>
          {STATUS_ICONES[demanda.status]} {STATUS_LABELS[demanda.status]}
        </Badge>
        <Badge tom={sit.tom as Tom}>{sit.texto}</Badge>
        {demanda.prazo && <Badge>prazo {fullDateBR(demanda.prazo)}</Badge>}
        <Badge>criada em {fullDateBR(dataSP(demanda.created_at))}</Badge>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Subdemandas {subs.length > 0 && <span className="font-normal normal-case tracking-normal">· {feitas}/{subs.length} feitas</span>}
          </h2>
          {subs.length > 0 && (
            <div className="flex items-center gap-1">
              {feitas > 0 && (
                <ConfirmForm action={limparSubs} mensagem={`Remover as ${feitas} subdemanda(s) concluída(s)?`} className="flex">
                  <input type="hidden" name="demanda_id" value={demanda.id} />
                  <input type="hidden" name="modo" value="concluidas" />
                  <SubmitButton className={linkBtnCls} pendingText="Limpando...">
                    🧹 Limpar concluídas
                  </SubmitButton>
                </ConfirmForm>
              )}
              <ConfirmForm action={limparSubs} mensagem={`Excluir TODAS as ${subs.length} subdemandas desta demanda? Não dá para desfazer.`} className="flex">
                <input type="hidden" name="demanda_id" value={demanda.id} />
                <input type="hidden" name="modo" value="todas" />
                <SubmitButton className={`${linkBtnCls} hover:!bg-red-100 hover:!text-red-700 dark:hover:!bg-red-950 dark:hover:!text-red-400`} pendingText="Excluindo...">
                  ✕ Excluir todas
                </SubmitButton>
              </ConfirmForm>
            </div>
          )}
        </div>

        <AddSubForm demandaId={demanda.id} colegas={colegas} />

        {subs.length > 0 && (
          <div className="mt-3">
            <ProgressBar value={feitas} max={subs.length} />
          </div>
        )}
        {(resumoEstimativa || avisoEstimativa || ritmo) && (
          <div className="mt-2 space-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {resumoEstimativa && <p>⏳ {resumoEstimativa}</p>}
            {avisoEstimativa && <p className="text-amber-600 dark:text-amber-400">⚠️ {avisoEstimativa}</p>}
            {ritmo && (
              <p>
                📈 No ritmo atual ({ritmo.diasPorSub.toFixed(1).replace(".", ",")} dia(s) por subdemanda) a entrega fica para {fullDateBR(ritmo.previsao)}
                {ritmo.folga !== null && (ritmo.folga >= 0 ? ` — dentro do prazo (${ritmo.folga} dia(s) de folga).` : ` — ${-ritmo.folga} dia(s) depois do prazo.`)}
              </p>
            )}
          </div>
        )}

        {subs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Ainda não há subdemandas. Digite acima e aperte Enter.</p>
        ) : (
          <ul className="-mx-1 mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {subs.map((s) => {
              const idxPend = pendentes.findIndex((p) => p.id === s.id);
              return (
                <SubdemandaItem
                  key={s.id}
                  sub={s}
                  posicao={s.feita ? null : idxPend + 1}
                  colegas={colegas}
                  outrasDemandas={outras}
                  cronograma={janelas.get(s.id)}
                  primeira={idxPend === 0}
                  ultima={idxPend === pendentes.length - 1}
                />
              );
            })}
          </ul>
        )}
      </section>

      <details className="group rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          ✎ Editar dados da demanda
          <span className="transition group-open:rotate-180" aria-hidden>
            ▾
          </span>
        </summary>
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          <DemandaForm demanda={demanda} colegas={colegas} setores={setores} hoje={hoje} />
          <ConfirmForm action={excluirDemanda} mensagem="Excluir esta demanda e todas as suas subdemandas? Não dá para desfazer." className="mt-3 flex justify-end">
            <input type="hidden" name="id" value={demanda.id} />
            <SubmitButton className={btnDangerCls} pendingText="Excluindo...">
              Excluir demanda
            </SubmitButton>
          </ConfirmForm>
        </div>
      </details>
    </div>
  );
}
