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
    <li className="group rounded-xl border border-slate-200 bg-white p-3 transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <Link href={`/agenda/demandas/${demanda.id}`} className="block">
        <p className="text-sm font-semibold leading-snug">{demanda.titulo}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <Badge tom={sit.tom as Tom}>{sit.texto}</Badge>
          {demanda.prazo && <Badge>prazo {fullDateBR(demanda.prazo)}</Badge>}
          {demanda.setor && <Badge tom="info">{demanda.setor}</Badge>}
        </div>
      </Link>

      {demanda.subs.length > 0 && (
        <div className="mt-2">
          <div className="mb-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Subdemandas</span>
            <span>
              {feitas}/{demanda.subs.length}
            </span>
          </div>
          <ProgressBar value={feitas} max={demanda.subs.length} />
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-1">
        {nomes.length > 0 && (
          <div className="mr-1 flex -space-x-1">
            {nomes.slice(0, 5).map((n) => (
              <span key={n} className="rounded-full ring-2 ring-white dark:ring-slate-900">
                <Avatar nome={n} tamanho="h-5 w-5 text-[8px]" />
              </span>
            ))}
            {nomes.length > 5 && <span className="pl-2 text-[11px] text-slate-500">+{nomes.length - 5}</span>}
          </div>
        )}
        {outros.map((s) => (
          <form key={s} action={moverDemanda} className="flex">
            <input type="hidden" name="id" value={demanda.id} />
            <input type="hidden" name="status" value={s} />
            <SubmitButton
              pendingText="..."
              title={`Mover para ${STATUS_LABELS[s]}`}
              className="inline-flex h-6 items-center rounded-md px-1.5 text-[11px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 active:scale-95 disabled:opacity-60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              {STATUS_ICONES[s]} {STATUS_LABELS[s]}
            </SubmitButton>
          </form>
        ))}
        {podeReordenar && (
          <div className="ml-auto flex">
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
