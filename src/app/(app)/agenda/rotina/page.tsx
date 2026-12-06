import Link from "next/link";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarBlocos } from "@/lib/agenda/data";
import { minutosAgoraSP } from "@/lib/agenda/datas";
import { agoraEProximo, conflitos, diaDaSemana, hm, horasPorCategoria, idsEmConflito, nomeDia } from "@/lib/agenda/rotina";
import { CORES_ROTINA, DIAS_CURTO, type CategoriaRotina } from "@/lib/agenda/types";
import { Card, Notice, PageHeader } from "@/components/ui";
import { BlocoItem, FerramentasRotina, NovoBlocoForm } from "@/components/agenda/RotinaForms";
import { Vazio } from "@/components/agenda/ui";

export default async function RotinaPage({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const { dia: diaParam } = await searchParams;
  const { supabase, user } = await getSession();
  const blocos = await carregarBlocos(supabase, user.id);

  const hojeDia = diaDaSemana(todayISO());
  const parsed = Number(diaParam);
  const dia = diaParam !== undefined && Number.isInteger(parsed) && parsed >= 0 && parsed <= 6 ? parsed : hojeDia;

  const { atual, proximo } = agoraEProximo(blocos, hojeDia, minutosAgoraSP());
  const pares = conflitos(blocos);
  const emConflito = idsEmConflito(blocos);
  const doDia = blocos.filter((b) => b.dia === dia).sort((a, b) => hm(a.inicio) - hm(b.inicio));
  const horas = horasPorCategoria(blocos);
  const maxHoras = Math.max(1, ...horas.map((h) => h.horas));

  return (
    <div className="space-y-4">
      <PageHeader title="Rotina da semana" subtitle={`Hoje: ${nomeDia(hojeDia)}`} />

      <Card>
        <p className="text-sm">
          <span className="text-slate-500 dark:text-slate-400">Agora: </span>
          {atual ? (
            <b>
              {atual.titulo} ({atual.inicio}–{atual.fim})
            </b>
          ) : (
            <b>livre</b>
          )}
        </p>
        <p className="text-sm">
          <span className="text-slate-500 dark:text-slate-400">Próximo: </span>
          {proximo ? (
            <b>
              {proximo.titulo} às {proximo.inicio}
            </b>
          ) : (
            <b>nada mais hoje</b>
          )}
        </p>
      </Card>

      {pares.length > 0 && (
        <details className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <summary className="cursor-pointer font-medium">⚠️ {pares.length} conflito(s) de horário</summary>
          <ul className="mt-2 space-y-1">
            {pares.map(([a, b]) => (
              <li key={`${a.id}-${b.id}`}>
                {nomeDia(a.dia)}: <b>{a.titulo}</b> ({a.inicio}–{a.fim}) bate com <b>{b.titulo}</b> ({b.inicio}–{b.fim})
              </li>
            ))}
          </ul>
        </details>
      )}

      <nav aria-label="Dias da semana" className="grid grid-cols-7 gap-1">
        {DIAS_CURTO.map((nome, i) => {
          const ativo = i === dia;
          return (
            <Link
              key={nome}
              href={`/agenda/rotina?dia=${i}`}
              aria-current={ativo ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center rounded-xl text-xs font-semibold ${
                ativo
                  ? "bg-emerald-600 text-white"
                  : i === hojeDia
                    ? "border border-emerald-500 text-emerald-700 dark:text-emerald-400"
                    : "border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              }`}
            >
              {nome}
              <span className="text-[10px] font-normal opacity-80">{blocos.filter((b) => b.dia === i).length || "·"}</span>
            </Link>
          );
        })}
      </nav>

      <Card title={nomeDia(dia)}>
        {doDia.length === 0 ? (
          <Vazio icone="🗓️">Nada cadastrado neste dia. Adicione abaixo.</Vazio>
        ) : (
          <ul className="space-y-2">
            {doDia.map((b) => (
              <BlocoItem key={b.id} bloco={b} emConflito={emConflito.has(b.id)} />
            ))}
          </ul>
        )}
      </Card>

      <Card title="Adicionar atividade">
        <NovoBlocoForm diaPadrao={dia} />
      </Card>

      {horas.length > 0 && (
        <Card title="Horas por categoria na semana">
          <ul className="space-y-2">
            {horas.map((h) => (
              <li key={h.categoria}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{h.categoria}</span>
                  <span className="font-medium">{h.horas.toFixed(1).replace(".", ",")} h</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className="h-full rounded-full" style={{ width: `${(h.horas / maxHoras) * 100}%`, background: CORES_ROTINA[h.categoria as CategoriaRotina] }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {blocos.length > 0 && (
        <details className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            ⚡ Editar a semana de uma vez
          </summary>
          <div className="mt-3">
            <FerramentasRotina diaAtual={dia} />
          </div>
        </details>
      )}

      {blocos.length === 0 && <Notice tone="info">Sua rotina está vazia. Monte os horários da semana acima (dá para marcar vários dias de uma vez).</Notice>}
    </div>
  );
}
