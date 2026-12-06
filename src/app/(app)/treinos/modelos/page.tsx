import Link from "next/link";
import { getSession } from "@/lib/auth";
import { pesoAtual } from "@/lib/saude/data";
import { exercicio } from "@/lib/saude/exercicios";
import { MODELOS, PERFIL, classeImc, imc } from "@/lib/saude/treinos";
import { Card, PageHeader } from "@/components/ui";
import { Badge } from "@/components/agenda/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { Animacao } from "@/components/saude/Animacao";
import { TreinosAbas } from "@/components/saude/TreinosAbas";
import { usarModelo } from "../actions";

const DICAS = [
  ["🔥", "Aquecimento", "5 min de bike ou elíptico + 1–2 séries leves do primeiro exercício."],
  ["🎯", "Intensidade", "Termine cada série com 1–3 repetições “sobrando” (sem chegar à falha total no começo)."],
  ["📈", "Progressão", "Bateu o topo da faixa (ex.: 12 reps) em todas as séries? Suba a carga na próxima. O app avisa."],
  ["⏱️", "Descanso", "60–90 s nos isolados, 2–3 min nos pesados (agachamento, supino, terra)."],
  ["❤️", "Cardio", "Prefira baixo impacto (bike, elíptico, caminhada inclinada) para poupar os joelhos."],
  ["🍗", "Proteína e sono", "Proteína em todas as refeições (meta em Ajustes) e 7–8 h de sono: é aí que o músculo cresce."],
] as const;

export default async function ModelosPage() {
  const { supabase, user } = await getSession();
  const peso = (await pesoAtual(supabase, user.id)) ?? PERFIL.pesoKg;
  const valorImc = imc(peso, PERFIL.alturaM);

  return (
    <div>
      <PageHeader title="Treinos recomendados" subtitle="Montados para o seu perfil. Use um e personalize do seu jeito depois." />
      <TreinosAbas ativa="modelos" />

      <div className="space-y-3 lg:grid lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:items-start lg:gap-4 lg:space-y-0">
        <div className="space-y-3 lg:sticky lg:top-6">
          <Card title="Seu perfil">
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Sexo · idade</dt>
                <dd className="font-semibold">
                  {PERFIL.sexo}, {PERFIL.idade} anos
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Altura</dt>
                <dd className="font-semibold">{PERFIL.alturaM.toLocaleString("pt-BR")} m</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Peso</dt>
                <dd className="font-semibold">{peso.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">IMC</dt>
                <dd className="font-semibold">
                  {valorImc.toLocaleString("pt-BR")} <span className="text-xs font-normal text-slate-500">({classeImc(valorImc)})</span>
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
              <strong>Objetivo sugerido:</strong> perder gordura e ganhar força/massa magra ao mesmo tempo (recomposição). Musculação 3–4x na semana + cardio de
              baixo impacto + déficit calórico moderado.
            </p>
            <p className="mt-2 text-[11px] text-slate-500">
              O peso vem do último registro em ⚖️ Peso. Se tiver dor, lesão ou problema de saúde, passe antes por um médico e, se puder, por um professor da
              academia para ajustar a técnica.
            </p>
          </Card>
          <Card title="Como treinar">
            <ul className="space-y-2 text-sm">
              {DICAS.map(([icone, titulo, texto]) => (
                <li key={titulo} className="flex gap-2">
                  <span aria-hidden>{icone}</span>
                  <span>
                    <strong>{titulo}:</strong> <span className="text-slate-600 dark:text-slate-300">{texto}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-3">
          {MODELOS.map((m) => (
            <Card key={m.id} className={m.recomendado ? "border-emerald-400 dark:border-emerald-700" : ""}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">
                    {m.nome} {m.recomendado && <Badge tom="ok">⭐ Mais indicado para você</Badge>}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {m.frequencia} · {m.nivel}
                  </p>
                </div>
                <form action={usarModelo}>
                  <input type="hidden" name="modelo" value={m.id} />
                  <SubmitButton className="inline-flex min-h-9 items-center rounded-lg bg-emerald-600 px-3 text-sm font-semibold text-white hover:bg-emerald-700" pendingText="Criando...">
                    ＋ Usar este treino
                  </SubmitButton>
                </form>
              </div>
              <p className="mt-2 text-sm">{m.resumo}</p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                <strong>Por que para você:</strong> {m.porQue}
              </p>
              <div className="mt-3 grid gap-3 xl:grid-cols-2">
                {m.treinos.map((t) => (
                  <div key={t.nome} className="rounded-lg bg-slate-50 p-2 dark:bg-slate-950/60">
                    <p className="mb-1 text-sm font-semibold">{t.nome}</p>
                    <ol className="space-y-1">
                      {t.itens.map((it, k) => {
                        const ex = exercicio(it.ex);
                        if (!ex) return null;
                        return (
                          <li key={k} className="flex items-center gap-2 text-sm">
                            <Link href={`/treinos/exercicio/${ex.slug}`} className="shrink-0" title="Ver execução">
                              <Animacao ex={ex} tamanho="xs" />
                            </Link>
                            <Link href={`/treinos/exercicio/${ex.slug}`} className="min-w-0 flex-1 truncate hover:text-emerald-600">
                              {ex.nome}
                            </Link>
                            <span className="shrink-0 text-xs font-semibold text-slate-600 dark:text-slate-300">
                              {it.series > 1 ? `${it.series}×` : ""}
                              {it.reps}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
