import Link from "next/link";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarAniversarios, carregarColegas, carregarDemandas } from "@/lib/agenda/data";
import { AniversariosAviso } from "@/components/agenda/AniversariosAviso";
import { dataSP } from "@/lib/agenda/datas";
import { situacaoPrazo } from "@/lib/agenda/prazos";
import { STATUS_DEMANDA, STATUS_ICONES, STATUS_LABELS, type DemandaCompleta, type StatusDemanda } from "@/lib/agenda/types";
import { Card, Label, Notice, PageHeader, btnPrimaryCls, btnPrimarySmCls, btnSecondaryCls, btnSecondarySmCls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { DemandaCard } from "@/components/agenda/DemandaCard";
import { ConfirmForm } from "@/components/agenda/ConfirmForm";
import { limparDemandasConcluidas } from "./demandas/actions";
import { AbasLink, Vazio, selectCls } from "@/components/agenda/ui";

type Busca = { aba?: string; vista?: string; resp?: string; setor?: string };

/** Botão discreto que exclui as demandas concluídas visíveis (com confirmação). */
function LimparConcluidas({ ids }: { ids: string[] }) {
  return (
    <ConfirmForm
      action={limparDemandasConcluidas}
      mensagem={`Excluir ${ids.length === 1 ? "a demanda concluída" : `as ${ids.length} demandas concluídas`} desta coluna, com as subdemandas? Não dá para desfazer.`}
      className="ml-auto flex"
    >
      {ids.map((id) => (
        <input key={id} type="hidden" name="ids" value={id} />
      ))}
      <SubmitButton
        pendingText="Limpando..."
        title="Excluir as demandas concluídas desta coluna"
        className="inline-flex h-7 items-center rounded-md px-2 text-xs font-normal text-slate-500 transition hover:bg-red-100 hover:text-red-700 disabled:opacity-60 dark:text-slate-400 dark:hover:bg-red-950 dark:hover:text-red-400"
      >
        🧹 Limpar concluídas
      </SubmitButton>
    </ConfirmForm>
  );
}

function montarHref(base: Busca, mudar: Partial<Busca>): string {
  const q = new URLSearchParams();
  const todos = { ...base, ...mudar };
  for (const [k, v] of Object.entries(todos)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `/agenda?${s}` : "/agenda";
}

export default async function DemandasPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const busca = await searchParams;
  const { supabase, user } = await getSession();
  const hoje = todayISO();

  const [colegas, todas, aniversarios] = await Promise.all([
    carregarColegas(supabase, user.id),
    carregarDemandas(supabase, user.id),
    carregarAniversarios(supabase, user.id).catch(() => []),
  ]);

  const vista = busca.vista === "lista" ? "lista" : "quadro";
  const aba: StatusDemanda = STATUS_DEMANDA.includes(busca.aba as StatusDemanda) ? (busca.aba as StatusDemanda) : "em_andamento";
  const resp = colegas.some((c) => c.id === busca.resp) ? busca.resp : undefined;
  const setoresUsados = [...new Set(todas.map((d) => d.setor).filter((s): s is string => !!s))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const setor = setoresUsados.includes(busca.setor ?? "") ? busca.setor : undefined;

  const visiveis = todas.filter((d) => (!resp || d.responsaveis.includes(resp)) && (!setor || d.setor === setor));
  const contagem = (s: StatusDemanda) => visiveis.filter((d) => d.status === s).length;

  const atrasadas = visiveis.filter((d) => d.status !== "concluida" && situacaoPrazo({ ...d, atualizada_em: dataSP(d.updated_at) }, hoje).tipo === "atraso").length;
  const venceHoje = visiveis.filter((d) => d.status !== "concluida" && d.prazo === hoje).length;

  const base: Busca = { aba, vista: vista === "lista" ? "lista" : undefined, resp, setor };

  let lista: DemandaCompleta[];
  if (vista === "quadro") {
    lista = visiveis.filter((d) => d.status === aba); // já vem em ordem de prioridade
  } else {
    // Lista: abertas por prazo (sem prazo por último), concluídas depois.
    lista = [...visiveis].sort((a, b) => {
      const ca = a.status === "concluida" ? 1 : 0;
      const cb = b.status === "concluida" ? 1 : 0;
      if (ca !== cb) return ca - cb;
      return (a.prazo ?? "9999-12-31").localeCompare(b.prazo ?? "9999-12-31");
    });
  }

  // Desktop: as três colunas do quadro lado a lado.
  const colunas = STATUS_DEMANDA.map((s) => ({ status: s, itens: visiveis.filter((d) => d.status === s) }));
  const reordenavel = !resp && !setor;

  return (
    <div className="space-y-3">
      <AniversariosAviso lista={aniversarios} hoje={hoje} />
      <PageHeader
        title="Demandas"
        subtitle="Demandas do CIC, responsáveis e andamento."
        actions={
          <>
            <Link href="/agenda/demandas/exportar" className={btnSecondarySmCls} title="Gerar Markdown das demandas para mandar ao Claude">
              📝 Gerar MD
            </Link>
            <Link href="/agenda/colegas" className={btnSecondarySmCls}>
              👥 Colegas
            </Link>
            <Link href="/agenda/demandas/nova" className={btnPrimarySmCls}>
              ＋ Nova demanda
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-[1fr_auto_auto] gap-2 lg:hidden">
        <Link href="/agenda/demandas/nova" className={btnPrimaryCls}>
          ＋ Nova demanda
        </Link>
        <Link href="/agenda/demandas/exportar" className={btnSecondaryCls} aria-label="Gerar Markdown">
          📝 MD
        </Link>
        <Link href="/agenda/colegas" className={btnSecondaryCls} aria-label="Colegas">
          👥
        </Link>
      </div>

      {(atrasadas > 0 || venceHoje > 0) && (
        <Notice tone={atrasadas > 0 ? "error" : "warn"}>
          {atrasadas > 0 && `${atrasadas} demanda(s) em atraso. `}
          {venceHoje > 0 && `${venceHoje} vence(m) hoje.`}
        </Notice>
      )}

      <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)] lg:items-end lg:gap-3 lg:space-y-0">
      <AbasLink
        rotulo="Modo de exibição"
        abas={[
          { href: montarHref(base, { vista: undefined }), label: "🗂 Quadro", ativa: vista === "quadro" },
          { href: montarHref(base, { vista: "lista" }), label: "☰ Lista", ativa: vista === "lista" },
        ]}
      />

      {vista === "quadro" && (
        <div className="lg:hidden">
          <AbasLink
            rotulo="Colunas do quadro"
            abas={STATUS_DEMANDA.map((s) => ({
              href: montarHref(base, { aba: s }),
              label: `${STATUS_ICONES[s]} ${STATUS_LABELS[s]}`,
              ativa: s === aba,
              contagem: contagem(s),
            }))}
          />
        </div>
      )}

      <Card className="lg:p-3">
        <form method="get" action="/agenda" className="space-y-2 lg:flex lg:items-end lg:gap-3 lg:space-y-0">
          <input type="hidden" name="aba" value={aba} />
          {vista === "lista" && <input type="hidden" name="vista" value="lista" />}
          <div className="grid grid-cols-2 gap-2 lg:flex-1 lg:gap-3">
            <div>
              <Label htmlFor="f-resp">Responsável</Label>
              <select id="f-resp" name="resp" defaultValue={resp ?? ""} className={selectCls}>
                <option value="">Todos</option>
                {colegas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="f-setor">Setor</Label>
              <select id="f-setor" name="setor" defaultValue={setor ?? ""} className={selectCls}>
                <option value="">Todos</option>
                {setoresUsados.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <SubmitButton className={`${btnSecondaryCls} w-full lg:w-auto`} pendingText="Filtrando...">
            Filtrar
          </SubmitButton>
        </form>
      </Card>
      </div>

      {vista === "quadro" && (
        <div className="hidden gap-3 lg:grid lg:grid-cols-3" aria-label="Quadro de demandas">
          {colunas.map((col) => (
            <section key={col.status} className="flex min-h-[200px] flex-col rounded-xl bg-slate-100/80 p-3 dark:bg-slate-900/50">
              <h2 className="mb-3 flex items-center gap-2 px-1 text-sm font-semibold">
                <span>
                  {STATUS_ICONES[col.status]} {STATUS_LABELS[col.status]}
                </span>
                {col.status === "concluida" && col.itens.length > 0 && <LimparConcluidas ids={col.itens.map((d) => d.id)} />}
                <span className={`${col.status === "concluida" && col.itens.length > 0 ? "" : "ml-auto "}rounded-full bg-slate-300/70 px-2 text-xs dark:bg-slate-700`}>{col.itens.length}</span>
              </h2>
              {col.itens.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">Nada aqui.</p>
              ) : (
                <ul className="space-y-3">
                  {col.itens.map((d, i) => (
                    <DemandaCard key={d.id} demanda={d} colegas={colegas} hoje={hoje} podeReordenar={reordenavel} primeira={i === 0} ultima={i === col.itens.length - 1} />
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      <div className={vista === "quadro" ? "lg:hidden" : undefined}>
      {vista === "quadro" && aba === "concluida" && lista.length > 0 && (
        <div className="mb-2 flex justify-end">
          <LimparConcluidas ids={lista.map((d) => d.id)} />
        </div>
      )}
      {lista.length === 0 ? (
        <Vazio icone="📋">
          {todas.length === 0 ? (
            <>
              Nenhuma demanda ainda. Toque em <b>Nova demanda</b> para começar.
            </>
          ) : (
            <>Nenhuma demanda {vista === "quadro" ? `em “${STATUS_LABELS[aba]}”` : "com esses filtros"}.</>
          )}
        </Vazio>
      ) : (
        <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 xl:grid-cols-3">
          {lista.map((d, i) => (
            <DemandaCard key={d.id} demanda={d} colegas={colegas} hoje={hoje} podeReordenar={vista === "quadro" && reordenavel} primeira={i === 0} ultima={i === lista.length - 1} />
          ))}
        </ul>
      )}
      </div>

      {vista === "quadro" && visiveis.length > 0 && (
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">A ordem da coluna é a prioridade: a primeira é a mais prioritária.</p>
      )}
    </div>
  );
}
