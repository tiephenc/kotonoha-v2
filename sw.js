// KOTONOHA a déménagé vers https://tiephenc.github.io/kotonoha/ : ce service worker remplace l'ancien, retire des caches les seules
// copies de l'ancienne adresse (/kotonoha-v2/ ; les caches sont partagés avec le site actuel, qui n'est jamais touché), se désinscrit
// et recharge les onglets ouverts, qui suivent alors la redirection.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const portee = self.registration.scope;
  for (const nom of await caches.keys()) {
    const c = await caches.open(nom);
    for (const req of await c.keys()) if (req.url.startsWith(portee)) await c.delete(req);
  }
  await self.registration.unregister();
  for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
})()));
