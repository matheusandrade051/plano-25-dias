"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import {
  criarLista,
  duplicarLista,
  editarLista,
  excluirLista,
  type Resultado,
} from "@/app/(app)/agenda/financas/listas-actions";
import { aplicarFila, ehErroDeRede, estaOffline, filaAtual, useFila } from "@/lib/offline/fila";
import { chamarOuEnfileirar } from "@/lib/offline/executores";
import { fmtBRL, ordenarItens, parseValorBR, separarNomeValor, totaisLista, type ItemFin, type ListaFin } from "@/lib/agenda/fin-listas";

// ===================== Painel de listas (receitas) =====================

export function PainelListas({ listas, atual }: { listas: ListaFin[]; atual: string | null }) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();
  const previa = texto.trim() ? separarNomeValor(texto) : null;

  function criar(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    if (estaOffline()) return setErro("Sem internet: criar lista precisa de conexão. Dá para mexer nas despesas das listas que já existem.");
    startTransition(async () => {
      const r = await criarLista(texto).catch(() => ({ ok: false as const, erro: "Sem conexão. Tente de novo." }));
      if (r.ok) {
        setTexto("");
        setErro(null);
        router.push(`/agenda/financas?lista=${r.id}`);
      } else setErro(r.erro);
    });
  }

  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900">
      <p className="px-2 pb-1 pt-1 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Listas</p>
      {listas.length === 0 && <p className="px-2 py-3 text-sm text-slate-500 dark:text-slate-400">Crie sua primeira lista abaixo.</p>}
      <ul className="space-y-0.5">
        {listas.map((l) => {
          const t = totaisLista(l);
          const ativa = l.id === atual;
          return (
            <li key={l.id}>
              <Link
                href={`/agenda/financas?lista=${l.id}`}
                aria-current={ativa ? "page" : undefined}
                className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm transition ${
                  ativa ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300" : "hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <span aria-hidden>📋</span>
                <span className="min-w-0 flex-1 truncate font-medium">{l.nome}</span>
                <span className={`shrink-0 text-xs tabular-nums ${t.sobra >= 0 ? "text-slate-500 dark:text-slate-400" : "text-red-600 dark:text-red-400"}`} title="Sobra">
                  {fmtBRL(t.sobra)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <form onSubmit={criar} className="mt-2 border-t border-slate-200 pt-2 dark:border-slate-800">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          disabled={pendente}
          maxLength={100}
          placeholder="＋ Nova lista (ex.: Quinzena Janeiro 1835)"
          aria-label="Nova lista: nome e valor da receita"
          className="w-full rounded-lg bg-transparent px-2 py-2 text-base outline-none placeholder:text-indigo-500 focus:bg-slate-50 lg:text-sm dark:placeholder:text-indigo-400 dark:focus:bg-slate-800"
        />
        {previa && (
          <p className="px-2 pb-1 text-[11px] text-slate-500 dark:text-slate-400">
            {previa.nome} · receita {previa.valor !== null ? fmtBRL(previa.valor) : "R$ 0,00 (dá para pôr depois)"} · Enter para criar
          </p>
        )}
        {erro && <p className="px-2 text-xs text-red-600 dark:text-red-400">{erro}</p>}
      </form>

    </aside>
  );
}

// ===================== Uma lista (estilo To Do) =====================

/** Ação do servidor: função (precisa de internet) ou [chave, args] (pode ir para a fila offline). */
type Chamada = (() => Promise<Resultado>) | [string, unknown[]];

type Acao =
  | { tipo: "pago"; id: string; v: boolean }
  | { tipo: "importante"; id: string; v: boolean }
  | { tipo: "editar"; id: string; nome: string; valor: number }
  | { tipo: "excluir"; id: string }
  | { tipo: "add"; item: ItemFin }
  | { tipo: "limparPagos" };

function reduzir(itens: ItemFin[], a: Acao): ItemFin[] {
  switch (a.tipo) {
    case "pago":
      return itens.map((i) => (i.id === a.id ? { ...i, pago: a.v } : i));
    case "importante":
      return itens.map((i) => (i.id === a.id ? { ...i, importante: a.v } : i));
    case "editar":
      return itens.map((i) => (i.id === a.id ? { ...i, nome: a.nome, valor: a.valor } : i));
    case "excluir":
      return itens.filter((i) => i.id !== a.id);
    case "add":
      return [...itens, a.item];
    case "limparPagos":
      return itens.filter((i) => !i.pago);
  }
}

export function ListaTodo({ lista }: { lista: ListaFin }) {
  const router = useRouter();
  const fila = useFila();
  const base = useMemo(() => aplicarFila(lista.itens, fila, "fin", lista.id, reduzir), [lista.itens, lista.id, fila]);
  const [itens, aplicar] = useOptimistic(base, reduzir);
  const [, startTransition] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [verPagos, setVerPagos] = useState(true);
  const [editandoCabecalho, setEditandoCabecalho] = useState(false);

  const t = totaisLista({ receita: lista.receita, itens });
  const { pendentes, pagos } = ordenarItens(itens);

  /** Aplica na tela na hora e confirma no servidor; se falhar, mostra o erro (a tela volta sozinha). */
  /**
   * Aplica na tela na hora e confirma no servidor. Alteração de item ([chave, args]) funciona offline:
   * vai para a fila do aparelho e sobe quando a internet voltar. Ações da lista inteira precisam de conexão.
   */
  function executar(acao: Acao | null, chamada: Chamada, depois?: (r: Resultado) => void) {
    if (typeof chamada === "function" && estaOffline()) {
      setErro("Sem internet: isso precisa de conexão. Marcar, adicionar e editar despesas funciona offline.");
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
        r = await chamarOuEnfileirar({ escopo: "fin", listaId: lista.id, chave, args, acao, tmpId: acao?.tipo === "add" ? acao.item.id : undefined });
      }
      setErro(r.ok ? null : r.erro);
      depois?.(r);
    });
  }

  return (
    <section className="min-w-0">
      {/* Cabeçalho: nome da lista + menu */}
      <div className="mb-3 flex items-start gap-2">
        {editandoCabecalho ? (
          <CabecalhoEdicao
            lista={lista}
            onCancelar={() => setEditandoCabecalho(false)}
            onSalvar={(nome, receita) =>
              executar(null, () => editarLista(lista.id, nome, receita), (r) => {
                if (r.ok) setEditandoCabecalho(false);
              })
            }
          />
        ) : (
          <button type="button" onClick={() => setEditandoCabecalho(true)} className="min-w-0 flex-1 text-left" title="Clique para editar o nome e a receita">
            <h1 className="truncate text-2xl font-bold text-indigo-600 lg:text-3xl dark:text-indigo-400">{lista.nome}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Receita {fmtBRL(lista.receita)} · clique para editar</p>
          </button>
        )}
        <MenuLista
          onEditar={() => setEditandoCabecalho(true)}
          onDuplicar={() => {
            const nome = prompt("Nome da nova lista (as despesas vêm desmarcadas):", `${lista.nome} (cópia)`);
            if (nome?.trim()) executar(null, () => duplicarLista(lista.id, nome), (r) => r.ok && r.id && router.push(`/agenda/financas?lista=${r.id}`));
          }}
          onLimparPagos={() => {
            if (pagos.length && confirm(`Remover as ${pagos.length} despesa(s) paga(s) desta lista?`)) executar({ tipo: "limparPagos" }, ["fin.limparPagos", [lista.id]]);
          }}
          onExcluir={() => {
            if (confirm(`Excluir a lista "${lista.nome}" e todas as despesas dela? Não dá para desfazer.`))
              executar(null, () => excluirLista(lista.id), (r) => r.ok && router.push("/agenda/financas"));
          }}
        />
      </div>

      {/* Totais */}
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Total rotulo="Receita" valor={t.receita} />
        <Total rotulo={`Despesas (${t.qtdItens})`} valor={t.despesas} />
        <Total rotulo={`Pago (${t.qtdPagos})`} valor={t.pago} tom="ok" />
        <Total rotulo="Sobra" valor={t.sobra} tom={t.sobra >= 0 ? "ok" : "ruim"} destaque />
      </div>
      {t.despesas > 0 && (
        <div className="mb-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, (t.pago / t.despesas) * 100)}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Falta pagar {fmtBRL(t.aPagar)} · em caixa agora {fmtBRL(t.emCaixa)}
          </p>
        </div>
      )}

      {erro && <p className="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200">{erro}</p>}

      {/* Adicionar despesa (no topo, como o To Do) */}
      <NovoItem
        onAdicionar={(texto, limpar) => {
          const { nome, valor } = separarNomeValor(texto);
          const temp: ItemFin = { id: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, lista_id: lista.id, nome, valor: valor ?? 0, pago: false, importante: false, posicao: 1e9 };
          executar({ tipo: "add", item: temp }, ["fin.adicionarItem", [lista.id, texto]], (r) => r.ok && limpar());
        }}
      />

      {/* Pendentes */}
      {pendentes.length === 0 && pagos.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Nenhuma despesa ainda. Digite acima, por exemplo <b>Água 88</b>, e aperte Enter.
        </p>
      ) : (
        <ul className="mt-2 space-y-1">
          {pendentes.map((i) => (
            <LinhaItem key={i.id} item={i} executar={executar} />
          ))}
        </ul>
      )}

      {/* Pagas */}
      {pagos.length > 0 && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setVerPagos((v) => !v)}
            className="mb-1 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-expanded={verPagos}
          >
            <span className={`text-xs transition ${verPagos ? "rotate-90" : ""}`} aria-hidden>
              ▶
            </span>
            Pagas {pagos.length} · {fmtBRL(t.pago)}
          </button>
          {verPagos && (
            <ul className="space-y-1">
              {pagos.map((i) => (
                <LinhaItem key={i.id} item={i} executar={executar} />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function Total({ rotulo, valor, tom, destaque }: { rotulo: string; valor: number; tom?: "ok" | "ruim"; destaque?: boolean }) {
  const cor = tom === "ok" ? "text-emerald-600 dark:text-emerald-400" : tom === "ruim" ? "text-red-600 dark:text-red-400" : "";
  return (
    <div className={`rounded-lg px-3 py-2 ${destaque ? "bg-slate-100 dark:bg-slate-800" : "bg-slate-50 dark:bg-slate-800/50"}`}>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{rotulo}</p>
      <p className={`text-base font-bold tabular-nums ${cor}`}>{fmtBRL(valor)}</p>
    </div>
  );
}

function NovoItem({ onAdicionar }: { onAdicionar: (texto: string, limpar: () => void) => void }) {
  const [texto, setTexto] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const previa = texto.trim() ? separarNomeValor(texto) : null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!texto.trim()) return;
        onAdicionar(texto, () => {
          setTexto("");
          ref.current?.focus();
        });
        setTexto("");
      }}
      className="rounded-lg bg-slate-100 dark:bg-slate-800/70"
    >
      <div className="flex items-center gap-3 px-3">
        <span className="text-lg leading-none text-indigo-500 dark:text-indigo-400" aria-hidden>
          ＋
        </span>
        <input
          ref={ref}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={140}
          placeholder="Adicionar despesa (ex.: Água 88)"
          aria-label="Adicionar despesa: nome e valor"
          className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-indigo-500 lg:text-sm dark:placeholder:text-indigo-400"
        />
        {previa && <span className="shrink-0 text-xs tabular-nums text-slate-500 dark:text-slate-400">{previa.valor !== null ? fmtBRL(previa.valor) : "sem valor"} ↵</span>}
      </div>
    </form>
  );
}

function LinhaItem({ item, executar }: { item: ItemFin; executar: (a: Acao | null, c: Chamada, d?: (r: Resultado) => void) => void }) {
  const [editando, setEditando] = useState(false);
  // Item ainda não enviado: na fila offline dá para mexer; criado agora (online) espera a resposta.
  const naoEnviado = item.id.startsWith("tmp-");
  const temp = naoEnviado && !filaAtual().some((o) => o.tmpId === item.id);

  if (editando) {
    return (
      <li>
        <EdicaoItem
          item={item}
          onCancelar={() => setEditando(false)}
          onSalvar={(nome, valor) => {
            setEditando(false);
            executar({ tipo: "editar", id: item.id, nome, valor }, ["fin.editarItem", [item.id, nome, valor]]);
          }}
          onExcluir={() => {
            setEditando(false);
            executar({ tipo: "excluir", id: item.id }, ["fin.excluirItem", [item.id]]);
          }}
        />
      </li>
    );
  }

  return (
    <li className={`group flex items-center gap-3 rounded-lg bg-white px-3 py-2.5 shadow-[0_1px_0_rgba(0,0,0,0.04)] transition hover:bg-slate-50 dark:bg-slate-800/60 dark:hover:bg-slate-800 ${naoEnviado ? "opacity-60" : ""}`} title={naoEnviado && !temp ? "Salvo no aparelho: sobe quando a internet voltar" : undefined}>
      <button
        type="button"
        disabled={temp}
        onClick={() => executar({ tipo: "pago", id: item.id, v: !item.pago }, ["fin.marcarPago", [item.id, !item.pago]])}
        aria-label={item.pago ? `Desmarcar ${item.nome} como paga` : `Marcar ${item.nome} como paga`}
        aria-pressed={item.pago}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold transition active:scale-90 ${
          item.pago ? "border-indigo-500 bg-indigo-500 text-white" : "border-slate-400 text-transparent hover:border-indigo-500 hover:text-indigo-500 dark:border-slate-500"
        }`}
      >
        ✓
      </button>
      <button type="button" disabled={temp} onClick={() => setEditando(true)} className="flex min-w-0 flex-1 items-baseline gap-2 text-left" title="Clique para editar">
        <span className={`truncate text-sm ${item.pago ? "text-slate-400 line-through" : ""}`}>{item.nome}</span>
        <span className={`ml-auto shrink-0 text-sm tabular-nums ${item.pago ? "text-slate-400 line-through" : "text-slate-600 dark:text-slate-300"}`}>{fmtBRL(item.valor)}</span>
      </button>
      <button
        type="button"
        disabled={temp}
        onClick={() => executar({ tipo: "importante", id: item.id, v: !item.importante }, ["fin.marcarImportante", [item.id, !item.importante]])}
        aria-label={item.importante ? "Tirar destaque" : "Destacar"}
        aria-pressed={item.importante}
        className={`shrink-0 text-lg leading-none transition active:scale-90 ${item.importante ? "text-indigo-500 dark:text-indigo-400" : "text-slate-300 hover:text-slate-500 dark:text-slate-600 dark:hover:text-slate-400"}`}
      >
        {item.importante ? "★" : "☆"}
      </button>
    </li>
  );
}

function EdicaoItem({ item, onSalvar, onCancelar, onExcluir }: { item: ItemFin; onSalvar: (nome: string, valor: number) => void; onCancelar: () => void; onExcluir: () => void }) {
  const [nome, setNome] = useState(item.nome);
  const [valor, setValor] = useState(item.valor ? String(item.valor).replace(".", ",") : "");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.select(), []);
  const v = valor.trim() ? parseValorBR(valor) : 0;
  const valido = nome.trim().length > 0 && v !== null;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valido) onSalvar(nome.trim(), v ?? 0);
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancelar()}
      className="flex flex-wrap items-center gap-2 rounded-lg border border-indigo-300 bg-white px-2 py-2 dark:border-indigo-800 dark:bg-slate-900"
    >
      <input
        ref={ref}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        maxLength={120}
        aria-label="Nome da despesa"
        className="min-w-0 flex-1 basis-40 rounded-md border border-slate-300 bg-transparent px-2 py-1.5 text-base outline-none focus:border-indigo-500 lg:text-sm dark:border-slate-700"
      />
      <input
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        inputMode="decimal"
        placeholder="0,00"
        aria-label="Valor"
        className={`w-28 rounded-md border bg-transparent px-2 py-1.5 text-right text-base tabular-nums outline-none focus:border-indigo-500 lg:text-sm ${v === null ? "border-red-400" : "border-slate-300 dark:border-slate-700"}`}
      />
      <div className="flex gap-1">
        <button type="submit" disabled={!valido} className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
          Salvar
        </button>
        <button type="button" onClick={onCancelar} className="rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
          Cancelar
        </button>
        <button
          type="button"
          onClick={() => confirm(`Excluir "${item.nome}"?`) && onExcluir()}
          className="rounded-md px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
          aria-label="Excluir despesa"
          title="Excluir"
        >
          🗑
        </button>
      </div>
    </form>
  );
}

function CabecalhoEdicao({ lista, onSalvar, onCancelar }: { lista: ListaFin; onSalvar: (nome: string, receita: number) => void; onCancelar: () => void }) {
  const [nome, setNome] = useState(lista.nome);
  const [receita, setReceita] = useState(String(lista.receita).replace(".", ","));
  const v = receita.trim() ? parseValorBR(receita) : 0;
  const valido = nome.trim().length > 0 && v !== null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (valido) onSalvar(nome.trim(), v ?? 0);
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancelar()}
      className="flex min-w-0 flex-1 flex-wrap items-end gap-2"
    >
      <label className="min-w-0 flex-1 basis-48">
        <span className="mb-0.5 block text-[11px] text-slate-500">Nome da lista</span>
        <input
          autoFocus
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={80}
          className="w-full rounded-md border border-slate-300 bg-transparent px-2 py-1.5 text-base font-semibold outline-none focus:border-indigo-500 dark:border-slate-700"
        />
      </label>
      <label className="w-32">
        <span className="mb-0.5 block text-[11px] text-slate-500">Receita</span>
        <input
          value={receita}
          onChange={(e) => setReceita(e.target.value)}
          inputMode="decimal"
          className={`w-full rounded-md border bg-transparent px-2 py-1.5 text-right text-base tabular-nums outline-none focus:border-indigo-500 ${v === null ? "border-red-400" : "border-slate-300 dark:border-slate-700"}`}
        />
      </label>
      <button type="submit" disabled={!valido} className="rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
        Salvar
      </button>
      <button type="button" onClick={onCancelar} className="rounded-md px-2 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
        Cancelar
      </button>
    </form>
  );
}

function MenuLista({ onEditar, onDuplicar, onLimparPagos, onExcluir }: { onEditar: () => void; onDuplicar: () => void; onLimparPagos: () => void; onExcluir: () => void }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const item = "block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800";
  const fechar = (f: () => void) => () => {
    ref.current?.removeAttribute("open");
    f();
  };
  return (
    <details ref={ref} className="relative shrink-0">
      <summary className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg text-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800" aria-label="Mais opções da lista">
        ⋯
      </summary>
      <div className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <button type="button" className={item} onClick={fechar(onEditar)}>
          ✎ Editar nome e receita
        </button>
        <button type="button" className={item} onClick={fechar(onDuplicar)}>
          ⧉ Duplicar (próxima quinzena)
        </button>
        <button type="button" className={item} onClick={fechar(onLimparPagos)}>
          🧹 Limpar pagas
        </button>
        <button type="button" className={`${item} text-red-600 dark:text-red-400`} onClick={fechar(onExcluir)}>
          🗑 Excluir lista
        </button>
      </div>
    </details>
  );
}
