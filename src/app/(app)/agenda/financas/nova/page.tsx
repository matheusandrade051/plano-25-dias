import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarCategoriasFin, carregarTransacoesDoMes } from "@/lib/agenda/data";
import { categoriasDoTipo, isMesISO, transacoesDoMes } from "@/lib/agenda/financas";
import { Card, PageHeader } from "@/components/ui";
import { TransacaoForm } from "@/components/agenda/TransacaoForm";
import { VoltarLink } from "@/components/agenda/ui";
import type { TipoTransacao } from "@/lib/agenda/types";

export default async function NovaTransacaoPage({ searchParams }: { searchParams: Promise<{ tipo?: string; mes?: string }> }) {
  const busca = await searchParams;
  const tipo: TipoTransacao = busca.tipo === "receita" ? "receita" : "despesa";
  const hoje = todayISO();
  const mes = isMesISO(busca.mes) ? busca.mes : hoje.slice(0, 7);

  const { supabase, user } = await getSession();
  const [cats, { transacoes, pagosNoMes }] = await Promise.all([
    carregarCategoriasFin(supabase, user.id),
    carregarTransacoesDoMes(supabase, user.id, mes),
  ]);
  const receitas = transacoesDoMes(transacoes, mes, pagosNoMes)
    .filter((t) => t.tipo === "receita")
    .map((t) => t.descricao);

  // Data inicial: hoje, ou o dia 1 do mês aberto quando não é o mês atual.
  const dataInicial = mes === hoje.slice(0, 7) ? hoje : `${mes}-01`;

  return (
    <div className="space-y-3">
      <VoltarLink href={`/agenda/financas/mensal?mes=${mes}`}>Finanças</VoltarLink>
      <PageHeader title={tipo === "receita" ? "Nova receita" : "Nova despesa"} />
      <Card>
        <TransacaoForm tipo={tipo} categorias={categoriasDoTipo(cats, tipo)} receitas={[...new Set(receitas)]} hoje={dataInicial} />
      </Card>
    </div>
  );
}
