import { getSession } from "@/lib/auth";
import { carregarColegas } from "@/lib/agenda/data";
import { Card, PageHeader } from "@/components/ui";
import { ColegaItem, NovoColegaForm } from "@/components/agenda/ColegaForm";
import { Vazio, VoltarLink } from "@/components/agenda/ui";

export default async function ColegasPage() {
  const { supabase, user } = await getSession();
  const colegas = await carregarColegas(supabase, user.id);

  return (
    <div className="space-y-3">
      <VoltarLink href="/agenda">Demandas</VoltarLink>
      <PageHeader title="Colegas" subtitle="Os colegas aparecem como responsáveis nas demandas e subdemandas." />
      <Card title="Adicionar colega">
        <NovoColegaForm />
      </Card>
      <Card title={`Cadastrados (${colegas.length})`}>
        {colegas.length === 0 ? (
          <Vazio icone="👥">Nenhum colega ainda.</Vazio>
        ) : (
          <ul className="space-y-2">
            {colegas.map((c) => (
              <ColegaItem key={c.id} colega={c} />
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
