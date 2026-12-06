import { getSession } from "@/lib/auth";
import { carregarFavoritos } from "@/lib/agenda/data";
import { Card, PageHeader, btnPrimaryCls } from "@/components/ui";
import { FavIcone, FavoritoItem, NovoFavoritoForm } from "@/components/agenda/Favoritos";
import { dominio } from "@/lib/agenda/favoritos";
import { Vazio } from "@/components/agenda/ui";

export default async function FavoritosPage() {
  const { supabase, user } = await getSession();
  const favoritos = await carregarFavoritos(supabase, user.id);

  return (
    <div className="space-y-4">
      <PageHeader title="Favoritos" subtitle="Atalhos para os sites e apps que você usa sempre. Abrem em outra aba." />

      <a href="#novo" className={btnPrimaryCls}>
        ＋ Adicionar favorito
      </a>

      {favoritos.length === 0 ? (
        <Vazio icone="⭐">Nenhum favorito ainda. Adicione o primeiro abaixo.</Vazio>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {favoritos.map((f) => (
            <li key={f.id}>
              <a
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-full flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-600"
              >
                <FavIcone fav={f} tamanho="h-12 w-12 text-lg" />
                <span className="w-full truncate font-semibold">{f.nome}</span>
                <span className="w-full truncate text-xs text-slate-500 dark:text-slate-400">{dominio(f.url)} ↗</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-start lg:gap-4 lg:space-y-0">
        <div id="novo" className="scroll-mt-6">
          <Card title="Adicionar favorito">
            <NovoFavoritoForm />
          </Card>
        </div>
        {favoritos.length > 0 && (
          <Card title={`Organizar (${favoritos.length})`}>
            <ul className="space-y-2">
              {favoritos.map((f, i) => (
                <FavoritoItem key={f.id} fav={f} primeiro={i === 0} ultimo={i === favoritos.length - 1} />
              ))}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
