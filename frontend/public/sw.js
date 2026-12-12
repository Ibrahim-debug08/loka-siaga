/* LOKA-SIAGA service worker: app shell offline, data tetap dari localStorage. */
const VERSION = "loka-v5";
const TILE_CACHE = `${VERSION}-tiles`;
const TILE_HOSTS = ["a.tile.opentopomap.org", "b.tile.opentopomap.org", "c.tile.opentopomap.org", "tile.openstreetmap.org"];
const MAX_TILES = 300;
const SHELL = [
  "/",
  "/panduan",
  "/tentang",
  "/jarak",
  "/simulator",
  "/kartu-siaga",
  "/manifest.webmanifest",
  "/icons/loka-mark.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  const keep = new Set([VERSION, TILE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !keep.has(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    const shell = await cache.match("/");
    if (shell) return shell;
    return new Response(
      "<!doctype html><html lang=\"id\"><meta charset=\"utf-8\"><title>Offline</title><body style=\"font-family:system-ui;padding:2rem;background:#F5F3EE;color:#171715\"><h1>Mode offline</h1><p>Halaman ini belum tersimpan. Sambungkan internet lalu muat ulang.</p><p>Aplikasi ini bukan merupakan kanal peringatan resmi PVMBG.</p></body></html>",
      { status: 503, headers: { "content-type": "text/html; charset=utf-8" } },
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

// Tile peta disimpan agar area yang pernah dibuka tetap tampil saat offline.
async function tileFirst(request) {
  const cache = await caches.open(TILE_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok || response.type === "opaque") {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    if (keys.length > MAX_TILES) {
      await Promise.all(keys.slice(0, keys.length - MAX_TILES).map((key) => cache.delete(key)));
    }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (TILE_HOSTS.includes(url.hostname)) {
    event.respondWith(tileFirst(request));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/auth") || url.pathname.startsWith("/posko/kelola")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/uploads/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (url.pathname === "/api/hazards" || url.pathname === "/api/poskos") {
    event.respondWith(networkFirst(request));
    return;
  }
});
