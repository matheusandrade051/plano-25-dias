import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarMetas } from "@/lib/agenda/data";
import { metaFeita, ordenarMetas, progresso, resumoMetas, seloPrazo } from "@/lib/agenda/metas";
import { CATEGORIAS_META } from "@/lib/agenda/types";
import { Card, Label, PageHeader, ProgressBar, btnSecondaryCls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { MetaCard, NovaMetaForm, type SeloView } from "@/components/agenda/MetaCard";
import { AbasLink, Vazio, selectCls } from "@/components/agenda/ui";

type Busca = { mostrar?: string; cat?: string };

function href(mostrar: string, cat?: string): string {
  const q = new URLSearchParams();
  if (mostrar !== "todas") q.set("mostrar", mostrar);
  if (cat) q.set("cat", cat);
  const s = q.toString();
  return s ? `/agenda/metas?${s}` : "/agenda/metas";
}

export default async function MetasPage({ searchParams }: { searchParams: Promise<Busca> }) {
  const busca = await searchParams;
  const { supabase, user } = await getSession();
  const hoje = todayISO();
  const metas = await carregarMetas(supabase, user.id);

  const mostrar = busca.mostrar === "andamento" || busca.mostrar === "concluidas" ? busca.mostrar : "todas";
  const cat = (CATEGORIAS_META as readonly string[]).includes(busca.cat ?? "") ? busca.cat : undefined;

  const resumo = resumoMetas(metas, hoje);
  const visiveis = ordenarMetas(metas).filter((m) => {
    const feita = metaFeita(m);
    if (mostrar === "andamento" && feita) return false;
    if (mostrar === "concluidas" && !feita) return false;
    if (cat && m.categoria !== cat) return false;
    return true;
  });

  const kpi = (rotulo: string, valor: string) => (
    <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
      <p className="text-xl font-bold">{valor}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{rotulo}</p>
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Metas" subtitle="Metas e submetas com prazo e progresso." />

      <Card>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3">
          {kpi("Metas", String(resumo.total))}
          {kpi("Concluídas", `${resumo.feitas}/${resumo.total}`)}
          {kpi("Progresso médio", `${Math.round(resumo.progressoMedio * 100)}%`)}
          {kpi("Atrasadas", String(resumo.atrasadas))}
        </div>
        {resumo.total > 0 && (
          <div className="mt-3">
            <ProgressBar value={resumo.progressoMedio} max={1} />
          </div>
        )}
      </Card>

      <details open={metas.length === 0} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">＋ Nova meta</summary>
        <div className="mt-3">
          <NovaMetaForm />
        </div>
      </details>

      {metas.length === 0 ? (
        <Vazio icone="🎯">Nenhuma meta ainda. Adicione a primeira acima, com ou sem submetas.</Vazio>
      ) : (
        <>
          <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-end lg:gap-4 lg:space-y-0">
          <AbasLink
            rotulo="Filtro de status"
            abas={[
              { href: href("todas", cat), label: "Todas", ativa: mostrar === "todas" },
              { href: href("andamento", cat), label: "Em andamento", ativa: mostrar === "andamento" },
              { href: href("concluidas", cat), label: "Concluídas", ativa: mostrar === "concluidas" },
            ]}
          />
          <form method="get" action="/agenda/metas" className="flex items-end gap-2">
            {mostrar !== "todas" && <input type="hidden" name="mostrar" value={mostrar} />}
            <div className="flex-1">
              <Label htmlFor="f-cat">Categoria</Label>
              <select id="f-cat" name="cat" defaultValue={cat ?? ""} className={selectCls}>
                <option value="">Todas</option>
                {CATEGORIAS_META.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <SubmitButton className={`${btnSecondaryCls} shrink-0`} pendingText="...">
              Filtrar
            </SubmitButton>
          </form>
          </div>

          {visiveis.length === 0 ? (
            <Vazio icone="🔎">Nenhuma meta com esses filtros.</Vazio>
          ) : (
            <ul className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-4 lg:space-y-0">
              {visiveis.map((m) => {
                const feita = metaFeita(m);
                const selosSub: Record<string, SeloView> = {};
                for (const s of m.subs) selosSub[s.id] = seloPrazo(s.prazo, s.concluida, hoje);
                return <MetaCard key={m.id} meta={m} progresso={progresso(m)} feita={feita} selo={seloPrazo(m.prazo, feita, hoje)} selosSub={selosSub} />;
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
