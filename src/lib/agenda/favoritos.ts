// Funções puras dos favoritos (servem no servidor e no cliente).

/** Domínio sem "www." para exibir. */
export function dominio(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
