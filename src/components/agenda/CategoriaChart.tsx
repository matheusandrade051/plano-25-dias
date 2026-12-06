"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fmtBRL } from "@/lib/agenda/financas";

export type PontoCategoria = { categoria: string; valor: number };

/** Barras horizontais por categoria (receitas em verde, despesas em vermelho, como no app antigo). */
export function CategoriaChart({ dados, cor, rotulo }: { dados: PontoCategoria[]; cor: string; rotulo: string }) {
  const altura = Math.max(120, dados.length * 40 + 30);
  return (
    <div className="w-full" style={{ height: altura }} role="img" aria-label={rotulo}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.3} horizontal={false} />
          <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
          <YAxis type="category" dataKey="categoria" width={92} tick={{ fontSize: 11, fill: "#94a3b8" }} />
          <Tooltip formatter={(v) => (typeof v === "number" ? fmtBRL(v) : String(v))} contentStyle={{ borderRadius: 12, fontSize: 13 }} cursor={{ fill: "rgba(148,163,184,0.15)" }} />
          <Bar dataKey="valor" name={rotulo} fill={cor} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
