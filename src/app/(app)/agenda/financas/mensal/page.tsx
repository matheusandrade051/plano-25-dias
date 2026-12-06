import Link from "next/link";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarTransacoesDoMes } from "@/lib/agenda/data";
import { agregarPorCategoria, calcularKpis, fmtBRL, isMesISO, mesAnterior, mesLabel, mesSeguinte, transacoesDoMes, vinculosPorReceita } from "@/lib/agenda/financas";
import { Card, PageHeader, btnPrimaryCls, btnPrimarySmCls, btnSecondaryCls, btnSecondarySmCls } from "@/components/ui";
import { CategoriaChart } from "@/components/agenda/CategoriaChart";
import { TransacaoLinha } from "@/components/agenda/TransacaoLinha";
import { AbasLink, Vazio, VoltarLink } from "@/components/agenda/ui";
import type { TransacaoMes } from "@/lib/agenda/types";

export default async function FinancasPage({ searchParams }: { searchParams: Promise<{ mes?: string; aba?: string }> }) {
  const busca = await searchParams;
  const hoje = todayISO();
  const mes = isMesISO(busca.mes) ? busca.mes : hoje.slice(0, 7);
  const aba = busca.aba === "categorias" ? "categorias" : "transacoes";
  const [ano, m] = mes.split("-").map(Number);

  const { supabase, user } = await getSession();
  const { transacoes, pagosNoMes } = await carregarTransacoesDoMes(supabase, user.id, mes);
  const txMes = transacoesDoMes(transacoes, mes, pagosNoMes);
  const kpis = calcularKpis(txMes);
  const porData = (a: TransacaoMes, b: TransacaoMes) => b.data.localeCompare(a.data);

  const receitas = txMes.filter((t) => t.tipo === "receita").sort(porData);
  const despesas = txMes.filter((t) => t.tipo === "despesa").sort(porData);
  // Realizadas: já vencidas e (reais ou projeções pagas). Pendentes/projetadas: o resto.
  const realizadas = despesas.filter((t) => t.data <= hoje && !(t.virtual && !t.pagoNoMes));
  const pendentes = despesas.filter((t) => !realizadas.includes(t));
  const vinculos = vinculosPorReceita(txMes);
  const porCategoria = agregarPorCategoria(txMes);

  const href = (mesAlvo: string) => `/agenda/financas/mensal?mes=${mesAlvo}${aba === "categorias" ? "&aba=categorias" : ""}`;

  const kpi = (rotulo: string, valor: number, destacar?: boolean) => (
    <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <p className="text-xs text-slate-500 dark:text-slate-400">{rotulo}</p>
      <p className={`text-lg font-bold ${destacar ? (valor >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400") : ""}`}>{fmtBRL(valor)}</p>
    </div>
  );

  return (
    <div className="space-y-3">
      <VoltarLink href="/agenda/financas">Listas</VoltarLink>
      <PageHeader
        title="Visão mensal"
        subtitle="Recorrentes, saldo por mês e gráficos por categoria."
        actions={
          <>
            <Link href="/agenda/financas/categorias" className={btnSecondarySmCls}>
              ⚙ Categorias
            </Link>
            <Link href={`/agenda/financas/nova?tipo=receita&mes=${mes}`} className={btnPrimarySmCls}>
              ＋ Receita
            </Link>
            <Link href={`/agenda/financas/nova?tipo=despesa&mes=${mes}`} className={btnPrimarySmCls}>
              ＋ Despesa
            </Link>
          </>
        }
      />

      <div className="flex items-center gap-2 lg:mx-auto lg:max-w-md">
        <Link href={href(mesAnterior(mes))} className={`${btnSecondaryCls} w-14`} aria-label="Mês anterior">
          ←
        </Link>
        <div className="flex-1 text-center">
          <p className="font-semibold">{mesLabel(ano, m)}</p>
          {mes !== hoje.slice(0, 7) && (
            <Link href={href(hoje.slice(0, 7))} className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Voltar para este mês
            </Link>
          )}
        </div>
        <Link href={href(mesSeguinte(mes))} className={`${btnSecondaryCls} w-14`} aria-label="Próximo mês">
          →
        </Link>
      </div>

      <Card>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5 lg:gap-3">
          {kpi("🟢 Receitas", kpis.receitas)}
          {kpi("🔴 Despesas pagas", kpis.despesasPagas)}
          {kpi("💰 Saldo real", kpis.saldoReal, true)}
          {kpi("⏳ Despesas projetadas", kpis.despesasProjetadas)}
          <div className="col-span-2 lg:col-span-1">{kpi("📊 Saldo projetado", kpis.saldoProjetado, true)}</div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <Link href={`/agenda/financas/nova?tipo=receita&mes=${mes}`} className={btnPrimaryCls}>
          ＋ Receita
        </Link>
        <Link href={`/agenda/financas/nova?tipo=despesa&mes=${mes}`} className={btnPrimaryCls}>
          ＋ Despesa
        </Link>
      </div>
      <Link href="/agenda/financas/categorias" className={`${btnSecondaryCls} w-full lg:hidden`}>
        ⚙ Categorias e subcategorias
      </Link>

      <AbasLink
        rotulo="Visões do mês"
        abas={[
          { href: `/agenda/financas/mensal?mes=${mes}`, label: "📋 Transações", ativa: aba === "transacoes" },
          { href: `/agenda/financas/mensal?mes=${mes}&aba=categorias`, label: "📊 Por categoria", ativa: aba === "categorias" },
        ]}
      />

      {aba === "transacoes" ? (
        txMes.length === 0 ? (
          <Vazio icone="💰">Nenhuma transação neste mês. Use os botões acima para adicionar.</Vazio>
        ) : (
          <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
            {receitas.length > 0 && (
              <Card title="🟢 Receitas">
                <ul className="space-y-2">
                  {receitas.map((t) => {
                    const v = vinculos.get(t.descricao);
                    return (
                      <li key={`${t.id}-${t.data}`}>
                        <TransacaoLinha t={t} mes={mes} />
                        {v && (
                          <p className="mt-1 px-2 text-xs text-slate-500 dark:text-slate-400">
                            − {fmtBRL(v.total)} em {v.despesas.length} despesa(s) vinculada(s) · saldo{" "}
                            <b className={v.saldo >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>{fmtBRL(v.saldo)}</b>
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Card>
            )}
            {realizadas.length > 0 && (
              <Card title="🔴 Despesas realizadas">
                <ul className="space-y-2">
                  {realizadas.map((t) => (
                    <li key={`${t.id}-${t.data}`}>
                      <TransacaoLinha t={t} mes={mes} />
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {pendentes.length > 0 && (
              <Card title="⏳ Despesas pendentes / projetadas">
                <ul className="space-y-2">
                  {pendentes.map((t) => (
                    <li key={`${t.id}-${t.data}`}>
                      <TransacaoLinha t={t} mes={mes} />
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
        )
      ) : txMes.length === 0 ? (
        <Vazio icone="📊">Sem dados neste mês para exibir.</Vazio>
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
          {porCategoria.receitas.length > 0 && (
            <Card title="🟢 Receitas por categoria">
              <CategoriaChart dados={porCategoria.receitas} cor="#22c55e" rotulo="Receitas" />
            </Card>
          )}
          {porCategoria.despesas.length > 0 && (
            <Card title="🔴 Despesas por categoria">
              <CategoriaChart dados={porCategoria.despesas} cor="#ef4444" rotulo="Despesas" />
            </Card>
          )}
          <Card title="📋 Resumo por categoria" className="lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500 dark:text-slate-400">
                    <th className="pb-2 pr-2 font-medium">Categoria</th>
                    <th className="pb-2 pr-2 text-right font-medium">Receitas</th>
                    <th className="pb-2 pr-2 text-right font-medium">Despesas</th>
                    <th className="pb-2 text-right font-medium">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {porCategoria.resumo.map((l) => (
                    <tr key={l.categoria} className="border-t border-slate-200 dark:border-slate-800">
                      <td className="py-2 pr-2">{l.categoria}</td>
                      <td className="py-2 pr-2 text-right">{fmtBRL(l.receitas)}</td>
                      <td className="py-2 pr-2 text-right">{fmtBRL(l.despesas)}</td>
                      <td className={`py-2 text-right font-medium ${l.saldo >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>{fmtBRL(l.saldo)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
