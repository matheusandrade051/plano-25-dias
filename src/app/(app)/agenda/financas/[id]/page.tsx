import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarCategoriasFin, carregarTransacao, carregarTransacoesDoMes } from "@/lib/agenda/data";
import { categoriasDoTipo, isMesISO, transacoesDoMes } from "@/lib/agenda/financas";
import { idSchema } from "@/lib/agenda/validation";
import { Card, PageHeader, btnDangerCls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { ConfirmForm } from "@/components/agenda/ConfirmForm";
import { TransacaoForm } from "@/components/agenda/TransacaoForm";
import { VoltarLink } from "@/components/agenda/ui";
import { excluirTransacao } from "../actions";

export default async function EditarTransacaoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mes?: string }>;
}) {
  const { id } = await params;
  const busca = await searchParams;
  if (!idSchema.safeParse(id).success) notFound();

  const { supabase, user } = await getSession();
  const transacao = await carregarTransacao(supabase, user.id, id);
  if (!transacao) notFound();

  const mes = isMesISO(busca.mes) ? busca.mes : transacao.data.slice(0, 7);
  const [cats, { transacoes, pagosNoMes }] = await Promise.all([
    carregarCategoriasFin(supabase, user.id),
    carregarTransacoesDoMes(supabase, user.id, mes),
  ]);
  const receitas = [
    ...new Set(
      transacoesDoMes(transacoes, mes, pagosNoMes)
        .filter((t) => t.tipo === "receita")
        .map((t) => t.descricao),
    ),
  ];

  return (
    <div className="space-y-3">
      <VoltarLink href={`/agenda/financas/mensal?mes=${mes}`}>Finanças</VoltarLink>
      <PageHeader
        title={transacao.tipo === "receita" ? "Editar receita" : "Editar despesa"}
        subtitle={transacao.recorrente ? "Recorrente: a edição vale para todos os meses." : undefined}
      />
      <Card>
        <TransacaoForm tipo={transacao.tipo} transacao={transacao} categorias={categoriasDoTipo(cats, transacao.tipo)} receitas={receitas} hoje={todayISO()} />
      </Card>
      <Card title="Zona de risco">
        <ConfirmForm
          action={excluirTransacao}
          mensagem={transacao.recorrente ? "Excluir esta transação recorrente remove todos os meses. Continuar?" : "Excluir esta transação?"}
        >
          <input type="hidden" name="id" value={transacao.id} />
          <input type="hidden" name="mes" value={mes} />
          <SubmitButton className={`${btnDangerCls} w-full`} pendingText="Excluindo...">
            {transacao.recorrente ? "Excluir recorrência (todos os meses)" : "Excluir transação"}
          </SubmitButton>
        </ConfirmForm>
      </Card>
    </div>
  );
}
