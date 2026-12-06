"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { adicionarBloco, copiarDia, deslocarHorarios, excluirBloco, salvarBloco } from "@/app/(app)/agenda/rotina/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, btnDangerCls, btnSecondaryCls, inputCls } from "@/components/ui";
import { Badge, chipCls, selectCls } from "./ui";
import { CATEGORIAS_ROTINA, CORES_ROTINA, DIAS_CURTO, DIAS_SEMANA, type BlocoRotina } from "@/lib/agenda/types";

function CamposBloco({ bloco }: { bloco?: BlocoRotina }) {
  const sufixo = bloco?.id ?? "novo";
  return (
    <>
      {bloco && <input type="hidden" name="id" value={bloco.id} />}
      <div>
        <Label htmlFor={`b-titulo-${sufixo}`}>Atividade</Label>
        <input
          id={`b-titulo-${sufixo}`}
          name="titulo"
          type="text"
          required
          maxLength={100}
          placeholder="Ex.: Academia, Estudar, Reunião do CIC"
          defaultValue={bloco?.titulo ?? ""}
          className={inputCls}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={`b-inicio-${sufixo}`}>Início</Label>
          <input id={`b-inicio-${sufixo}`} name="inicio" type="time" step={900} required defaultValue={bloco?.inicio ?? "07:30"} className={inputCls} />
        </div>
        <div>
          <Label htmlFor={`b-fim-${sufixo}`}>Fim</Label>
          <input id={`b-fim-${sufixo}`} name="fim" type="time" step={900} required defaultValue={bloco?.fim ?? "08:30"} className={inputCls} />
        </div>
      </div>
      <div>
        <Label htmlFor={`b-cat-${sufixo}`}>Categoria</Label>
        <select id={`b-cat-${sufixo}`} name="categoria" defaultValue={bloco?.categoria ?? "Trabalho"} className={selectCls}>
          {CATEGORIAS_ROTINA.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

function SeletorDias({ nome, padrao, legenda }: { nome: string; padrao: number[]; legenda: string }) {
  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{legenda}</legend>
      <div className="flex flex-wrap gap-2">
        {DIAS_CURTO.map((d, i) => (
          <label key={d} className={chipCls}>
            <input type="checkbox" name={nome} value={i} defaultChecked={padrao.includes(i)} className="h-4 w-4 accent-emerald-600" />
            {d}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function NovoBlocoForm({ diaPadrao }: { diaPadrao: number }) {
  const [state, action] = useActionState(adicionarBloco, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-3">
      <CamposBloco />
      <SeletorDias nome="dias" padrao={[diaPadrao]} legenda="Dias da semana (o mesmo horário é criado em cada dia marcado)" />
      <SubmitButton pendingText="Adicionando...">Adicionar à rotina</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function BlocoItem({ bloco, emConflito }: { bloco: BlocoRotina; emConflito: boolean }) {
  const [editando, setEditando] = useState(false);
  const [state, action] = useActionState(salvarBloco, null);
  useEffect(() => {
    if (state?.ok) setEditando(false);
  }, [state]);

  if (editando) {
    return (
      <li className="rounded-xl border border-emerald-300 p-3 dark:border-emerald-800">
        <form action={action} className="space-y-3">
          <CamposBloco bloco={bloco} />
          <div>
            <Label htmlFor={`b-dia-${bloco.id}`}>Dia</Label>
            <select id={`b-dia-${bloco.id}`} name="dia" defaultValue={bloco.dia} className={selectCls}>
              {DIAS_SEMANA.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton>Salvar</SubmitButton>
          <FormMessage state={state} />
        </form>
        <button type="button" onClick={() => setEditando(false)} className={`${btnSecondaryCls} mt-2 w-full`}>
          Cancelar
        </button>
      </li>
    );
  }

  return (
    <li className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60" style={{ borderLeft: `6px solid ${CORES_ROTINA[bloco.categoria]}` }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium leading-snug">{bloco.titulo}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {bloco.inicio}–{bloco.fim} · {bloco.categoria}
          </p>
        </div>
        {emConflito && <Badge tom="warn">⚠️ conflito</Badge>}
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => setEditando(true)} className={`${btnSecondaryCls} min-h-11 flex-1 py-2`}>
          Editar
        </button>
        <form
          action={excluirBloco}
          className="flex-1"
          onSubmit={(e) => {
            if (!confirm("Excluir esta atividade?")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={bloco.id} />
          <SubmitButton className={`${btnDangerCls} min-h-11 w-full py-2`} pendingText="Excluindo...">
            Excluir
          </SubmitButton>
        </form>
      </div>
    </li>
  );
}

/** Edições em lote: copiar um dia para outros e deslocar horários. */
export function FerramentasRotina({ diaAtual }: { diaAtual: number }) {
  const [copia, copiaAction] = useActionState(copiarDia, null);
  const [desloc, deslocAction] = useActionState(deslocarHorarios, null);
  return (
    <div className="space-y-4">
      <form
        action={copiaAction}
        className="space-y-3"
        onSubmit={(e) => {
          const modo = new FormData(e.currentTarget).get("modo");
          if (modo === "substituir" && !confirm("Substituir apaga o que já existe nos dias de destino (depois de copiar). Continuar?")) e.preventDefault();
        }}
      >
        <p className="text-sm font-semibold">📋 Copiar um dia</p>
        <div>
          <Label htmlFor="cp-origem">Copiar o dia</Label>
          <select id="cp-origem" name="origem" defaultValue={diaAtual} className={selectCls}>
            {DIAS_SEMANA.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </div>
        <SeletorDias nome="destinos" padrao={[]} legenda="Para os dias" />
        <div>
          <Label htmlFor="cp-modo">Nos dias de destino</Label>
          <select id="cp-modo" name="modo" defaultValue="somar" className={selectCls}>
            <option value="somar">Somar ao que já existe</option>
            <option value="substituir">Substituir o que já existe</option>
          </select>
        </div>
        <SubmitButton className={`${btnSecondaryCls} w-full`} pendingText="Copiando...">
          Copiar
        </SubmitButton>
        <FormMessage state={copia} />
      </form>

      <hr className="border-slate-200 dark:border-slate-800" />

      <form action={deslocAction} className="space-y-3">
        <p className="text-sm font-semibold">⏱ Deslocar horários</p>
        <SeletorDias nome="dias" padrao={[0, 1, 2, 3, 4, 5, 6]} legenda="Dias" />
        <div>
          <Label htmlFor="ds-min">Minutos (negativo adianta)</Label>
          <input id="ds-min" name="minutos" type="number" inputMode="numeric" min={-240} max={240} step={15} defaultValue={30} required className={inputCls} />
        </div>
        <SubmitButton className={`${btnSecondaryCls} w-full`} pendingText="Deslocando...">
          Deslocar todos os horários
        </SubmitButton>
        <FormMessage state={desloc} />
      </form>
    </div>
  );
}
