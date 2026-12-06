import { getSession } from "@/lib/auth";
import { todayISO } from "@/lib/dates";
import { carregarColegas, carregarDemandas } from "@/lib/agenda/data";
import { dataSP } from "@/lib/agenda/datas";
import { ordenarSubs } from "@/lib/agenda/demandas";
import type { DemandaMd } from "@/lib/agenda/markdown";
import { situacaoPrazo } from "@/lib/agenda/prazos";
import { STATUS_DEMANDA } from "@/lib/agenda/types";
import { PageHeader } from "@/components/ui";
import { ExportarMd } from "@/components/agenda/ExportarMd";
import { Vazio, VoltarLink } from "@/components/agenda/ui";

export default async function ExportarPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams;
  const { supabase, user } = await getSession();
  const hoje = todayISO();
  const [colegas, todas] = await Promise.all([carregarColegas(supabase, user.id), carregarDemandas(supabase, user.id)]);
  const nome = (id: string | null) => (id ? (colegas.find((c) => c.id === id)?.nome ?? null) : null);

  // Mesma ordem do quadro: por status (não iniciada, em andamento, concluída) e prioridade.
  const ordenadas = [...todas].sort((a, b) => STATUS_DEMANDA.indexOf(a.status) - STATUS_DEMANDA.indexOf(b.status) || a.posicao - b.posicao);

  const demandas: DemandaMd[] = ordenadas.map((d) => ({
    id: d.id,
    titulo: d.titulo,
    descricao: d.descricao,
    setor: d.setor,
    status: d.status,
    prazo: d.prazo,
    situacao: situacaoPrazo({ status: d.status, prazo: d.prazo, entrega_real: d.entrega_real, atualizada_em: dataSP(d.updated_at) }, hoje).texto,
    responsaveis: d.responsaveis.map((r) => nome(r)).filter((n): n is string => !!n),
    subs: ordenarSubs(d.subs).map((s) => ({ id: s.id, titulo: s.titulo, responsavel: nome(s.responsavel_id), feita: s.feita, feita_em: s.feita_em })),
  }));

  const validos = new Set(demandas.map((d) => d.id));
  const iniciais = (ids ?? "").split(",").filter((id) => validos.has(id));

  return (
    <div className="space-y-3">
      <VoltarLink href="/agenda">Demandas</VoltarLink>
      <PageHeader title="Gerar Markdown" subtitle="Marque as demandas e subdemandas, gere o .md e cole no Claude (ou baixe o arquivo)." />
      {demandas.length === 0 ? <Vazio icone="📝">Nenhuma demanda para exportar.</Vazio> : <ExportarMd demandas={demandas} hoje={hoje} iniciais={iniciais} />}
    </div>
  );
}
