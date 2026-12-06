import Link from "next/link";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarColegas, carregarDemandas } from "@/lib/agenda/data";
import { dataSP } from "@/lib/agenda/datas";
import { situacaoPrazo } from "@/lib/agenda/prazos";
import { STATUS_DEMANDA, STATUS_ICONES, STATUS_LABELS, type DemandaCompleta, type StatusDemanda } from "@/lib/agenda/types";
import { Card, Label, Notice, PageHeader, btnPrimaryCls, btnSecondaryCls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { DemandaCard } from "@/components/agenda/DemandaCard";
import { AbasLink, Vazio, selectCls } from "@/components/agenda/ui";

type Busca = { aba?: string; vista?: string; resp?: string; setor?: string };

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

  const [colegas, todas] = await Promise.all([carregarColegas(supabase, user.id), carregarDemandas(supabase, user.id)]);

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

  return (
    <div className="space-y-4">
      <PageHeader title="Demandas" subtitle="Demandas do CIC, responsáveis e andamento." />

      <div className="grid grid-cols-2 gap-2">
        <Link href="/agenda/demandas/nova" className={btnPrimaryCls}>
          ＋ Nova demanda
        </Link>
        <Link href="/agenda/colegas" className={btnSecondaryCls}>
          👥 Colegas
        </Link>
      </div>

      {(atrasadas > 0 || venceHoje > 0) && (
        <Notice tone={atrasadas > 0 ? "error" : "warn"}>
          {atrasadas > 0 && `${atrasadas} demanda(s) em atraso. `}
          {venceHoje > 0 && `${venceHoje} vence(m) hoje.`}
        </Notice>
      )}

      <AbasLink
        rotulo="Modo de exibição"
        abas={[
          { href: montarHref(base, { vista: undefined }), label: "🗂 Quadro", ativa: vista === "quadro" },
          { href: montarHref(base, { vista: "lista" }), label: "☰ Lista", ativa: vista === "lista" },
        ]}
      />

      {vista === "quadro" && (
        <AbasLink
          rotulo="Colunas do quadro"
          abas={STATUS_DEMANDA.map((s) => ({
            href: montarHref(base, { aba: s }),
            label: `${STATUS_ICONES[s]} ${STATUS_LABELS[s]}`,
            ativa: s === aba,
            contagem: contagem(s),
          }))}
        />
      )}

      <Card>
        <form method="get" action="/agenda" className="space-y-2">
          <input type="hidden" name="aba" value={aba} />
          {vista === "lista" && <input type="hidden" name="vista" value="lista" />}
          <div className="grid grid-cols-2 gap-2">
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
          <SubmitButton className={`${btnSecondaryCls} w-full`} pendingText="Filtrando...">
            Filtrar
          </SubmitButton>
        </form>
      </Card>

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
        <ul className="space-y-3">
          {lista.map((d, i) => (
            <DemandaCard key={d.id} demanda={d} colegas={colegas} hoje={hoje} podeReordenar={vista === "quadro" && !resp && !setor} primeira={i === 0} ultima={i === lista.length - 1} />
          ))}
        </ul>
      )}

      {vista === "quadro" && lista.length > 0 && (
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">A ordem da coluna é a prioridade: a primeira é a mais prioritária.</p>
      )}
    </div>
  );
}
