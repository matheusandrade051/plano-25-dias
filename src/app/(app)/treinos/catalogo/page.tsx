import Link from "next/link";
import { getSession } from "@/lib/auth";
import { carregarTreinos } from "@/lib/saude/data";
import { EXERCICIOS, GRUPOS, GRUPO_ICONE, linksVideo, type Grupo } from "@/lib/saude/exercicios";
import { PageHeader, inputCls } from "@/components/ui";
import { Vazio } from "@/components/agenda/ui";
import { Animacao } from "@/components/saude/Animacao";
import { AdicionarAoTreino } from "@/components/saude/TreinoForms";
import { TreinosAbas } from "@/components/saude/TreinosAbas";

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default async function CatalogoPage({ searchParams }: { searchParams: Promise<{ grupo?: string; q?: string }> }) {
  const { supabase, user } = await getSession();
  const [{ grupo: g, q = "" }, treinos] = await Promise.all([searchParams, carregarTreinos(supabase, user.id)]);
  const grupo = (GRUPOS as readonly string[]).includes(g ?? "") ? (g as Grupo) : null;
  const termo = semAcento(q.trim());
  const lista = EXERCICIOS.filter(
    (e) => (!grupo || e.grupo === grupo) && (!termo || semAcento(`${e.nome} ${e.musculos} ${e.equipamento}`).includes(termo)),
  );
  const opcoes = treinos.map((t) => ({ id: t.id, nome: t.nome }));
  const url = (gr: string | null) => {
    const p = new URLSearchParams();
    if (gr) p.set("grupo", gr);
    if (q) p.set("q", q);
    const s = p.toString();
    return `/treinos/catalogo${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <PageHeader title="Catálogo de exercícios" subtitle={`${EXERCICIOS.length} exercícios com animação, dicas e vídeos. Monte e personalize seus treinos.`} />
      <TreinosAbas ativa="catalogo" />

      <form action="/treinos/catalogo" className="mb-2 flex gap-2">
        {grupo && <input type="hidden" name="grupo" value={grupo} />}
        <input name="q" type="search" defaultValue={q} placeholder="Buscar: supino, glúteo, máquina..." aria-label="Buscar exercício" className={inputCls} />
        <button className="shrink-0 rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white">Buscar</button>
      </form>

      <nav aria-label="Grupos musculares" className="-mx-1 mb-3 flex gap-1 overflow-x-auto px-1 pb-1 lg:flex-wrap">
        {[null, ...GRUPOS].map((gr) => {
          const on = gr === grupo;
          return (
            <Link
              key={gr ?? "todos"}
              href={url(gr)}
              aria-current={on ? "page" : undefined}
              className={`inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-sm ${
                on ? "border-emerald-500 bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              {gr ? <span aria-hidden>{GRUPO_ICONE[gr]}</span> : null}
              {gr ?? "Todos"}
            </Link>
          );
        })}
      </nav>

      {lista.length === 0 ? (
        <Vazio icone="🔎">Nenhum exercício encontrado.</Vazio>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {lista.map((e) => {
            const v = linksVideo(e);
            return (
              <li key={e.slug} className="flex flex-col rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
                <Link href={`/treinos/exercicio/${e.slug}`} title="Ver execução, dicas e evolução">
                  <Animacao ex={e} />
                </Link>
                <div className="mt-2 flex-1">
                  <Link href={`/treinos/exercicio/${e.slug}`} className="text-sm font-semibold hover:text-emerald-600">
                    {e.nome}
                  </Link>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {GRUPO_ICONE[e.grupo]} {e.grupo} · {e.equipamento}
                    {e.nivel === "intermediario" && " · intermediário"}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">{e.dicas[0]}</p>
                </div>
                <div className="mt-2 flex gap-2 text-xs">
                  <Link href={`/treinos/exercicio/${e.slug}`} className="font-medium text-emerald-700 hover:underline dark:text-emerald-400">
                    Como fazer →
                  </Link>
                  <a href={v.pt} target="_blank" rel="noopener noreferrer" className="font-medium text-red-600 hover:underline dark:text-red-400">
                    ▶ Vídeos
                  </a>
                </div>
                <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <AdicionarAoTreino exercicio={e.slug} treinos={opcoes} tempo={e.tempo} compacto />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
