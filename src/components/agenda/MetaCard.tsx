"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  adicionarSubmeta,
  alternarMeta,
  alternarSubmeta,
  criarMeta,
  excluirMeta,
  excluirSubmeta,
  salvarMeta,
  salvarSubmeta,
} from "@/app/(app)/agenda/metas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, ProgressBar, btnDangerCls, btnSecondaryCls, inputCls } from "@/components/ui";
import { Badge, selectCls, type Tom } from "./ui";
import { CATEGORIAS_META, type Meta, type Submeta } from "@/lib/agenda/types";

export type SeloView = { texto: string; tom: Tom } | null;

function Caixa({ marcada, rotulo, desabilitada }: { marcada: boolean; rotulo: string; desabilitada?: boolean }) {
  return (
    <button
      type="submit"
      disabled={desabilitada}
      aria-label={rotulo}
      aria-pressed={marcada}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 text-lg transition active:scale-95 disabled:opacity-50 ${
        marcada ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
      }`}
    >
      {marcada ? "✓" : ""}
    </button>
  );
}

export function NovaMetaForm() {
  const [state, action] = useActionState(criarMeta, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-3">
      <div>
        <Label htmlFor="nm-titulo">Nova meta</Label>
        <input id="nm-titulo" name="titulo" type="text" required maxLength={200} placeholder="Ex.: Juntar a reserva de emergência" className={inputCls} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="nm-cat">Categoria</Label>
          <select id="nm-cat" name="categoria" defaultValue="Pessoal" className={selectCls}>
            {CATEGORIAS_META.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="nm-prazo">Prazo (opcional)</Label>
          <input id="nm-prazo" name="prazo" type="date" className={inputCls} />
        </div>
      </div>
      <div>
        <Label htmlFor="nm-subs">Submetas (uma por linha, opcional)</Label>
        <textarea id="nm-subs" name="submetas" rows={3} placeholder={"Abrir conta de investimento\nGuardar R$ 500 por mês"} className={inputCls} />
      </div>
      <SubmitButton pendingText="Adicionando...">Adicionar meta</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

function SubmetaItem({ sub, selo }: { sub: Submeta; selo: SeloView }) {
  const [editando, setEditando] = useState(false);
  const [state, action] = useActionState(salvarSubmeta, null);
  useEffect(() => {
    if (state?.ok) setEditando(false);
  }, [state]);

  if (editando) {
    return (
      <li className="space-y-2 rounded-xl border border-emerald-300 p-3 dark:border-emerald-800">
        <form action={action} className="space-y-2">
          <input type="hidden" name="id" value={sub.id} />
          <div>
            <Label htmlFor={`ss-t-${sub.id}`}>Submeta</Label>
            <input id={`ss-t-${sub.id}`} name="titulo" type="text" required maxLength={200} defaultValue={sub.titulo} className={inputCls} />
          </div>
          <div>
            <Label htmlFor={`ss-p-${sub.id}`}>Prazo (opcional)</Label>
            <input id={`ss-p-${sub.id}`} name="prazo" type="date" defaultValue={sub.prazo ?? ""} className={inputCls} />
          </div>
          <SubmitButton>Salvar</SubmitButton>
          <FormMessage state={state} />
        </form>
        <button type="button" onClick={() => setEditando(false)} className={`${btnSecondaryCls} w-full`}>
          Cancelar
        </button>
      </li>
    );
  }

  return (
    <li className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
      <div className="flex items-center gap-2">
        <form action={alternarSubmeta}>
          <input type="hidden" name="id" value={sub.id} />
          <input type="hidden" name="concluida" value={String(!sub.concluida)} />
          <Caixa marcada={sub.concluida} rotulo={sub.concluida ? "Marcar submeta como pendente" : "Marcar submeta como feita"} />
        </form>
        <div className="min-w-0 flex-1">
          <p className={`text-sm leading-snug ${sub.concluida ? "text-slate-400 line-through" : ""}`}>{sub.titulo}</p>
          {selo && (
            <span className="mt-0.5 inline-block">
              <Badge tom={selo.tom}>{selo.texto}</Badge>
            </span>
          )}
        </div>
        <button type="button" onClick={() => setEditando(true)} className="h-11 shrink-0 rounded-xl px-3 text-sm text-slate-600 dark:text-slate-300" aria-label="Editar submeta">
          ✏️
        </button>
        <form
          action={excluirSubmeta}
          onSubmit={(e) => {
            if (!confirm("Excluir esta submeta?")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={sub.id} />
          <button type="submit" className="h-11 shrink-0 rounded-xl px-3 text-sm" aria-label="Excluir submeta">
            🗑️
          </button>
        </form>
      </div>
    </li>
  );
}

function NovaSubmeta({ metaId }: { metaId: string }) {
  const [state, action] = useActionState(adicionarSubmeta, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-2">
      <input type="hidden" name="meta_id" value={metaId} />
      <div className="flex gap-2">
        <input name="titulo" type="text" required maxLength={200} placeholder="Nova submeta" aria-label="Nova submeta" className={inputCls} />
        <SubmitButton className={`${btnSecondaryCls} shrink-0`} pendingText="...">
          ＋
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}

export function MetaCard({
  meta,
  progresso,
  feita,
  selo,
  selosSub,
}: {
  meta: Meta;
  progresso: number;
  feita: boolean;
  selo: SeloView;
  selosSub: Record<string, SeloView>;
}) {
  const [editando, setEditando] = useState(false);
  const [state, action] = useActionState(salvarMeta, null);
  useEffect(() => {
    if (state?.ok) setEditando(false);
  }, [state]);
  const usaSubs = meta.subs.length > 0;
  const feitas = meta.subs.filter((s) => s.concluida).length;

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <form action={alternarMeta}>
          <input type="hidden" name="id" value={meta.id} />
          <input type="hidden" name="concluida" value={String(!meta.concluida)} />
          <Caixa marcada={feita} desabilitada={usaSubs} rotulo={usaSubs ? "Conclui sozinha quando todas as submetas estiverem feitas" : feita ? "Marcar meta como pendente" : "Marcar meta como concluída"} />
        </form>
        <div className="min-w-0 flex-1">
          <p className={`font-semibold leading-snug ${feita ? "text-slate-400 line-through" : ""}`}>{meta.titulo}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <Badge tom="info">{meta.categoria}</Badge>
            {selo && <Badge tom={selo.tom}>{selo.texto}</Badge>}
          </div>
        </div>
      </div>

      {usaSubs && (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              {feitas}/{meta.subs.length} submetas
            </span>
            <span>{Math.round(progresso * 100)}%</span>
          </div>
          <ProgressBar value={progresso} max={1} />
        </div>
      )}

      {usaSubs && (
        <ul className="mt-3 space-y-1.5">
          {meta.subs.map((s) => (
            <SubmetaItem key={s.id} sub={s} selo={selosSub[s.id] ?? null} />
          ))}
        </ul>
      )}

      <div className="mt-3">
        <NovaSubmeta metaId={meta.id} />
      </div>

      {editando ? (
        <div className="mt-3 space-y-2 rounded-xl border border-emerald-300 p-3 dark:border-emerald-800">
          <form action={action} className="space-y-3">
            <input type="hidden" name="id" value={meta.id} />
            <div>
              <Label htmlFor={`m-t-${meta.id}`}>Título</Label>
              <input id={`m-t-${meta.id}`} name="titulo" type="text" required maxLength={200} defaultValue={meta.titulo} className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor={`m-c-${meta.id}`}>Categoria</Label>
                <select id={`m-c-${meta.id}`} name="categoria" defaultValue={meta.categoria} className={selectCls}>
                  {CATEGORIAS_META.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor={`m-p-${meta.id}`}>Prazo</Label>
                <input id={`m-p-${meta.id}`} name="prazo" type="date" defaultValue={meta.prazo ?? ""} className={inputCls} />
              </div>
            </div>
            <SubmitButton>Salvar meta</SubmitButton>
            <FormMessage state={state} />
          </form>
          <button type="button" onClick={() => setEditando(false)} className={`${btnSecondaryCls} w-full`}>
            Cancelar
          </button>
        </div>
      ) : (
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={() => setEditando(true)} className={`${btnSecondaryCls} min-h-11 flex-1 py-2`}>
            Editar meta
          </button>
          <form
            action={excluirMeta}
            className="flex-1"
            onSubmit={(e) => {
              if (!confirm("Excluir esta meta e suas submetas?")) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={meta.id} />
            <SubmitButton className={`${btnDangerCls} min-h-11 w-full py-2`} pendingText="Excluindo...">
              Excluir
            </SubmitButton>
          </form>
        </div>
      )}
    </li>
  );
}
