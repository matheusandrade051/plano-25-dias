"use client";

import { useState } from "react";
import { gerarMarkdown, type DemandaMd } from "@/lib/agenda/markdown";
import { STATUS_ICONES } from "@/lib/agenda/types";
import { btnPrimaryCls, btnSecondaryCls } from "@/components/ui";

const chip =
  "inline-flex h-7 items-center rounded-md border border-slate-300 px-2 text-xs text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

/** Seleção de demandas/subdemandas e prévia do Markdown, com copiar e baixar. */
export function ExportarMd({ demandas, hoje, iniciais }: { demandas: DemandaMd[]; hoje: string; iniciais: string[] }) {
  const todasSubsDe = (ids: Iterable<string>) => {
    const set = new Set<string>();
    for (const id of ids) demandas.find((d) => d.id === id)?.subs.forEach((s) => set.add(s.id));
    return set;
  };

  const [selDem, setSelDem] = useState<Set<string>>(() => new Set(iniciais));
  const [selSub, setSelSub] = useState<Set<string>>(() => todasSubsDe(iniciais));
  const [descricao, setDescricao] = useState(true);
  const [aberta, setAberta] = useState<string | null>(iniciais.length === 1 ? iniciais[0] : null);
  const [aviso, setAviso] = useState<string | null>(null);

  const escolhidas = demandas.filter((d) => selDem.has(d.id));
  const md = gerarMarkdown(escolhidas, selSub, hoje, { incluirDescricao: descricao });

  function marcarDemanda(d: DemandaMd, marcar: boolean) {
    setSelDem((prev) => {
      const n = new Set(prev);
      if (marcar) n.add(d.id);
      else n.delete(d.id);
      return n;
    });
    // Marcar a demanda leva todas as subdemandas junto; desmarcar tira todas.
    setSelSub((prev) => {
      const n = new Set(prev);
      d.subs.forEach((s) => (marcar ? n.add(s.id) : n.delete(s.id)));
      return n;
    });
  }

  function marcarSub(id: string, marcar: boolean) {
    setSelSub((prev) => {
      const n = new Set(prev);
      if (marcar) n.add(id);
      else n.delete(id);
      return n;
    });
  }

  function selecionar(filtro: (d: DemandaMd) => boolean) {
    const ids = demandas.filter(filtro).map((d) => d.id);
    setSelDem(new Set(ids));
    setSelSub(todasSubsDe(ids));
  }

  function soPendentes() {
    setSelSub((prev) => {
      const n = new Set(prev);
      for (const d of demandas) d.subs.forEach((s) => s.feita && n.delete(s.id));
      return n;
    });
  }

  function mostrarAviso(t: string) {
    setAviso(t);
    setTimeout(() => setAviso(null), 2500);
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(md);
      mostrarAviso("Copiado! Agora é só colar no Claude.");
    } catch {
      mostrarAviso("Não deu para copiar automaticamente: selecione o texto e copie.");
    }
  }

  function baixar() {
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `demandas-${hoje}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-4 lg:space-y-0">
      <section className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex flex-wrap items-center gap-1">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Selecionar</span>
          <button type="button" className={chip} onClick={() => selecionar(() => true)}>
            Todas
          </button>
          <button type="button" className={chip} onClick={() => selecionar((d) => d.status !== "concluida")}>
            Abertas
          </button>
          <button type="button" className={chip} onClick={() => selecionar(() => false)}>
            Nenhuma
          </button>
          <button type="button" className={chip} onClick={soPendentes} title="Desmarca as subdemandas já feitas">
            Só subs pendentes
          </button>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {demandas.map((d) => {
            const marcada = selDem.has(d.id);
            const nSubs = d.subs.filter((s) => selSub.has(s.id)).length;
            return (
              <li key={d.id} className="py-1.5">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={marcada}
                    onChange={(e) => marcarDemanda(d, e.target.checked)}
                    aria-label={`Incluir ${d.titulo}`}
                    className="h-4 w-4 shrink-0 accent-emerald-600"
                  />
                  <button type="button" onClick={() => setAberta(aberta === d.id ? null : d.id)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
                    <span className="shrink-0 text-xs" aria-hidden>
                      {STATUS_ICONES[d.status]}
                    </span>
                    <span className="truncate text-sm">{d.titulo}</span>
                    {d.subs.length > 0 && (
                      <span className="ml-auto shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                        {marcada ? `${nSubs}/${d.subs.length}` : d.subs.length} subs {aberta === d.id ? "▴" : "▾"}
                      </span>
                    )}
                  </button>
                </div>
                {aberta === d.id && d.subs.length > 0 && (
                  <ul className="mt-1 space-y-0.5 pl-6">
                    {d.subs.map((s) => (
                      <li key={s.id}>
                        <label className={`flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50 ${marcada ? "" : "opacity-50"}`}>
                          <input
                            type="checkbox"
                            disabled={!marcada}
                            checked={selSub.has(s.id)}
                            onChange={(e) => marcarSub(s.id, e.target.checked)}
                            className="h-3.5 w-3.5 shrink-0 accent-emerald-600"
                          />
                          <span className={`truncate ${s.feita ? "text-slate-400 line-through" : ""}`}>{s.titulo}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-3 lg:sticky lg:top-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Prévia · {escolhidas.length} demanda(s)
          </h2>
          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={descricao} onChange={(e) => setDescricao(e.target.checked)} className="h-3.5 w-3.5 accent-emerald-600" />
            Incluir descrição
          </label>
        </div>
        {escolhidas.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Marque ao menos uma demanda ao lado.
          </p>
        ) : (
          <>
            <textarea
              readOnly
              value={md}
              aria-label="Markdown gerado"
              onFocus={(e) => e.currentTarget.select()}
              className="h-72 w-full resize-y rounded-lg border border-slate-300 bg-slate-50 p-2 font-mono text-xs text-slate-800 lg:h-[60vh] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={copiar} className={btnPrimaryCls}>
                📋 Copiar
              </button>
              <button type="button" onClick={baixar} className={btnSecondaryCls}>
                ⬇ Baixar .md
              </button>
            </div>
          </>
        )}
        {aviso && (
          <p className="mt-2 text-center text-xs text-emerald-600 dark:text-emerald-400" role="status">
            {aviso}
          </p>
        )}
      </section>
    </div>
  );
}
