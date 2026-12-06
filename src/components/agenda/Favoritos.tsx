"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { excluirFavorito, moverFavorito, salvarFavorito } from "@/app/(app)/agenda/favoritos/actions";
import { FormMessage } from "@/components/FormMessage";
import { SubmitButton } from "@/components/SubmitButton";
import { Label, btnDangerCls, btnSecondaryCls, inputCls } from "@/components/ui";
import type { Favorito } from "@/lib/agenda/types";
import { iconBtnCls } from "./ui";

/** Domínio sem "www." para exibir. */
export function dominio(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Ícone do site (favicon do próprio domínio); se não carregar, mostra a inicial. */
export function FavIcone({ fav, tamanho = "h-10 w-10" }: { fav: Favorito; tamanho?: string }) {
  const [falhou, setFalhou] = useState(false);
  let src = "";
  try {
    src = `${new URL(fav.url).origin}/favicon.ico`;
  } catch {
    /* url inválida: fica a inicial */
  }
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300 ${tamanho}`}>
      {(fav.nome.trim()[0] ?? "?").toUpperCase()}
      {src && !falhou && (
        // eslint-disable-next-line @next/next/no-img-element -- favicon externo, sem otimização
        <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFalhou(true)} className="absolute inset-0 m-auto h-3/5 w-3/5 bg-slate-100 object-contain dark:bg-slate-800" />
      )}
    </span>
  );
}

function Campos({ fav }: { fav?: Favorito }) {
  const k = fav?.id ?? "novo";
  return (
    <>
      {fav && <input type="hidden" name="id" value={fav.id} />}
      <div>
        <Label htmlFor={`fav-nome-${k}`}>Nome</Label>
        <input id={`fav-nome-${k}`} name="nome" type="text" required maxLength={60} placeholder="Ex.: GitHub" defaultValue={fav?.nome ?? ""} className={inputCls} />
      </div>
      <div>
        <Label htmlFor={`fav-url-${k}`}>Endereço</Label>
        <input id={`fav-url-${k}`} name="url" type="text" inputMode="url" required maxLength={500} placeholder="https://..." defaultValue={fav?.url ?? ""} className={inputCls} />
      </div>
    </>
  );
}

export function NovoFavoritoForm() {
  const [state, action] = useActionState(salvarFavorito, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-3">
      <Campos />
      <SubmitButton pendingText="Adicionando...">Adicionar favorito</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function FavoritoItem({ fav, primeiro, ultimo }: { fav: Favorito; primeiro: boolean; ultimo: boolean }) {
  const [editando, setEditando] = useState(false);
  const [state, action] = useActionState(salvarFavorito, null);
  useEffect(() => {
    if (state?.ok) setEditando(false);
  }, [state]);

  if (editando) {
    return (
      <li className="rounded-xl border border-emerald-300 p-3 dark:border-emerald-800">
        <form action={action} className="space-y-3">
          <Campos fav={fav} />
          <SubmitButton>Salvar</SubmitButton>
          <FormMessage state={state} />
        </form>
        <button type="button" onClick={() => setEditando(false)} className={`${btnSecondaryCls} mt-2 w-full`}>
          Cancelar
        </button>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <FavIcone fav={fav} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{fav.nome}</p>
        <p className="truncate text-sm text-slate-500 dark:text-slate-400">{dominio(fav.url)}</p>
      </div>
      <div className="flex shrink-0 gap-1">
        <form action={moverFavorito}>
          <input type="hidden" name="id" value={fav.id} />
          <input type="hidden" name="direcao" value="cima" />
          <button type="submit" disabled={primeiro} className={iconBtnCls} aria-label={`Subir ${fav.nome}`}>
            ▲
          </button>
        </form>
        <form action={moverFavorito}>
          <input type="hidden" name="id" value={fav.id} />
          <input type="hidden" name="direcao" value="baixo" />
          <button type="submit" disabled={ultimo} className={iconBtnCls} aria-label={`Descer ${fav.nome}`}>
            ▼
          </button>
        </form>
        <button type="button" onClick={() => setEditando(true)} className={iconBtnCls} aria-label={`Editar ${fav.nome}`}>
          ✎
        </button>
        <form
          action={excluirFavorito}
          onSubmit={(e) => {
            if (!confirm(`Remover o favorito "${fav.nome}"?`)) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={fav.id} />
          <SubmitButton className={`${btnDangerCls} h-11 min-h-0 w-11 px-0 py-0`} pendingText="…">
            ✕
          </SubmitButton>
        </form>
      </div>
    </li>
  );
}
