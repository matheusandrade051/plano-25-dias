"use client";

import { useActionState, useState } from "react";
import { salvarDemanda } from "@/app/(app)/agenda/demandas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, inputCls } from "@/components/ui";
import { chipCls, selectCls } from "./ui";
import { STATUS_DEMANDA, STATUS_ICONES, STATUS_LABELS, type Colega, type DemandaCompleta, type StatusDemanda } from "@/lib/agenda/types";

export function DemandaForm({
  demanda,
  colegas,
  setores,
  statusInicial = "nao_iniciada",
  hoje,
}: {
  demanda?: DemandaCompleta;
  colegas: Colega[];
  setores: string[];
  statusInicial?: StatusDemanda;
  hoje: string;
}) {
  const [state, action] = useActionState(salvarDemanda, null);
  const [status, setStatus] = useState<StatusDemanda>(demanda?.status ?? statusInicial);
  const [entregaHoje, setEntregaHoje] = useState(!demanda?.entrega_real || demanda.entrega_real === hoje);
  // Nova demanda: já vêm todos selecionados (como no app antigo); desmarque quem não participa.
  const selecionados = new Set(demanda ? demanda.responsaveis : colegas.map((c) => c.id));

  return (
    <form action={action} className="space-y-3">
      {demanda && <input type="hidden" name="id" value={demanda.id} />}
      <div>
        <Label htmlFor="titulo">Demanda</Label>
        <input id="titulo" name="titulo" type="text" maxLength={200} required defaultValue={demanda?.titulo ?? ""} className={inputCls} />
      </div>
      <div>
        <Label htmlFor="descricao">Descrição (opcional)</Label>
        <textarea id="descricao" name="descricao" rows={3} maxLength={2000} defaultValue={demanda?.descricao ?? ""} className={inputCls} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="status">Status</Label>
          <select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value as StatusDemanda)} className={selectCls}>
            {STATUS_DEMANDA.map((s) => (
              <option key={s} value={s}>
                {STATUS_ICONES[s]} {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="prazo">Prazo (obrigatório)</Label>
          <input id="prazo" name="prazo" type="date" required defaultValue={demanda?.prazo ?? ""} className={inputCls} />
        </div>
      </div>

      <div>
        <Label htmlFor="setor">Setor</Label>
        <input id="setor" name="setor" type="text" list="lista-setores" maxLength={60} defaultValue={demanda?.setor ?? setores[0] ?? ""} className={inputCls} />
        <datalist id="lista-setores">
          {setores.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Escolha da lista ou digite um novo: ele fica memorizado.</p>
      </div>

      {status === "concluida" && (
        <div className="space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="entrega_hoje"
              checked={entregaHoje}
              onChange={(e) => setEntregaHoje(e.target.checked)}
              className="h-5 w-5 accent-emerald-600"
            />
            Entrega real = hoje
          </label>
          {!entregaHoje && (
            <div>
              <Label htmlFor="entrega_data">Data da entrega real</Label>
              <input id="entrega_data" name="entrega_data" type="date" max={hoje} defaultValue={demanda?.entrega_real ?? hoje} className={inputCls} />
            </div>
          )}
        </div>
      )}

      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Responsáveis</legend>
        {colegas.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Cadastre colegas em “Colegas” para escolhê-los aqui.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {colegas.map((c) => (
              <label key={c.id} className={chipCls}>
                <input type="checkbox" name="responsaveis" value={c.id} defaultChecked={selecionados.has(c.id)} className="h-4 w-4 accent-emerald-600" />
                {c.nome}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <SubmitButton>{demanda ? "Salvar demanda" : "Criar demanda"}</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
