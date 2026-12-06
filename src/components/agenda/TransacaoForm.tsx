"use client";

import { useActionState, useState } from "react";
import { salvarTransacao } from "@/app/(app)/agenda/financas/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, inputCls } from "@/components/ui";
import { selectCls } from "./ui";
import { toInputDecimal } from "@/lib/format";
import type { Transacao, TipoTransacao } from "@/lib/agenda/types";

export type CategoriaOpcao = { nome: string; subcategorias: string[] };

export function TransacaoForm({
  tipo,
  transacao,
  categorias,
  receitas,
  hoje,
}: {
  tipo: TipoTransacao;
  transacao?: Transacao;
  categorias: CategoriaOpcao[];
  /** Descrições das receitas do mês, para vincular despesas. */
  receitas: string[];
  hoje: string;
}) {
  const [state, action] = useActionState(salvarTransacao, null);
  const [categoria, setCategoria] = useState(transacao?.categoria ?? categorias[0]?.nome ?? "");
  const [recorrente, setRecorrente] = useState(transacao?.recorrente ?? false);
  const opcoes = categorias.some((c) => c.nome === categoria) ? categorias : [{ nome: categoria, subcategorias: [] }, ...categorias].filter((c) => c.nome);
  const subs = opcoes.find((c) => c.nome === categoria)?.subcategorias ?? [];
  const receitaAtual = transacao?.receita_associada ?? "";
  const listaReceitas = receitaAtual && !receitas.includes(receitaAtual) ? [receitaAtual, ...receitas] : receitas;

  return (
    <form action={action} className="space-y-3">
      {transacao && <input type="hidden" name="id" value={transacao.id} />}
      <input type="hidden" name="tipo" value={tipo} />

      <div>
        <Label htmlFor="descricao">Descrição</Label>
        <input id="descricao" name="descricao" type="text" required maxLength={120} defaultValue={transacao?.descricao ?? ""} className={inputCls} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="valor">Valor (R$)</Label>
          <input id="valor" name="valor" type="text" inputMode="decimal" required placeholder="0,00" defaultValue={transacao ? toInputDecimal(transacao.valor) : ""} className={inputCls} />
        </div>
        <div>
          <Label htmlFor="data">Data</Label>
          <input id="data" name="data" type="date" required defaultValue={transacao?.data ?? hoje} className={inputCls} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="categoria">Categoria</Label>
          {opcoes.length > 0 ? (
            <select id="categoria" name="categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)} className={selectCls} required>
              {opcoes.map((c) => (
                <option key={c.nome} value={c.nome}>
                  {c.nome}
                </option>
              ))}
            </select>
          ) : (
            <input id="categoria" name="categoria" type="text" required maxLength={60} value={categoria} onChange={(e) => setCategoria(e.target.value)} className={inputCls} />
          )}
        </div>
        <div>
          <Label htmlFor="subcategoria">Subcategoria</Label>
          {subs.length > 0 ? (
            <select id="subcategoria" name="subcategoria" defaultValue={transacao?.subcategoria ?? ""} key={categoria} className={selectCls}>
              <option value="">—</option>
              {subs.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : (
            <input id="subcategoria" name="subcategoria" type="text" maxLength={60} defaultValue={transacao?.subcategoria ?? ""} key={categoria} className={inputCls} />
          )}
        </div>
      </div>

      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="recorrente" checked={recorrente} onChange={(e) => setRecorrente(e.target.checked)} className="h-5 w-5 accent-emerald-600" />
        Recorrente (mensal)
      </label>
      {recorrente && (
        <div>
          <Label htmlFor="data_fim">Repetir até (opcional)</Label>
          <input id="data_fim" name="data_fim" type="date" defaultValue={transacao?.data_fim ?? ""} className={inputCls} />
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Deixe em branco para recorrência sem fim. Editar vale para todos os meses.</p>
        </div>
      )}

      {tipo === "despesa" && listaReceitas.length > 0 && (
        <div>
          <Label htmlFor="receita_associada">🔗 Associar a receita (opcional)</Label>
          <select id="receita_associada" name="receita_associada" defaultValue={receitaAtual} className={selectCls}>
            <option value="">—</option>
            {listaReceitas.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      )}

      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="contracheque" defaultChecked={transacao?.contracheque ?? false} className="h-5 w-5 accent-emerald-600" />
        📋 Vem no contracheque
      </label>

      <SubmitButton>{transacao ? "Salvar alterações" : tipo === "receita" ? "Salvar receita" : "Salvar despesa"}</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
