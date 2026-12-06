"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { aplicarFila, ehErroDeRede, estaOffline, filaAtual, useFila } from "@/lib/offline/fila";
import { chamarOuEnfileirar } from "@/lib/offline/executores";
import {
  criarCheckupSugerido,
  criarLista,
  duplicarLista,
  excluirLista,
  renomearLista,
  type Resultado,
} from "@/app/(app)/agendamentos/actions";
import { ordenarRev, separarNomeData, situacao, textoPrazo, totaisRev, fmtData, type ItemRev, type ListaRev, type Situacao } from "@/lib/saude/revisoes";

const BASE = "/agendamentos";

const COR_SITUACAO: Record<Situacao, string> = {
  atrasado: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  hoje: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  breve: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  agendado: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
  sem_data: "",
  feito: "text-slate-400",
};

// ===================== Painel de listas =====================

export function PainelRevisoes({ listas, atual, hoje }: { listas: ListaRev[]; atual: string | null; hoje: string }) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();

  const semRede = () => {
    if (!estaOffline()) return false;
    setErro("Sem internet: criar lista precisa de conexão.");
    return true;
  };
  const falhou = () => ({ ok: false as const, erro: "Sem conexão. Tente de novo." });
  const ir = (r: Resultado) => {
    if (r.ok) {
      setTexto("");
      setErro(null);
      router.push(`${BASE}?lista=${r.id}`);
    } else setErro(r.erro);
  };

  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
      <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Listas</p>
      {listas.length === 0 && <p className="px-2 py-3 text-sm text-slate-500 dark:text-slate-400">Crie sua primeira lista abaixo.</p>}
      <ul className="space-y-0.5">
        {listas.map((l) => {
          const t = totaisRev(l.itens, hoje);
          const ativa = l.id === atual;
          return (
            <li key={l.id}>
              <Link
                href={`${BASE}?lista=${l.id}`}
                aria-current={ativa ? "page" : undefined}
                className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm transition ${
                  ativa ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" : "hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span aria-hidden>🩺</span>
                <span className="min-w-0 flex-1 truncate font-medium">{l.nome}</span>
                {t.atrasados > 0 ? (
                  <span className="shrink-0 rounded-full bg-red-100 px-1.5 text-xs font-semibold text-red-700 dark:bg-red-950 dark:text-red-300" title="Atrasados">
                    {t.atrasados}!
                  </span>
                ) : (
                  <span className="shrink-0 text-xs tabular-nums text-slate-500 dark:text-slate-400" title="Feitos / total">
                    {t.feitos}/{t.total}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (texto.trim() && !semRede()) startTransition(async () => ir(await criarLista(texto).catch(falhou)));
        }}
        className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-800"
      >
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          disabled={pendente}
          maxLength={80}
          placeholder="＋ Nova lista (ex.: Check-up 2027)"
          aria-label="Nova lista de agendamentos"
          className="w-full rounded-lg bg-transparent px-2 py-2 text-base outline-none placeholder:text-emerald-600 focus:bg-slate-50 lg:text-sm dark:placeholder:text-emerald-400 dark:focus:bg-slate-800"
        />
        {erro && <p className="px-2 text-xs text-red-600 dark:text-red-400">{erro}</p>}
      </form>
      <button
        type="button"
        disabled={pendente}
        onClick={() => !semRede() && startTransition(async () => ir(await criarCheckupSugerido().catch(falhou)))}
        className="mt-1 w-full rounded-lg px-2 py-2 text-left text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        ✨ Criar check-up sugerido
      </button>
    </aside>
  );
}

// ===================== Uma lista =====================

type Acao =
  | { tipo: "feito"; id: string; v: boolean }
  | { tipo: "importante"; id: string; v: boolean }
  | { tipo: "editar"; id: string; nome: string; data: string | null; obs: string | null }
  | { tipo: "excluir"; id: string }
  | { tipo: "add"; item: ItemRev }
  | { tipo: "limparFeitos" };

function reduzir(itens: ItemRev[], a: Acao): ItemRev[] {
  switch (a.tipo) {
    case "feito":
      return itens.map((i) => (i.id === a.id ? { ...i, feito: a.v } : i));
    case "importante":
      return itens.map((i) => (i.id === a.id ? { ...i, importante: a.v } : i));
    case "editar":
      return itens.map((i) => (i.id === a.id ? { ...i, nome: a.nome, data: a.data, obs: a.obs } : i));
    case "excluir":
      return itens.filter((i) => i.id !== a.id);
    case "add":
      return [...itens, a.item];
    case "limparFeitos":
      return itens.filter((i) => !i.feito);
  }
}

/** Ação do servidor: função (precisa de internet) ou [chave, args] (pode ir para a fila offline). */
type Chamada = (() => Promise<Resultado>) | [string, unknown[]];
type Executar = (a: Acao | null, c: Chamada, d?: (r: Resultado) => void) => void;

export function ListaRevisoes({ lista, hoje }: { lista: ListaRev; hoje: string }) {
  const router = useRouter();
  const fila = useFila();
  const base = useMemo(() => aplicarFila(lista.itens, fila, "rev", lista.id, reduzir), [lista.itens, lista.id, fila]);
  const [itens, aplicar] = useOptimistic(base, reduzir);
  const [, startTransition] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [verFeitos, setVerFeitos] = useState(true);
  const [renomeando, setRenomeando] = useState(false);

  const t = totaisRev(itens, hoje);
  const { pendentes, feitos } = ordenarRev(itens);

  const executar: Executar = (acao, chamada, depois) => {
    if (typeof chamada === "function" && estaOffline()) {
      setErro("Sem internet: isso precisa de conexão. Marcar, adicionar e editar itens funciona offline.");
      return;
    }
    startTransition(async () => {
      if (acao) aplicar(acao);
      let r: Resultado;
      if (typeof chamada === "function") {
        try {
          r = await chamada();
        } catch (e) {
          r = { ok: false, erro: ehErroDeRede(e) ? "Sem conexão. Tente de novo." : "Algo deu errado. Recarregue a página." };
        }
      } else {
        const [chave, args] = chamada;
        r = await chamarOuEnfileirar({ escopo: "rev", listaId: lista.id, chave, args, acao, tmpId: acao?.tipo === "add" ? acao.item.id : undefined });
      }
      setErro(r.ok ? null : r.erro);
      depois?.(r);
    });
  };

  return (
    <section className="min-w-0">
      <div className="mb-3 flex items-start gap-2">
        {renomeando ? (
          <RenomearLista
            nome={lista.nome}
            onCancelar={() => setRenomeando(false)}
            onSalvar={(nome) => executar(null, () => renomearLista(lista.id, nome), (r) => r.ok && setRenomeando(false))}
          />
        ) : (
          <button type="button" onClick={() => setRenomeando(true)} className="min-w-0 flex-1 text-left" title="Clique para renomear">
            <h1 className="truncate text-2xl font-bold text-emerald-700 lg:text-3xl dark:text-emerald-400">{lista.nome}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.proxima ? `Próxima: ${t.proxima.nome} · ${textoPrazo(t.proxima, hoje)}` : "Nenhuma revisão agendada"}
            </p>
          </button>
        )}
        <Menu
          itens={[
            ["✎ Renomear lista", () => setRenomeando(true)],
            [
              "⧉ Duplicar (próximo ciclo)",
              () => {
                const nome = prompt("Nome da nova lista (itens vêm desmarcados e sem data):", `${lista.nome} (próximo)`);
                if (nome?.trim()) executar(null, () => duplicarLista(lista.id, nome), (r) => r.ok && r.id && router.push(`${BASE}?lista=${r.id}`));
              },
            ],
            [
              "🧹 Limpar feitos",
              () => feitos.length && confirm(`Remover os ${feitos.length} item(ns) feito(s)?`) && executar({ tipo: "limparFeitos" }, ["rev.limparFeitos", [lista.id]]),
            ],
            [
              "🗑 Excluir lista",
              () =>
                confirm(`Excluir a lista "${lista.nome}" e todos os itens? Não dá para desfazer.`) &&
                executar(null, () => excluirLista(lista.id), (r) => r.ok && router.push(BASE)),
              true,
            ],
          ]}
        />
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Total rotulo="Feitos" valor={`${t.feitos}/${t.total}`} tom="ok" />
        <Total rotulo="Atrasados" valor={String(t.atrasados)} tom={t.atrasados ? "ruim" : undefined} />
        <Total rotulo="Próximos 30 dias" valor={String(t.proximos)} />
        <Total rotulo="Sem data" valor={String(t.semData)} tom={t.semData ? "aviso" : undefined} />
      </div>
      {t.total > 0 && (
        <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(t.feitos / t.total) * 100}%` }} />
        </div>
      )}

      {erro && <p className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">{erro}</p>}

      <NovoItem
        hoje={hoje}
        onAdicionar={(texto, limpar) => {
          const { nome, data } = separarNomeData(texto, hoje);
          const temp: ItemRev = { id: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, lista_id: lista.id, nome, data, obs: null, feito: false, importante: false, posicao: 1e9 };
          executar({ tipo: "add", item: temp }, ["rev.adicionarItem", [lista.id, texto]], (r) => r.ok && limpar());
        }}
      />

      {pendentes.length === 0 && feitos.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Nada aqui ainda. Digite acima, por exemplo <b>Cardiologista 15/03</b>, e aperte Enter.
        </p>
      ) : (
        <ul className="mt-2 space-y-1">
          {pendentes.map((i) => (
            <Linha key={i.id} item={i} hoje={hoje} executar={executar} />
          ))}
        </ul>
      )}

      {feitos.length > 0 && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setVerFeitos((v) => !v)}
            className="mb-1 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-expanded={verFeitos}
          >
            <span className={`text-xs transition ${verFeitos ? "rotate-90" : ""}`} aria-hidden>
              ▶
            </span>
            Feitos {feitos.length}
          </button>
          {verFeitos && (
            <ul className="space-y-1">
              {feitos.map((i) => (
                <Linha key={i.id} item={i} hoje={hoje} executar={executar} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function Total({ rotulo, valor, tom }: { rotulo: string; valor: string; tom?: "ok" | "ruim" | "aviso" }) {
  const cor = tom === "ok" ? "text-emerald-600 dark:text-emerald-400" : tom === "ruim" ? "text-red-600 dark:text-red-400" : tom === "aviso" ? "text-amber-600 dark:text-amber-400" : "";
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{rotulo}</p>
      <p className={`text-base font-bold tabular-nums ${cor}`}>{valor}</p>
    </div>
  );
}

function NovoItem({ hoje, onAdicionar }: { hoje: string; onAdicionar: (texto: string, limpar: () => void) => void }) {
  const [texto, setTexto] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const previa = texto.trim() ? separarNomeData(texto, hoje) : null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!texto.trim()) return;
        onAdicionar(texto, () => ref.current?.focus());
        setTexto("");
      }}
      className="rounded-lg bg-slate-100 dark:bg-slate-800/70"
    >
      <div className="flex items-center gap-3 px-3">
        <span className="text-lg leading-none text-emerald-600 dark:text-emerald-400" aria-hidden>
          ＋
        </span>
        <input
          ref={ref}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={140}
          placeholder="Adicionar consulta ou exame (ex.: Dentista 20/01)"
          aria-label="Adicionar consulta ou exame: nome e data"
          className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-emerald-600 lg:text-sm dark:placeholder:text-emerald-400"
        />
        {previa && <span className="shrink-0 text-xs tabular-nums text-slate-500 dark:text-slate-400">{previa.data ? `📅 ${fmtData(previa.data, hoje)}` : "sem data"} ↵</span>}
      </div>
    </form>
  );
}

function Linha({ item, hoje, executar }: { item: ItemRev; hoje: string; executar: Executar }) {
  const [editando, setEditando] = useState(false);
  const naoEnviado = item.id.startsWith("tmp-");
  const temp = naoEnviado && !filaAtual().some((o) => o.tmpId === item.id);
  const sit = situacao(item, hoje);

  if (editando) {
    return (
      <li>
        <Edicao
          item={item}
          onCancelar={() => setEditando(false)}
          onSalvar={(nome, data, obs) => {
            setEditando(false);
            executar({ tipo: "editar", id: item.id, nome, data, obs }, ["rev.editarItem", [item.id, nome, data, obs]]);
          }}
          onExcluir={() => {
            setEditando(false);
            executar({ tipo: "excluir", id: item.id }, ["rev.excluirItem", [item.id]]);
          }}
        />
      </li>
    );
  }

  return (
    <li className={`flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 shadow-[0_1px_0_rgba(0,0,0,0.04)] transition hover:bg-slate-50 dark:bg-slate-800/60 dark:hover:bg-slate-800 ${naoEnviado ? "opacity-60" : ""}`} title={naoEnviado && !temp ? "Salvo no aparelho: sobe quando a internet voltar" : undefined}>
      <button
        type="button"
        disabled={temp}
        onClick={() => executar({ tipo: "feito", id: item.id, v: !item.feito }, ["rev.marcarFeito", [item.id, !item.feito]])}
        aria-label={item.feito ? `Desmarcar ${item.nome}` : `Marcar ${item.nome} como feito`}
        aria-pressed={item.feito}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold transition active:scale-90 ${
          item.feito ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-400 text-transparent hover:border-emerald-500 hover:text-emerald-500 dark:border-slate-500"
        }`}
      >
        ✓
      </button>
      <button type="button" disabled={temp} onClick={() => setEditando(true)} className="min-w-0 flex-1 text-left" title="Clique para editar data e observação">
        <span className="flex items-baseline gap-2">
          <span className={`truncate text-sm ${item.feito ? "text-slate-400 line-through" : ""}`}>{item.nome}</span>
          {item.data ? (
            <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-xs tabular-nums ${COR_SITUACAO[sit]}`}>
              {sit === "feito" ? "" : "📅 "}
              {textoPrazo(item, hoje)}
            </span>
          ) : (
            !item.feito && <span className="ml-auto shrink-0 text-xs text-amber-600 dark:text-amber-400">agendar</span>
          )}
        </span>
        {item.obs && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{item.obs}</span>}
      </button>
      <button
        type="button"
        disabled={temp}
        onClick={() => executar({ tipo: "importante", id: item.id, v: !item.importante }, ["rev.marcarImportante", [item.id, !item.importante]])}
        aria-label={item.importante ? "Tirar destaque" : "Destacar"}
        aria-pressed={item.importante}
        className={`shrink-0 text-lg leading-none transition active:scale-90 ${item.importante ? "text-emerald-600 dark:text-emerald-400" : "text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400"}`}
      >
        {item.importante ? "★" : "☆"}
      </button>
    </li>
  );
}

function Edicao({
  item,
  onSalvar,
  onCancelar,
  onExcluir,
}: {
  item: ItemRev;
  onSalvar: (nome: string, data: string | null, obs: string | null) => void;
  onCancelar: () => void;
  onExcluir: () => void;
}) {
  const [nome, setNome] = useState(item.nome);
  const [data, setData] = useState(item.data ?? "");
  const [obs, setObs] = useState(item.obs ?? "");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.select(), []);
  const campo = "rounded-md border border-slate-300 bg-transparent px-2 py-1.5 text-base outline-none focus:border-emerald-500 lg:text-sm dark:border-slate-700";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (nome.trim()) onSalvar(nome.trim(), data || null, obs.trim() || null);
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancelar()}
      className="space-y-2 rounded-lg border border-emerald-300 bg-white px-2 py-2 dark:border-emerald-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap gap-2">
        <input ref={ref} value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} aria-label="Consulta ou exame" className={`${campo} min-w-0 flex-1 basis-40`} />
        <input type="date" value={data} onChange={(e) => setData(e.target.value)} aria-label="Data agendada" className={`${campo} w-40`} />
      </div>
      <input value={obs} onChange={(e) => setObs(e.target.value)} maxLength={200} placeholder="Observação (médico, local, horário, preparo...)" aria-label="Observação" className={`${campo} w-full`} />
      <div className="flex gap-1">
        <button type="submit" disabled={!nome.trim()} className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">
          Salvar
        </button>
        <button type="button" onClick={onCancelar} className="rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
          Cancelar
        </button>
        {data && (
          <button type="button" onClick={() => setData("")} className="rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
            Tirar data
          </button>
        )}
        <button
          type="button"
          onClick={() => confirm(`Excluir "${item.nome}"?`) && onExcluir()}
          className="ml-auto rounded-md px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
          aria-label="Excluir"
          title="Excluir"
        >
          🗑
        </button>
      </div>
    </form>
  );
}

function RenomearLista({ nome: inicial, onSalvar, onCancelar }: { nome: string; onSalvar: (nome: string) => void; onCancelar: () => void }) {
  const [nome, setNome] = useState(inicial);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (nome.trim()) onSalvar(nome.trim());
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancelar()}
      className="flex min-w-0 flex-1 gap-2"
    >
      <input
        autoFocus
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        maxLength={80}
        aria-label="Nome da lista"
        className="min-w-0 flex-1 rounded-md border border-slate-300 bg-transparent px-2 py-1.5 text-base font-semibold outline-none focus:border-emerald-500 dark:border-slate-700"
      />
      <button type="submit" className="rounded-md bg-emerald-600 px-3 text-sm font-medium text-white hover:bg-emerald-700">
        Salvar
      </button>
      <button type="button" onClick={onCancelar} className="rounded-md px-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
        Cancelar
      </button>
    </form>
  );
}

function Menu({ itens }: { itens: [string, () => unknown, boolean?][] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  return (
    <details ref={ref} className="relative shrink-0">
      <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg text-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800" aria-label="Mais opções da lista">
        ⋯
      </summary>
      <div className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
        {itens.map(([rotulo, f, perigo]) => (
          <button
            key={rotulo}
            type="button"
            className={`block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800 ${perigo ? "text-red-600 dark:text-red-400" : ""}`}
            onClick={() => {
              ref.current?.removeAttribute("open");
              f();
            }}
          >
            {rotulo}
          </button>
        ))}
      </div>
    </details>
  );
}
