// Gera um Markdown das demandas/subdemandas escolhidas (para colar no Claude ou salvar como .md).
// Função pura: roda no servidor e no navegador.
import { STATUS_LABELS, type StatusDemanda } from "./types";

export type DemandaMd = {
  id: string;
  titulo: string;
  descricao: string | null;
  setor: string | null;
  status: StatusDemanda;
  prazo: string | null; // AAAA-MM-DD
  situacao: string; // texto da situação do prazo (ex.: "6 dias em atraso")
  responsaveis: string[]; // nomes
  subs: Array<{ id: string; titulo: string; responsavel: string | null; feita: boolean; feita_em: string | null }>;
};

function dataBR(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** Escapa quebras de linha para não quebrar a lista do Markdown. */
function umaLinha(texto: string): string {
  return texto.replace(/\s*\n\s*/g, " ").trim();
}

export function gerarMarkdown(
  demandas: DemandaMd[],
  subsEscolhidas: Set<string>,
  hojeISO: string,
  opcoes: { incluirDescricao?: boolean } = {},
): string {
  const { incluirDescricao = true } = opcoes;
  const linhas: string[] = [];
  linhas.push(`# Demandas (${demandas.length}) — exportado em ${dataBR(hojeISO)}`, "");

  demandas.forEach((d, i) => {
    const subs = d.subs.filter((s) => subsEscolhidas.has(s.id));
    const feitas = d.subs.filter((s) => s.feita).length;

    linhas.push(`## ${i + 1}. ${umaLinha(d.titulo)}`, "");
    linhas.push(`- **Status:** ${STATUS_LABELS[d.status]}`);
    linhas.push(`- **Prazo:** ${d.prazo ? `${dataBR(d.prazo)} (${d.situacao})` : `sem prazo (${d.situacao})`}`);
    if (d.setor) linhas.push(`- **Setor:** ${umaLinha(d.setor)}`);
    if (d.responsaveis.length) linhas.push(`- **Responsáveis:** ${d.responsaveis.join(", ")}`);
    if (d.subs.length) linhas.push(`- **Progresso:** ${feitas}/${d.subs.length} subdemandas concluídas`);

    if (incluirDescricao && d.descricao?.trim()) {
      linhas.push("", "**Descrição:**", "", ...d.descricao.trim().split(/\r?\n/).map((l) => `> ${l}`));
    }

    if (subs.length) {
      linhas.push("", "### Subdemandas", "");
      for (const s of subs) {
        const extras = [s.responsavel, s.feita && s.feita_em ? `concluída em ${dataBR(s.feita_em)}` : null].filter(Boolean).join(" · ");
        linhas.push(`- [${s.feita ? "x" : " "}] ${umaLinha(s.titulo)}${extras ? ` — ${extras}` : ""}`);
      }
    }
    linhas.push("");
  });

  return linhas.join("\n").trimEnd() + "\n";
}
