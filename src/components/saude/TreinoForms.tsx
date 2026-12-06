"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  adicionarExercicio,
  criarTreino,
  editarItem,
  editarTreino,
  registrarCarga,
} from "@/app/(app)/treinos/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, btnPrimaryCls, btnSecondaryCls, inputCls } from "@/components/ui";
import { selectCls } from "@/components/agenda/ui";
import type { TreinoItem } from "@/lib/saude/treinos";

const miniCls = "w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-base lg:text-sm dark:border-slate-700 dark:bg-slate-900";

export function NovoTreinoForm() {
  const [state, action] = useActionState(criarTreino, null);
  return (
    <form action={action} className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label htmlFor="nt-nome">Nome</Label>
          <input id="nt-nome" name="nome" required maxLength={60} placeholder="Ex.: D — Ombro e abdômen" className={inputCls} />
        </div>
        <div>
          <Label htmlFor="nt-foco">Foco (opcional)</Label>
          <input id="nt-foco" name="foco" maxLength={120} placeholder="Ex.: Ombros" className={inputCls} />
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="Criando...">＋ Criar treino</SubmitButton>
    </form>
  );
}

export function EditarTreinoForm({ id, nome, foco }: { id: string; nome: string; foco: string | null }) {
  const [state, action] = useActionState(editarTreino, null);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label htmlFor={`et-nome-${id}`}>Nome</Label>
          <input id={`et-nome-${id}`} name="nome" required maxLength={60} defaultValue={nome} className={inputCls} />
        </div>
        <div>
          <Label htmlFor={`et-foco-${id}`}>Foco</Label>
          <input id={`et-foco-${id}`} name="foco" maxLength={120} defaultValue={foco ?? ""} className={inputCls} />
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton className={btnSecondaryCls}>Salvar</SubmitButton>
    </form>
  );
}

/** Escolhe o treino e adiciona o exercício do catálogo. */
export function AdicionarAoTreino({
  exercicio,
  treinos,
  tempo = false,
  compacto = false,
}: {
  exercicio: string;
  treinos: { id: string; nome: string }[];
  tempo?: boolean;
  compacto?: boolean;
}) {
  const [state, action] = useActionState(adicionarExercicio, null);
  if (treinos.length === 0) {
    return <p className="text-xs text-slate-500 dark:text-slate-400">Crie um treino (ou use um recomendado) para adicionar exercícios.</p>;
  }
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="exercicio" value={exercicio} />
      <div className={compacto ? "flex gap-2" : "grid gap-2 sm:grid-cols-[1fr_80px_110px]"}>
        <select name="treino_id" aria-label="Treino" className={selectCls} defaultValue={treinos[0].id}>
          {treinos.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nome}
            </option>
          ))}
        </select>
        {!compacto && (
          <>
            <input name="series" type="number" min={1} max={10} defaultValue={tempo ? 1 : 3} aria-label="Séries" title="Séries" className={inputCls} />
            <input name="reps" maxLength={20} defaultValue={tempo ? "20 min" : "8-12"} aria-label="Repetições" title="Repetições (ex.: 8-12)" className={inputCls} />
          </>
        )}
        {compacto && <SubmitButton className={`${btnPrimaryCls} !w-auto shrink-0`} pendingText="...">＋ Adicionar</SubmitButton>}
      </div>
      {!compacto && <SubmitButton pendingText="Adicionando...">＋ Adicionar ao treino</SubmitButton>}
      <FormMessage state={state} />
    </form>
  );
}

/** Edita séries, repetições, descanso, carga atual e observação de um exercício do treino. */
export function EditarItemForm({ item }: { item: TreinoItem }) {
  const [state, action] = useActionState(editarItem, null);
  const k = item.id;
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={item.id} />
      <div className="grid grid-cols-4 gap-2">
        <div>
          <label htmlFor={`s-${k}`} className="text-[11px] text-slate-500">Séries</label>
          <input id={`s-${k}`} name="series" type="number" min={1} max={10} defaultValue={item.series} className={miniCls} />
        </div>
        <div>
          <label htmlFor={`r-${k}`} className="text-[11px] text-slate-500">Reps</label>
          <input id={`r-${k}`} name="reps" maxLength={20} defaultValue={item.reps} className={miniCls} />
        </div>
        <div>
          <label htmlFor={`d-${k}`} className="text-[11px] text-slate-500">Descanso (s)</label>
          <input id={`d-${k}`} name="descanso_seg" type="number" min={0} max={600} step={15} defaultValue={item.descanso_seg} className={miniCls} />
        </div>
        <div>
          <label htmlFor={`c-${k}`} className="text-[11px] text-slate-500">Carga (kg)</label>
          <input id={`c-${k}`} name="carga_kg" inputMode="decimal" defaultValue={item.carga_kg ?? ""} placeholder="—" className={miniCls} />
        </div>
      </div>
      <input name="obs" maxLength={200} defaultValue={item.obs ?? ""} placeholder="Observação (ex.: banco no furo 4)" aria-label="Observação" className={miniCls} />
      <div className="flex items-center gap-2">
        <SubmitButton className={`${btnSecondaryCls} !min-h-8 px-3`}>Salvar ajustes</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

/** Registra a carga feita (data, kg, reps, séries). */
export function RegistrarCargaForm({
  exercicio,
  itemId,
  hoje,
  cargaSugerida,
  series = 3,
}: {
  exercicio: string;
  itemId?: string;
  hoje: string;
  cargaSugerida?: number | null;
  series?: number;
}) {
  const [state, action] = useActionState(registrarCarga, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.querySelector<HTMLInputElement>("input[name=reps]")?.select();
  }, [state]);
  const k = itemId ?? exercicio;
  return (
    <form ref={ref} action={action} className="space-y-2">
      <input type="hidden" name="exercicio" value={exercicio} />
      {itemId && <input type="hidden" name="item_id" value={itemId} />}
      <div className="grid grid-cols-[1fr_1fr_1fr_1.4fr] gap-2">
        <div>
          <label htmlFor={`rc-c-${k}`} className="text-[11px] text-slate-500">Carga (kg)</label>
          <input id={`rc-c-${k}`} name="carga_kg" inputMode="decimal" required defaultValue={cargaSugerida ?? ""} className={miniCls} />
        </div>
        <div>
          <label htmlFor={`rc-r-${k}`} className="text-[11px] text-slate-500">Reps</label>
          <input id={`rc-r-${k}`} name="reps" type="number" min={1} max={100} required className={miniCls} />
        </div>
        <div>
          <label htmlFor={`rc-s-${k}`} className="text-[11px] text-slate-500">Séries</label>
          <input id={`rc-s-${k}`} name="series" type="number" min={1} max={20} defaultValue={series} className={miniCls} />
        </div>
        <div>
          <label htmlFor={`rc-d-${k}`} className="text-[11px] text-slate-500">Data</label>
          <input id={`rc-d-${k}`} name="data" type="date" required defaultValue={hoje} className={miniCls} />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <SubmitButton className={`${btnPrimaryCls} !w-auto !min-h-8 px-3`} pendingText="Salvando...">
          ✓ Registrar carga
        </SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
