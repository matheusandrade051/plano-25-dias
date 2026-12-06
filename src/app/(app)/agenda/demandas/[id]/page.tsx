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
import { Card, Notice, PageHeader, ProgressBar, btnDangerCls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { AddSubForm } from "@/components/agenda/AddSubForm";
import { ConfirmForm } from "@/components/agenda/ConfirmForm";
import { DemandaForm } from "@/components/agenda/DemandaForm";
import { SubdemandaItem } from "@/components/agenda/SubdemandaItem";
import { Badge, VoltarLink, type Tom } from "@/components/agenda/ui";
import { excluirDemanda } from "../actions";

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
    <div className="space-y-4">
      <VoltarLink href="/agenda">Demandas</VoltarLink>
      <PageHeader title={demanda.titulo} />
      <div className="-mt-2 flex flex-wrap items-center gap-1.5">
        <Badge>
          {STATUS_ICONES[demanda.status]} {STATUS_LABELS[demanda.status]}
        </Badge>
        <Badge tom={sit.tom as Tom}>{sit.texto}</Badge>
        <Badge>criada em {fullDateBR(dataSP(demanda.created_at))}</Badge>
      </div>

      <Card title="Dados da demanda">
        <DemandaForm demanda={demanda} colegas={colegas} setores={setores} hoje={hoje} />
      </Card>

      <Card title="Subdemandas">
        {subs.length > 0 && (
          <div className="mb-3">
            <div className="mb-1 flex justify-between text-sm">
              <span>
                {feitas} de {subs.length} concluídas
              </span>
            </div>
            <ProgressBar value={feitas} max={subs.length} />
          </div>
        )}
        {resumoEstimativa && <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">⏳ {resumoEstimativa}</p>}
        {avisoEstimativa && (
          <div className="mb-2">
            <Notice tone="warn">{avisoEstimativa}</Notice>
          </div>
        )}
        {ritmo && (
          <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
            📈 No ritmo atual ({ritmo.diasPorSub.toFixed(1).replace(".", ",")} dia(s) por subdemanda) a entrega fica para {fullDateBR(ritmo.previsao)}
            {ritmo.folga !== null &&
              (ritmo.folga >= 0 ? ` — dentro do prazo (${ritmo.folga} dia(s) de folga).` : ` — ⚠️ ${-ritmo.folga} dia(s) depois do prazo.`)}
          </p>
        )}
        {subs.length === 0 ? (
          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">Ainda não há subdemandas.</p>
        ) : (
          <ul className="mb-4 space-y-2">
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
        <AddSubForm demandaId={demanda.id} colegas={colegas} />
      </Card>

      <Card title="Zona de risco">
        <ConfirmForm action={excluirDemanda} mensagem="Excluir esta demanda e todas as suas subdemandas? Não dá para desfazer.">
          <input type="hidden" name="id" value={demanda.id} />
          <SubmitButton className={`${btnDangerCls} w-full`} pendingText="Excluindo...">
            Excluir demanda e subdemandas
          </SubmitButton>
        </ConfirmForm>
      </Card>
    </div>
  );
}
