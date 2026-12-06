import Link from "next/link";
import { moverDemanda, reordenarDemanda } from "@/app/(app)/agenda/demandas/actions";
import { SubmitButton } from "@/components/SubmitButton";
import { ProgressBar } from "@/components/ui";
import { fullDateBR } from "@/lib/dates";
import { dataSP } from "@/lib/agenda/datas";
import { situacaoPrazo } from "@/lib/agenda/prazos";
import { STATUS_DEMANDA, STATUS_ICONES, STATUS_LABELS, type Colega, type DemandaCompleta } from "@/lib/agenda/types";
import { Avatar, Badge, iconBtnCls, type Tom } from "./ui";

/** Card de uma demanda: título, situação do prazo, responsáveis, progresso e ações rápidas (prioridade e coluna). */
export function DemandaCard({
  demanda,
  colegas,
  hoje,
  podeReordenar,
  primeira,
  ultima,
}: {
  demanda: DemandaCompleta;
  colegas: Colega[];
  hoje: string;
  podeReordenar: boolean;
  primeira: boolean;
  ultima: boolean;
}) {
  const sit = situacaoPrazo({ status: demanda.status, prazo: demanda.prazo, entrega_real: demanda.entrega_real, atualizada_em: dataSP(demanda.updated_at) }, hoje);
  const feitas = demanda.subs.filter((s) => s.feita).length;
  const nomes = demanda.responsaveis.map((id) => colegas.find((c) => c.id === id)?.nome).filter((n): n is string => !!n);
  const outros = STATUS_DEMANDA.filter((s) => s !== demanda.status);

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <Link href={`/agenda/demandas/${demanda.id}`} className="block">
        <p className="font-semibold leading-snug">{demanda.titulo}</p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge tom={sit.tom as Tom}>{sit.texto}</Badge>
          {demanda.prazo && <Badge>prazo {fullDateBR(demanda.prazo)}</Badge>}
          {demanda.setor && <Badge tom="info">{demanda.setor}</Badge>}
        </div>
      </Link>

      {demanda.subs.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Subdemandas</span>
            <span>
              {feitas}/{demanda.subs.length}
            </span>
          </div>
          <ProgressBar value={feitas} max={demanda.subs.length} />
        </div>
      )}

      {nomes.length > 0 && (
        <div className="mt-3 flex -space-x-1.5">
          {nomes.slice(0, 6).map((n) => (
            <span key={n} className="rounded-full ring-2 ring-white dark:ring-slate-900">
              <Avatar nome={n} />
            </span>
          ))}
          {nomes.length > 6 && <span className="pl-3 text-xs text-slate-500">+{nomes.length - 6}</span>}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {outros.map((s) => (
          <form key={s} action={moverDemanda}>
            <input type="hidden" name="id" value={demanda.id} />
            <input type="hidden" name="status" value={s} />
            <SubmitButton
              pendingText="..."
              className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 active:scale-95 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {STATUS_ICONES[s]} {STATUS_LABELS[s]}
            </SubmitButton>
          </form>
        ))}
        {podeReordenar && (
          <div className="ml-auto flex gap-1">
            <form action={reordenarDemanda}>
              <input type="hidden" name="id" value={demanda.id} />
              <input type="hidden" name="direcao" value="cima" />
              <button type="submit" disabled={primeira} className={iconBtnCls} aria-label="Subir prioridade">
                ▲
              </button>
            </form>
            <form action={reordenarDemanda}>
              <input type="hidden" name="id" value={demanda.id} />
              <input type="hidden" name="direcao" value="baixo" />
              <button type="submit" disabled={ultima} className={iconBtnCls} aria-label="Descer prioridade">
                ▼
              </button>
            </form>
          </div>
        )}
      </div>
    </li>
  );
}
