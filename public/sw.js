// Service worker do Agenda Tiox: deixa o app abrir sem internet.
// - Arquivos do app (JS/CSS/fotos/ícones): cache primeiro (não mudam).
// - Páginas: rede primeiro; sem rede, mostra a última cópia salva (ou /offline.html).
// - Gravações (POST) nunca passam por aqui: a fila de alterações offline fica no navegador (src/lib/offline).
// Ao abrir /login (saiu da conta ou sessão expirou) apaga as páginas salvas.
const VERSAO = "v1";
const PAGINAS = `tiox-paginas-${VERSAO}`;
const ESTATICO = `tiox-estatico-${VERSAO}`;
const OFFLINE = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(ESTATICO).then((c) => c.addAll([OFFLINE, "/manifest.json", "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const nomes = await caches.keys();
      await Promise.all(nomes.filter((n) => n.startsWith("tiox-") && n !== PAGINAS && n !== ESTATICO).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

function ehEstatico(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/_next/image") || url.pathname.startsWith("/exercicios/") || url.pathname.startsWith("/icons/");
}

async function cachePrimeiro(req) {
  const salvo = await caches.match(req);
  if (salvo) return salvo;
  const resp = await fetch(req);
  if (resp.ok) (await caches.open(ESTATICO)).put(req, resp.clone());
  return resp;
}

async function redePrimeiro(req) {
  try {
    const resp = await fetch(req);
    // Só guarda página boa e do próprio usuário (redirecionamento = sessão expirada/login).
    if (resp.ok && !resp.redirected && resp.type === "basic") (await caches.open(PAGINAS)).put(req, resp.clone());
    return resp;
  } catch {
    const salvo = await caches.match(req, { ignoreVary: true });
    if (salvo) return salvo;
    return (await caches.match(OFFLINE)) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/auth") || url.pathname === "/sw.js") return;

  if (url.pathname === "/login" && req.mode === "navigate") {
    event.waitUntil(caches.delete(PAGINAS));
    return;
  }
  if (ehEstatico(url)) {
    event.respondWith(cachePrimeiro(req));
    return;
  }
  // Navegação de página inteira. (Navegação interna do Next usa ?_rsc: se falhar, o Next recarrega
  // a página inteira e cai aqui, recebendo a cópia salva.)
  if (req.mode === "navigate") event.respondWith(redePrimeiro(req));
});

// O app pede para pré-baixar as telas principais (para abrir sem internet mesmo sem ter visitado).
self.addEventListener("message", (event) => {
  if (event.data?.tipo !== "aquecer" || !Array.isArray(event.data.urls)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGINAS);
      for (const u of event.data.urls) {
        try {
          const resp = await fetch(u, { credentials: "same-origin", headers: { accept: "text/html" } });
          if (resp.ok && !resp.redirected) await cache.put(new Request(u, { mode: "navigate" }), resp);
        } catch {
          /* sem rede: tenta na próxima */
        }
      }
    })(),
  );
});
