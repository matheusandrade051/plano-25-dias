// Pauta de reunião do Teams a partir de uma demanda: texto da descrição do convite e link de agendamento.
// Funções puras (servidor e navegador). O link abre o agendador do Teams já preenchido; quem envia é o usuário.
import { STATUS_LABELS } from "./types";
import type { DemandaMd } from "./markdown";

/** O Teams corta descrições muito longas no link; acima disso a pauta é resumida. */
export const LIMITE_CONTEUDO = 3000;

function dataBR(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function umaLinha(texto: string): string {
  return texto.replace(/\s*\n\s*/g, " ").trim();
}

export type OpcoesPauta = {
  incluirDescricao?: boolean;
  /** Ids das subdemandas incluídas; sem informar, entram todas. */
  subsEscolhidas?: Set<string>;
  somentePendentes?: boolean;
  /** Texto livre digitado antes da pauta (objetivo da reunião). */
  objetivo?: string;
};

/** Texto simples (sem Markdown) para a descrição do convite. */
export function gerarPauta(d: DemandaMd, opcoes: OpcoesPauta = {}): string {
  const { incluirDescricao = true, subsEscolhidas, somentePendentes = false, objetivo = "" } = opcoes;
  const linhas: string[] = [];

  if (objetivo.trim()) linhas.push(objetivo.trim(), "");

  linhas.push(`PAUTA: ${umaLinha(d.titulo)}`);
  linhas.push(`Status: ${STATUS_LABELS[d.status]}`);
  linhas.push(`Prazo: ${d.prazo ? `${dataBR(d.prazo)} (${d.situacao})` : `sem prazo (${d.situacao})`}`);
  if (d.setor) linhas.push(`Setor: ${umaLinha(d.setor)}`);
  if (d.responsaveis.length) linhas.push(`Responsáveis: ${d.responsaveis.join(", ")}`);
  const feitas = d.subs.filter((s) => s.feita).length;
  if (d.subs.length) linhas.push(`Progresso: ${feitas}/${d.subs.length} subdemandas concluídas`);

  if (incluirDescricao && d.descricao?.trim()) {
    linhas.push("", "Descrição:", d.descricao.trim());
  }

  const subs = d.subs.filter((s) => (subsEscolhidas ? subsEscolhidas.has(s.id) : true) && !(somentePendentes && s.feita));
  if (subs.length) {
    linhas.push("", "SUBDEMANDAS:");
    subs.forEach((s, i) => {
      const extras = [s.responsavel, s.feita && s.feita_em ? `concluída em ${dataBR(s.feita_em)}` : null].filter(Boolean).join(" · ");
      linhas.push(`${i + 1}. [${s.feita ? "x" : " "}] ${umaLinha(s.titulo)}${extras ? ` — ${extras}` : ""}`);
    });
  }

  const texto = linhas.join("\n").trimEnd();
  if (texto.length <= LIMITE_CONTEUDO) return texto;
  return texto.slice(0, LIMITE_CONTEUDO - 40).trimEnd() + "\n… (pauta resumida; veja o restante no app)";
}

/** Data AAAA-MM-DD + hora HH:MM → ISO 8601 com o fuso de Brasília (-03:00, sem horário de verão). */
export function isoSP(dataISO: string, hora: string): string {
  return `${dataISO}T${hora}:00-03:00`;
}

export type DadosReuniao = {
  assunto: string;
  data: string; // AAAA-MM-DD
  inicio: string; // HH:MM
  fim: string; // HH:MM
  emails: string[];
  conteudo: string;
};

export function validarReuniao(r: Pick<DadosReuniao, "assunto" | "data" | "inicio" | "fim">): string | null {
  if (!r.assunto.trim()) return "Informe o assunto da reunião.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.data)) return "Informe a data da reunião.";
  if (!/^\d{2}:\d{2}$/.test(r.inicio) || !/^\d{2}:\d{2}$/.test(r.fim)) return "Informe o horário de início e de fim.";
  if (r.fim <= r.inicio) return "O fim da reunião precisa ser depois do início.";
  return null;
}

/** Link que abre o agendamento de reunião do Teams (app ou web) com tudo preenchido. */
export function linkTeams(r: DadosReuniao): string {
  const p = new URLSearchParams();
  p.set("subject", r.assunto.trim());
  p.set("startTime", isoSP(r.data, r.inicio));
  p.set("endTime", isoSP(r.data, r.fim));
  if (r.emails.length) p.set("attendees", r.emails.join(","));
  if (r.conteudo.trim()) p.set("content", r.conteudo);
  // URLSearchParams usa "+" para espaço; o Teams espera %20.
  return `https://teams.microsoft.com/l/meeting/new?${p.toString().replace(/\+/g, "%20")}`;
}
