// Bump this revision whenever a cached file changes.
const prefix = "carcassonne-score:" + self.registration.scope + ":";
const cacheName = prefix + "4";
const assets = [
    "index.html", "styles.css", "game-store.js", "app.js",
    "fonts/almendrasc-AlmendraSC-Regular.ttf", "fonts/imfellenglishsc-IMFeENsc28P.ttf",
    "images/wood-pattern.png", "images/bg-setup.png", "images/bg-light.png",
    "images/bg-dark.png", "images/bg-light-winter.png", "images/bg-dark-winter.png",
    "images/monastery.png", "images/city_2.png", "images/inn_3.jpg", "images/cathedral_2.jpg",
    "sounds/ui-pop-sound-316482.mp3", "sounds/bell1-445873.mp3",
    "sounds/minimalist-button-hover-sound-effect-399749.mp3"
];
const urls = new Set(assets.map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
    event.waitUntil(caches.open(cacheName).then(cache =>
        cache.addAll([...urls].map(url => new Request(url, { cache: "reload" })))
    ));
});

self.addEventListener("activate", event => {
    event.waitUntil((async () => {
        for (const key of await caches.keys()) {
            if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
        }
        await self.clients.claim();
    })());
});

// Media elements can ask for part of a cached MP3, especially on mobile.
async function audioRange(response, range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!match) return response;
    const bytes = await response.arrayBuffer();
    const start = Number(match[1]);
    const end = match[2] ? Math.min(Number(match[2]), bytes.byteLength - 1) : bytes.byteLength - 1;
    if (start > end) return new Response(null, { status: 416 });
    return new Response(bytes.slice(start, end + 1), {
        status: 206,
        headers: {
            "Content-Type": "audio/mpeg",
            "Content-Length": String(end - start + 1),
            "Content-Range": "bytes " + start + "-" + end + "/" + bytes.byteLength,
            "Accept-Ranges": "bytes"
        }
    });
}

self.addEventListener("fetch", event => {
    const request = event.request;
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    url.search = "";
    if (url.href === self.registration.scope) url.pathname += "index.html";
    if (!urls.has(url.href)) return;
    event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        const cached = await cache.match(url.href);
        if (!cached) return fetch(request);
        const range = request.headers.get("Range");
        return range && url.pathname.endsWith(".mp3") ? audioRange(cached, range) : cached;
    })());
});

// Audit every required entry, repairing only missing files. Do not mix in
// assets from an incoming release while it is waiting for activation.
async function verifyFiles() {
    const cache = await caches.open(cacheName);
    const results = await Promise.all([...urls].map(async url => {
        const response = await cache.match(url);
        if (response?.ok) return true;
        if (self.registration.waiting || self.registration.installing) return false;
        try {
            const fresh = await fetch(url, { cache: "reload" });
            if (!fresh.ok) return false;
            await cache.put(url, fresh);
            return true;
        } catch {
            return false;
        }
    }));
    return results.every(Boolean);
}

let checking;
self.addEventListener("message", event => {
    if (event.data?.type === "activate") event.waitUntil(self.skipWaiting());
    if (event.data?.type === "verify") {
        checking ??= verifyFiles().catch(() => false).finally(() => checking = null);
        event.waitUntil(checking.then(ready => event.source.postMessage({ type: "verified", ready })));
    }
});
