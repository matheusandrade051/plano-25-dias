"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useFila } from "@/lib/offline/fila";
import { sincronizar } from "@/lib/offline/executores";

/** Telas pré-baixadas para abrir sem internet. */
const TELAS = ["/", "/agenda", "/agenda/financas", "/agendamentos", "/treinos", "/agenda/rotina", "/agenda/metas", "/peso", "/alimentacao"];
const AQUECIDO = "agenda-tiox:aquecido-em";

function assinarRede(f: () => void) {
  window.addEventListener("online", f);
  window.addEventListener("offline", f);
  return () => {
    window.removeEventListener("online", f);
    window.removeEventListener("offline", f);
  };
}
const useOnline = () =>
  useSyncExternalStore(
    assinarRede,
    () => navigator.onLine,
    () => true,
  );

/**
 * Modo offline: registra o service worker, pré-baixa as telas principais (1x a cada 6 h),
 * sobe a fila de alterações quando a internet volta e mostra o aviso de status.
 */
export function Offline() {
  const router = useRouter();
  const online = useOnline();
  const fila = useFila();
  const [estado, setEstado] = useState<"parado" | "enviando" | "ok" | "erro">("parado");
  const [msg, setMsg] = useState("");

  // Service worker + pré-download.
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker
      .register("/sw.js")
      .then(async () => {
        const reg = await navigator.serviceWorker.ready;
        const ultimo = Number(localStorage.getItem(AQUECIDO) ?? 0);
        if (navigator.onLine && Date.now() - ultimo > 6 * 3600_000) {
          reg.active?.postMessage({ tipo: "aquecer", urls: TELAS });
          localStorage.setItem(AQUECIDO, String(Date.now()));
        }
      })
      .catch(() => {
        /* sem suporte: o app só não funciona offline */
      });
  }, []);

  // Internet voltou (ou abriu o app com fila pendente): sobe tudo e atualiza a tela.
  const pendentes = fila.length;
  useEffect(() => {
    if (!online || pendentes === 0) return;
    let vivo = true;
    setEstado("enviando");
    sincronizar().then((r) => {
      if (!vivo) return;
      if (r.erros.length) {
        setEstado("erro");
        setMsg(`${r.erros.length} alteração(ões) recusada(s): ${r.erros[0]}`);
      } else if (r.parou) {
        setEstado("erro");
        setMsg("Não deu para enviar agora. Vou tentar de novo; se continuar, recarregue a página.");
      } else {
        setEstado("ok");
        setMsg(`${r.enviados} alteração(ões) enviada(s) ✓`);
      }
      router.refresh();
    });
    return () => {
      vivo = false;
    };
  }, [online, pendentes, router]);

  // Esconde o "enviado" depois de alguns segundos.
  useEffect(() => {
    if (estado !== "ok") return;
    const t = setTimeout(() => setEstado("parado"), 4000);
    return () => clearTimeout(t);
  }, [estado]);

  let texto = "";
  let cor = "bg-slate-800 text-white";
  if (!online) {
    texto = pendentes
      ? `📡 Sem internet · ${pendentes} alteração(ões) guardada(s) no aparelho, sobem quando a conexão voltar`
      : "📡 Sem internet · você vê as telas salvas e pode mexer em Finanças e Agendamentos";
    cor = "bg-amber-600 text-white";
  } else if (estado === "enviando" && pendentes) {
    texto = `⏳ Enviando ${pendentes} alteração(ões) feitas offline...`;
  } else if (estado === "ok") {
    texto = msg;
    cor = "bg-emerald-600 text-white";
  } else if (estado === "erro" && (pendentes || msg)) {
    texto = msg;
    cor = "bg-red-600 text-white";
  }
  if (!texto) return null;

  return (
    <div role="status" aria-live="polite" className="fixed inset-x-0 top-0 z-30 flex justify-center px-2 pt-[env(safe-area-inset-top)] lg:left-64">
      <div className={`mt-2 flex max-w-xl items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium shadow-lg ${cor}`}>
        <span>{texto}</span>
        {estado === "erro" && online && (
          <button type="button" onClick={() => location.reload()} className="shrink-0 rounded-md bg-white/20 px-2 py-1 font-semibold">
            Recarregar
          </button>
        )}
        {estado === "erro" && !pendentes && (
          <button type="button" onClick={() => setEstado("parado")} className="shrink-0 rounded-md bg-white/20 px-2 py-1" aria-label="Fechar aviso">
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
