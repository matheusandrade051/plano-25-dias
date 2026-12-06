import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarColegas, carregarSetores } from "@/lib/agenda/data";
import { STATUS_DEMANDA, type StatusDemanda } from "@/lib/agenda/types";
import { Card, PageHeader } from "@/components/ui";
import { DemandaForm } from "@/components/agenda/DemandaForm";
import { VoltarLink } from "@/components/agenda/ui";

export default async function NovaDemandaPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const { supabase, user } = await getSession();
  const [colegas, setores] = await Promise.all([carregarColegas(supabase, user.id), carregarSetores(supabase, user.id)]);
  const statusInicial: StatusDemanda = STATUS_DEMANDA.includes(status as StatusDemanda) ? (status as StatusDemanda) : "nao_iniciada";

  return (
    <div className="space-y-4">
      <VoltarLink href="/agenda">Demandas</VoltarLink>
      <PageHeader title="Nova demanda" subtitle="Depois de criar, você adiciona as subdemandas." />
      <Card>
        <DemandaForm colegas={colegas} setores={setores} statusInicial={statusInicial} hoje={todayISO()} />
      </Card>
    </div>
  );
}
