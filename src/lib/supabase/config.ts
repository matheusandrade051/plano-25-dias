import type { CookieOptions } from "@supabase/ssr";

/** Cookie que o Supabase pede para gravar (usado no middleware e no cliente de servidor). */
export type CookieToSet = { name: string; value: string; options: CookieOptions };

/**
 * Variáveis de ambiente do Supabase, validadas num único lugar.
 * O acesso é literal (process.env.NEXT_PUBLIC_...) porque o Next só substitui
 * essas variáveis no build quando o nome aparece por extenso.
 */
export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const faltando: string[] = [];
  if (!url) faltando.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!anonKey) faltando.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!url || !anonKey) {
    throw new Error(
      `Configuração do Supabase incompleta: defina ${faltando.join(" e ")} em .env.local (veja .env.example) ou nas variáveis de ambiente da hospedagem.`,
    );
  }

  return { url, anonKey };
}
