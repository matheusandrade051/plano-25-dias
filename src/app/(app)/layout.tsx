import { Suspense } from "react";
import { AreaSwitch } from "@/components/AreaSwitch";
import { BottomNav } from "@/components/BottomNav";
import { Conteudo } from "@/components/Conteudo";
import { SideNav } from "@/components/SideNav";
import { getSession } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await getSession(); // redireciona para /login se não houver sessão
  return (
    <div className="min-h-dvh lg:pl-64">
      {/* useSearchParams (nos componentes de navegação) exige Suspense. */}
      <Suspense fallback={null}>
        <SideNav />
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
    </div>
  );
}
