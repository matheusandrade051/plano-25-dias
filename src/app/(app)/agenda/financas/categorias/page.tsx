import { getSession } from "@/lib/auth";
import { carregarCategoriasFin } from "@/lib/agenda/data";
import { Card, PageHeader, btnPrimaryCls } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { CategoriaItem, NovaCategoriaForm } from "@/components/agenda/CategoriasFin";
import { VoltarLink } from "@/components/agenda/ui";
import { criarCategoriasPadrao } from "../actions";

export default async function CategoriasPage() {
  const { supabase, user } = await getSession();
  const cats = await carregarCategoriasFin(supabase, user.id);
  const receitas = cats.filter((c) => c.tipo === "receita");
  const despesas = cats.filter((c) => c.tipo === "despesa");

  return (
    <div className="space-y-3">
      <VoltarLink href="/agenda/financas/mensal">Visão mensal</VoltarLink>
      <PageHeader title="Categorias" subtitle="Organize receitas e despesas por categoria e subcategoria." />

      {cats.length === 0 && (
        <Card title="Começar">
          <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
            Você ainda não tem categorias salvas (o app usa a lista padrão nos formulários). Crie as categorias padrão para poder editá-las, ou importe as do app antigo.
          </p>
          <form action={criarCategoriasPadrao}>
            <SubmitButton className={btnPrimaryCls} pendingText="Criando...">
              Criar categorias padrão
            </SubmitButton>
          </form>
        </Card>
      )}

      <Card title="🟢 Categorias de receita">
        {receitas.length > 0 && (
          <ul className="mb-3 space-y-2">
            {receitas.map((c) => (
              <CategoriaItem key={c.id} categoria={c} />
            ))}
          </ul>
        )}
        <NovaCategoriaForm tipo="receita" />
      </Card>

      <Card title="🔴 Categorias de despesa">
        {despesas.length > 0 && (
          <ul className="mb-3 space-y-2">
            {despesas.map((c) => (
              <CategoriaItem key={c.id} categoria={c} />
            ))}
          </ul>
        )}
        <NovaCategoriaForm tipo="despesa" />
      </Card>
    </div>
  );
}
