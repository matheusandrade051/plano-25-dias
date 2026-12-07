"use client";

import { useState } from "react";
import type { DemandaMd } from "@/lib/agenda/markdown";
import { gerarPauta, linkTeams, validarReuniao } from "@/lib/agenda/teams";
import { Label, btnPrimaryCls, btnSecondaryCls, inputCls } from "@/components/ui";

export type Convidado = { id: string; nome: string; email: string | null };

/** Monta a reunião (assunto, horário, convidados e pauta com demanda + subdemandas) e abre o agendador do Teams. */
export function AgendarTeams({
  demanda,
  convidados,
  iniciais,
  hoje,
}: {
  demanda: DemandaMd;
  convidados: Convidado[];
  iniciais: string[];
  hoje: string;
}) {
  const [assunto, setAssunto] = useState(`Alinhamento: ${demanda.titulo}`);
  const [data, setData] = useState(hoje);
  const [inicio, setInicio] = useState("09:00");
  const [fim, setFim] = useState("09:30");
  const [objetivo, setObjetivo] = useState("");
  const [descricao, setDescricao] = useState(true);
  const [pendentes, setPendentes] = useState(false);
  const [sel, setSel] = useState<Set<string>>(() => new Set(iniciais));
  const [aviso, setAviso] = useState<{ tom: "ok" | "erro"; texto: string } | null>(null);

  const pauta = gerarPauta(demanda, { incluirDescricao: descricao, somentePendentes: pendentes, objetivo });
  const emails = convidados.filter((c) => sel.has(c.id) && c.email).map((c) => c.email as string);
  const semEmail = convidados.filter((c) => sel.has(c.id) && !c.email);

  function alternar(id: string, marcar: boolean) {
    setSel((prev) => {
      const n = new Set(prev);
      if (marcar) n.add(id);
      else n.delete(id);
      return n;
    });
  }

  function mostrar(tom: "ok" | "erro", texto: string) {
    setAviso({ tom, texto });
    setTimeout(() => setAviso(null), 3500);
  }

  function abrirTeams() {
    const erro = validarReuniao({ assunto, data, inicio, fim });
    if (erro) return mostrar("erro", erro);
    const url = linkTeams({ assunto, data, inicio, fim, emails, conteudo: pauta });
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(pauta);
      mostrar("ok", "Pauta copiada!");
    } catch {
      mostrar("erro", "Não deu para copiar automaticamente: selecione o texto e copie.");
    }
  }

  return (
    <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-4 lg:space-y-0">
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <Label htmlFor="assunto">Assunto</Label>
          <input id="assunto" className={inputCls} value={assunto} maxLength={200} onChange={(e) => setAssunto(e.target.value)} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label htmlFor="data">Data</Label>
            <input id="data" type="date" className={inputCls} value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="inicio">Início</Label>
            <input id="inicio" type="time" className={inputCls} value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="fim">Fim</Label>
            <input id="fim" type="time" className={inputCls} value={fim} onChange={(e) => setFim(e.target.value)} />
          </div>
        </div>
        <div>
          <Label htmlFor="objetivo">Objetivo da reunião (opcional)</Label>
          <textarea id="objetivo" rows={2} className={inputCls} value={objetivo} maxLength={500} onChange={(e) => setObjetivo(e.target.value)} placeholder="Ex.: alinhar prioridades e prazos das subdemandas" />
        </div>

        <div>
          <Label>Participantes</Label>
          {convidados.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Nenhum colega cadastrado. Cadastre em Colegas (com e-mail) para convidar daqui.</p>
          ) : (
            <ul className="max-h-48 space-y-0.5 overflow-y-auto">
              {convidados.map((c) => (
                <li key={c.id}>
                  <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <input type="checkbox" checked={sel.has(c.id)} onChange={(e) => alternar(c.id, e.target.checked)} className="h-4 w-4 shrink-0 accent-emerald-600" />
                    <span className="truncate">{c.nome}</span>
                    <span className="ml-auto truncate text-[11px] text-slate-500 dark:text-slate-400">{c.email ?? "sem e-mail"}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          {semEmail.length > 0 && (
            <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
              ⚠️ Sem e-mail, não entram no convite: {semEmail.map((c) => c.nome).join(", ")}.
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={descricao} onChange={(e) => setDescricao(e.target.checked)} className="h-3.5 w-3.5 accent-emerald-600" />
            Incluir descrição da demanda
          </label>
          <label className="flex items-center gap-1.5">
            <input type="checkbox" checked={pendentes} onChange={(e) => setPendentes(e.target.checked)} className="h-3.5 w-3.5 accent-emerald-600" />
            Só subdemandas pendentes
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-3 lg:sticky lg:top-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Pauta que vai no convite</h2>
        <textarea
          readOnly
          value={pauta}
          aria-label="Pauta da reunião"
          onFocus={(e) => e.currentTarget.select()}
          className="h-64 w-full resize-y rounded-lg border border-slate-300 bg-slate-50 p-2 font-mono text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
        />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" onClick={abrirTeams} className={btnPrimaryCls}>
            📅 Agendar no Teams
          </button>
          <button type="button" onClick={copiar} className={btnSecondaryCls}>
            📋 Copiar pauta
          </button>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Abre o agendador do Teams já preenchido ({emails.length} convidado(s)). Revise e clique em Enviar por lá.
        </p>
        {aviso && (
          <p className={`mt-2 text-center text-xs ${aviso.tom === "ok" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`} role="status">
            {aviso.texto}
          </p>
        )}
      </section>
    </div>
  );
}
