import Image from "next/image";
import { frames, type Exercicio } from "@/lib/saude/exercicios";

/**
 * Animação de execução: alterna a foto da posição inicial e da final (CSS, sem JavaScript).
 * Com "reduzir movimento" ligado no aparelho, fica parada na posição inicial.
 */
export function Animacao({ ex, tamanho = "sm", prioridade = false }: { ex: Pick<Exercicio, "slug" | "nome">; tamanho?: "xs" | "sm" | "lg"; prioridade?: boolean }) {
  const [a, b] = frames(ex);
  const sizes = tamanho === "lg" ? "(min-width: 1024px) 640px, 100vw" : tamanho === "sm" ? "(min-width: 1024px) 320px, 50vw" : "96px";
  const caixa =
    tamanho === "xs" ? "h-14 w-20 shrink-0 rounded-lg" : tamanho === "sm" ? "aspect-[3/2] w-full rounded-lg" : "aspect-[3/2] w-full rounded-xl";
  return (
    <div className={`ex-anim relative overflow-hidden bg-white ${caixa}`} role="img" aria-label={`Animação da execução: ${ex.nome}`}>
      <Image src={a} alt="" fill sizes={sizes} className="object-contain" priority={prioridade} />
      <Image src={b} alt="" fill sizes={sizes} className="ex-frame-2 object-contain" priority={prioridade} />
    </div>
  );
}
