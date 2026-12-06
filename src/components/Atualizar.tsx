"use client";

import { useEffect, useRef, useState } from "react";

const LIMIAR = 80; // px puxados para disparar

function recarregar() {
  window.location.reload();
}

/** Botão de atualizar (celular): o app instalado não tem o recarregar do navegador. */
export function BotaoAtualizar() {
  const [girando, setGirando] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        setGirando(true);
        recarregar();
      }}
      aria-label="Atualizar página"
      title="Atualizar página"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-200/70 text-xl text-slate-600 active:scale-95 dark:bg-slate-800/70 dark:text-slate-300"
    >
      <span className={girando ? "animate-spin" : ""} aria-hidden>
        ↻
      </span>
    </button>
  );
}

/** Puxar para baixo no topo da página atualiza (só toque; no desktop não faz nada). */
export function PuxarParaAtualizar() {
  const [puxado, setPuxado] = useState(0);
  const [atualizando, setAtualizando] = useState(false);
  const inicio = useRef<number | null>(null);
  const atual = useRef(0);

  useEffect(() => {
    const onStart = (e: TouchEvent) => {
      // Só começa se a página estiver no topo e com um dedo.
      inicio.current = window.scrollY <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const onMove = (e: TouchEvent) => {
      if (inicio.current === null) return;
      const dy = e.touches[0].clientY - inicio.current;
      if (dy <= 0 || window.scrollY > 0) {
        atual.current = 0;
        setPuxado(0);
        return;
      }
      atual.current = Math.min(dy * 0.5, LIMIAR * 1.5); // resistência
      setPuxado(atual.current);
    };
    const onEnd = () => {
      if (inicio.current !== null && atual.current >= LIMIAR) {
        setAtualizando(true);
        recarregar();
      } else {
        setPuxado(0);
      }
      inicio.current = null;
      atual.current = 0;
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    window.addEventListener("touchcancel", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
      window.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  if (puxado <= 0 && !atualizando) return null;
  const pronto = atualizando || puxado >= LIMIAR;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center lg:hidden"
      style={{ transform: `translateY(${atualizando ? LIMIAR / 2 : puxado / 2}px)`, paddingTop: "env(safe-area-inset-top)" }}
      aria-live="polite"
    >
      <span
        className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium shadow-md ${
          pronto ? "bg-emerald-600 text-white" : "bg-white text-slate-600 dark:bg-slate-800 dark:text-slate-200"
        }`}
      >
        <span className={atualizando ? "animate-spin" : ""} style={atualizando ? undefined : { transform: `rotate(${puxado * 3}deg)` }} aria-hidden>
          ↻
        </span>
        {atualizando ? "Atualizando..." : pronto ? "Solte para atualizar" : "Puxe para atualizar"}
      </span>
    </div>
  );
}
