// Situação de prazo de uma demanda. Porta fiel de prazos.py do app antigo.

export type TomPrazo = "ok" | "warn" | "bad" | "mut";

export type SituacaoPrazo = {
  tipo: "conc" | "entregue" | "aberta" | "atraso" | "vence" | "prazo";
  /** Dias depois (+) ou antes (−) do prazo; null quando não dá para comparar. */
  desvio: number | null;
  entrega: string | null;
  aprox: boolean;
  texto: string;
  tom: TomPrazo;
};

type EntradaPrazo = {
  status: string;
  prazo: string | null;
  entrega_real: string | null;
  /** Data da última atualização (AAAA-MM-DD), usada quando concluída sem entrega registrada. */
  atualizada_em: string | null;
};

const MS_DIA = 86_400_000;

function diasEntre(a: string, b: string): number {
  const da = new Date(a.slice(0, 10) + "T12:00:00Z").getTime();
  const db = new Date(b.slice(0, 10) + "T12:00:00Z").getTime();
  return Math.round((db - da) / MS_DIA);
}

function valida(iso: string | null | undefined): string | null {
  return iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : null;
}

export function dias(n: number): string {
  const v = Math.abs(Math.trunc(n));
  return v === 1 ? `${v} dia` : `${v} dias`;
}

/**
 * tom: ok (no prazo/antes) · warn (vence em até 2 dias) · bad (depois do prazo/atraso) · mut (neutro).
 * Demanda concluída: desvio = entrega real − prazo. Aberta: desvio = hoje − prazo.
 */
export function situacaoPrazo(dm: EntradaPrazo, hoje: string): SituacaoPrazo {
  const prazo = valida(dm.prazo);
  if (dm.status === "concluida") {
    let ent = valida(dm.entrega_real);
    let aprox = false;
    if (!ent) {
      ent = valida(dm.atualizada_em);
      aprox = true;
    }
    if (!prazo || !ent) {
      return { tipo: "conc", desvio: null, entrega: ent, aprox, texto: "concluída (sem prazo/entrega para comparar)", tom: "mut" };
    }
    const dv = diasEntre(prazo, ent);
    const base = dv === 0 ? "entregue no prazo" : dv < 0 ? `entregue ${dias(dv)} antes do prazo` : `entregue ${dias(dv)} depois do prazo`;
    return { tipo: "entregue", desvio: dv, entrega: ent, aprox, texto: base + (aprox ? " (data aproximada)" : ""), tom: dv <= 0 ? "ok" : "bad" };
  }
  if (!prazo) {
    return { tipo: "aberta", desvio: null, entrega: null, aprox: false, texto: "sem prazo", tom: "mut" };
  }
  const dv = diasEntre(prazo, hoje);
  if (dv > 0) return { tipo: "atraso", desvio: dv, entrega: null, aprox: false, texto: `${dias(dv)} em atraso`, tom: "bad" };
  if (dv === 0) return { tipo: "vence", desvio: 0, entrega: null, aprox: false, texto: "vence hoje", tom: "warn" };
  return { tipo: "prazo", desvio: dv, entrega: null, aprox: false, texto: `faltam ${dias(dv)}`, tom: dv >= -2 ? "warn" : "mut" };
}
