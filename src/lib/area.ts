// Em qual área do app o usuário está: "saude" (Minha Saúde: hoje, peso, comida, treinos) ou "agenda" (Demandas, Rotina, Metas, Finanças).

export type Area = "saude" | "agenda";

/**
 * /agenda e tudo abaixo dele = agenda. /configuracoes é compartilhada: abre na área de onde veio (?de=agenda).
 */
export function areaAtual(pathname: string, de: string | null): Area {
  if (pathname === "/agenda" || pathname.startsWith("/agenda/")) return "agenda";
  if (pathname.startsWith("/configuracoes") && de === "agenda") return "agenda";
  return "saude";
}
