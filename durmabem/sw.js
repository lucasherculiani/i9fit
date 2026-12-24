/* Service Worker: faz o sistema abrir mesmo sem internet.
   - Arquivos do sistema (html/js/css): busca a versão nova na internet; se não houver conexão, usa a cópia salva.
   - Bibliotecas, fontes e imagens: usa a cópia salva (não mudam).
   Para publicar atualização não precisa mexer aqui. */
const CACHE = 'durmabem-v7';
const ARQUIVOS = [
  './', 'index.html', 'style.css', 'app.js', 'config.js', 'manifest.webmanifest',
  'lib/jspdf.umd.min.js', 'lib/jspdf.plugin.autotable.min.js',
  'lib/firebase-app-compat.js', 'lib/firebase-auth-compat.js', 'lib/firebase-firestore-compat.js',
  'fonts/poppins-latin-400-normal.woff2', 'fonts/poppins-latin-500-normal.woff2', 'fonts/poppins-latin-600-normal.woff2', 'fonts/poppins-latin-700-normal.woff2',
  'img/logo.png', 'img/logo.jpg', 'img/favicon.png', 'img/icon-192.png', 'img/icon-512.png'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const ESTATICO = /\/(lib|fonts|img)\//;
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.startsWith('/__/')) return;
  if (ESTATICO.test(url.pathname)) {
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; })));
    return;
  }
  e.respondWith(redePrimeiro(req));
});
async function redePrimeiro(req) {
  const cache = await caches.open(CACHE);
  const chave = new URL(req.url); chave.search = ''; chave.hash = '';
  try {
    const res = await Promise.race([
      fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
    ]);
    if (res.ok) cache.put(chave.href, res.clone());
    return res;
  } catch (err) {
    return (await cache.match(chave.href)) || (req.mode === 'navigate' && await cache.match('index.html')) || Response.error();
  }
}
