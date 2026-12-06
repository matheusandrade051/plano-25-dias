"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PontoEvolucao } from "@/lib/saude/treinos";

const dataBR = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Carga usada e 1RM estimado ao longo do tempo. */
export function EvolucaoChart({ pontos }: { pontos: PontoEvolucao[] }) {
  const data = pontos.map((p) => ({ ...p, label: dataBR(p.data) }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.3} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} domain={[(min: number) => Math.max(0, Math.floor(min - 5)), (max: number) => Math.ceil(max + 5)]} width={44} />
          <Tooltip
            formatter={(value, name) => [`${Number(value).toLocaleString("pt-BR")} kg`, String(name)]}
            labelFormatter={(l, payload) => {
              const p = payload?.[0]?.payload as (PontoEvolucao & { label: string }) | undefined;
              return p ? `${l} · ${p.carga} kg × ${p.reps} reps` : String(l);
            }}
            contentStyle={{ borderRadius: 12, fontSize: 13 }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line type="monotone" dataKey="carga" name="Carga" stroke="#059669" strokeWidth={3} dot={{ r: 3 }} />
          <Line type="monotone" dataKey="umRM" name="1RM estimado" stroke="#0ea5e9" strokeDasharray="5 4" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
