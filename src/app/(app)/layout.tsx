import { Suspense } from "react";
import { AreaSwitch } from "@/components/AreaSwitch";
import { PuxarParaAtualizar } from "@/components/Atualizar";
import { BottomNav } from "@/components/BottomNav";
import { Conteudo } from "@/components/Conteudo";
import { Offline } from "@/components/Offline";
import { SideNav } from "@/components/SideNav";
import { getSession } from "@/lib/auth";
import { carregarFavoritos } from "@/lib/agenda/data";
import type { Favorito } from "@/lib/agenda/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await getSession(); // redireciona para /login se não houver sessão
  // Atalhos do menu lateral (desktop). Se falhar, o menu só fica sem eles.
  let favoritos: Favorito[] = [];
  try {
    favoritos = await carregarFavoritos(supabase, user.id);
  } catch {
    favoritos = [];
  }
  return (
    <div className="min-h-dvh lg:pl-64">
      {/* useSearchParams (nos componentes de navegação) exige Suspense. */}
      <Suspense fallback={null}>
        <SideNav favoritos={favoritos} />
      </Suspense>
      <main className="px-4 pb-28 pt-6 lg:px-10 lg:pb-12 lg:pt-10">
        <Conteudo>
          <Suspense fallback={<div className="mb-4 h-[52px] lg:hidden" aria-hidden />}>
            <AreaSwitch />
          </Suspense>
          {children}
        </Conteudo>
      </main>
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
      <PuxarParaAtualizar />
      <Offline />
    </div>
  );
}
