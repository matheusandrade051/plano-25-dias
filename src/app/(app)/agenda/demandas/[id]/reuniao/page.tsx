import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarColegas, carregarDemanda } from "@/lib/agenda/data";
import { dataSP } from "@/lib/agenda/datas";
import { ordenarSubs } from "@/lib/agenda/demandas";
import type { DemandaMd } from "@/lib/agenda/markdown";
import { situacaoPrazo } from "@/lib/agenda/prazos";
import { idSchema } from "@/lib/agenda/validation";
import { PageHeader } from "@/components/ui";
import { AgendarTeams } from "@/components/agenda/AgendarTeams";
import { VoltarLink } from "@/components/agenda/ui";

export default async function ReuniaoDemandaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();

  const { supabase, user } = await getSession();
  const d = await carregarDemanda(supabase, user.id, id);
  if (!d) notFound();
  const colegas = await carregarColegas(supabase, user.id);
  const hoje = todayISO();
  const nome = (cid: string | null) => (cid ? (colegas.find((c) => c.id === cid)?.nome ?? null) : null);
  const subs = ordenarSubs(d.subs);

  const demanda: DemandaMd = {
    id: d.id,
    titulo: d.titulo,
    descricao: d.descricao,
    setor: d.setor,
    status: d.status,
    prazo: d.prazo,
    situacao: situacaoPrazo({ status: d.status, prazo: d.prazo, entrega_real: d.entrega_real, atualizada_em: dataSP(d.updated_at) }, hoje).texto,
    responsaveis: d.responsaveis.map((r) => nome(r)).filter((n): n is string => !!n),
    subs: subs.map((s) => ({ id: s.id, titulo: s.titulo, responsavel: nome(s.responsavel_id), feita: s.feita, feita_em: s.feita_em })),
  };

  // Já marcados: responsáveis da demanda e das subdemandas.
  const iniciais = [...new Set([...d.responsaveis, ...subs.map((s) => s.responsavel_id).filter((r): r is string => !!r)])];

  return (
    <div className="space-y-3">
      <VoltarLink href={`/agenda/demandas/${d.id}`}>{d.titulo}</VoltarLink>
      <PageHeader title="Agendar no Teams" subtitle="A pauta do convite traz a demanda e as subdemandas." />
      <AgendarTeams
        demanda={demanda}
        convidados={colegas.map((c) => ({ id: c.id, nome: c.nome, email: c.email }))}
        iniciais={iniciais}
        hoje={hoje}
      />
    </div>
  );
}
