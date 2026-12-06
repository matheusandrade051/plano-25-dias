import { Suspense } from "react";
import { AreaSwitch } from "@/components/AreaSwitch";
import { BottomNav } from "@/components/BottomNav";
import { getSession } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await getSession(); // redireciona para /login se não houver sessão
  return (
    <div className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">
      {/* useSearchParams (nos dois componentes) exige Suspense. */}
      <Suspense fallback={<div className="mb-4 h-[52px]" aria-hidden />}>
        <AreaSwitch />
      </Suspense>
      {children}
      <Suspense fallback={null}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
