// KOTONOHA 2.0 · service worker (généré par v2/tools/publication.mjs : version et liste des fichiers publiés).
// - Un cache par version publiée (« k2v2-<commit> ») : code, styles, catalogue et données vérifiées par empreinte forment un tout
//   cohérent ; une nouvelle version est installée à côté, puis activée seulement quand l'apprenant l'accepte (message « activer »)
//   ou à la prochaine ouverture. Préfixe distinct de la V1 (« kotonoha- »), dont le nettoyage ne touche donc pas ces caches.
// - Ambiances sonores : mises en cache à la première écoute (« k2v2-sons »), gardées d'une version à l'autre.
// - Seules les requêtes GET de la portée de l'application sont servies : comptes, synchronisation et services distants passent
//   toujours par le réseau. Les données de l'apprenant (IndexedDB) ne sont jamais concernées.
const VERSION = 'c7abb2fd0622';
const CACHE = `k2v2-${VERSION}`;
const SONS = 'k2v2-sons';
const FICHIERS = ["diagnostic.html","donnees/catalogue-n1/n1.json","donnees/catalogue-n5/n5.json","donnees/catalogue-v1/RAPPORT-EXTRACTION.json","donnees/catalogue-v1/v1-ankid.json","donnees/catalogue-v1/v1-ecoutes.json","donnees/catalogue-v1/v1-exemples.json","donnees/catalogue-v1/v1-grammaire.json","donnees/catalogue-v1/v1-jmv.json","donnees/catalogue-v1/v1-kanji.json","donnees/catalogue-v1/v1-kvg.json","donnees/catalogue-v1/v1-lectures.json","donnees/catalogue-v1/v1-ordonner.json","donnees/catalogue-v1/v1-quiz.json","donnees/catalogue-v1/v1-tables.json","donnees/catalogue-v1/v1-unites.json","donnees/catalogue-v1/v1-vocabulaire.json","donnees/controles/AC-N2-L1.json","donnees/controles/AC-N3-L1.json","donnees/controles/AC-N3-L2.json","donnees/controles/AC-N3-L3.json","donnees/controles/AC-N4-L1.json","donnees/controles/AC0-N2.json","donnees/controles/AC0-N3.json","donnees/controles/AC0-N4-L1.json","donnees/controles/AC0-N4.json","donnees/controles/AC0-NIV0.json","donnees/controles/LOT-N2-L1.json","donnees/controles/LOT-N3-L1.json","donnees/controles/LOT-N3-L2.json","donnees/controles/LOT-N3-L3.json","donnees/controles/LOT-N3-L4.json","donnees/controles/LOT-N4-L1.json","donnees/corrections/CORRECTIONS.json","donnees/identifiants-bloques-1890.tsv","donnees/niv0/kana-traces.json","donnees/niv0/kana.json","donnees/niv0/mots-longueurs.json","focus.html","index.html","src/app/etude.js","src/app/hors-ligne-config.js","src/app/hors-ligne.js","src/app/journal.js","src/app/open.js","src/app/reponses.js","src/core/alias.js","src/core/anki.js","src/core/banque-items.js","src/core/bloques.js","src/core/canon.js","src/core/catalogue.js","src/core/consolidation.js","src/core/controle-ac0.js","src/core/corrections.js","src/core/derive.js","src/core/examen-entrainement.js","src/core/exercices.js","src/core/focus.js","src/core/fsrs.js","src/core/generation-items.js","src/core/hlc.js","src/core/ids.js","src/core/indicateurs.js","src/core/kana-trace.js","src/core/kana-yoon.js","src/core/melange.js","src/core/migration-v1-controle.js","src/core/migration-v1-etat.js","src/core/migration-v1.js","src/core/niv0-ecriture.js","src/core/niv0-items.js","src/core/niv0-lecon.js","src/core/objects.js","src/core/ops.js","src/core/parcours.js","src/core/pause-jeux.js","src/core/pause.js","src/core/positionnement.js","src/core/revision.js","src/core/selection-evaluation.js","src/core/statut-niveau.js","src/infra/anki-store.js","src/infra/auth.js","src/infra/backup.js","src/infra/catalogue-fetch.js","src/infra/effacement-etat.js","src/infra/effacement.js","src/infra/import/import-worker.js","src/infra/import/import.js","src/infra/import/lecture-anki.js","src/infra/import/zip-flux.js","src/infra/migration-v1.js","src/infra/remote-firestore.js","src/infra/storage.js","src/infra/store-idb.js","src/infra/store-memory.js","src/infra/suppression-compte.js","src/infra/sync.js","src/infra/verrou.js","src/ui/app/amorce.js","src/ui/app/anki-etat.js","src/ui/app/anki-lecon.js","src/ui/app/anki-rendu.js","src/ui/app/app.css","src/ui/app/composants-app.js","src/ui/app/coquille.js","src/ui/app/dom.js","src/ui/app/donnees-ecriture.js","src/ui/app/effacement-etats.js","src/ui/app/graine.js","src/ui/app/routeur.js","src/ui/app/sauvegarde.js","src/ui/app/support.js","src/ui/app/synchro.js","src/ui/app/validation.js","src/ui/app/voix.js","src/ui/app/vue-anki.js","src/ui/app/vue-compte.js","src/ui/app/vue-effacement.js","src/ui/app/vue-examen.js","src/ui/app/vue-exercices.js","src/ui/app/vue-focus.js","src/ui/app/vue-kana-ecriture.js","src/ui/app/vue-kana.js","src/ui/app/vue-lecon.js","src/ui/app/vue-parcours.js","src/ui/app/vue-pause.js","src/ui/app/vue-positionnement.js","src/ui/app/vue-reglages.js","src/ui/app/vue-revision.js","src/ui/app/zone-trace.js","src/ui/carillon.js","src/ui/composants-2.css","src/ui/composants-2.js","src/ui/composants.css","src/ui/composants.js","src/ui/diagnostic.css","src/ui/diagnostic.js","src/ui/focus.css","src/ui/focus.js","src/ui/jetons.css","src/ui/pause-jeux.js","src/ui/pause-prefs.js","src/ui/pause.css","src/ui/pause.js","vendor/fzstd.js","vendor/sql-wasm.js","vendor/sql-wasm.wasm"];
const PORTEE = new URL('./', self.location).href;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(new URL(f, PORTEE).href, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('k2v2-') && k !== CACHE && k !== SONS).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (e) => { if (e.data?.type === 'activer') self.skipWaiting(); });

const mettreEnCache = (nom, req, res) => { if (res.ok && res.type === 'basic') { const copie = res.clone(); caches.open(nom).then((c) => c.put(req, copie)); } return res; };

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(PORTEE)) return;
  const chemin = req.url.slice(PORTEE.length).split(/[?#]/)[0];
  if (chemin === 'VERSION.json' || chemin === 'sw.js') return; // toujours le réseau
  if (chemin.startsWith('sons/')) {
    e.respondWith(caches.open(SONS).then((c) => c.match(req)).then((hit) => hit || fetch(req).then((res) => mettreEnCache(SONS, req, res))));
    return;
  }
  // navigation : la coquille de cette version (« ./ » et « ./index.html » sont la même page)
  const cle = req.mode === 'navigate' && (chemin === '' || chemin === 'index.html') ? new URL('index.html', PORTEE).href : req;
  e.respondWith(caches.open(CACHE)
    .then((c) => c.match(cle, { ignoreSearch: true }))
    .then((hit) => hit || fetch(req).then((res) => mettreEnCache(CACHE, req, res)))
    .catch(() => (req.mode === 'navigate'
      ? new Response('<!doctype html><meta charset="utf-8"><title>KOTONOHA</title><p>KOTONOHA n’est pas encore disponible hors ligne sur cet appareil : ouvrez-le une fois avec une connexion.</p>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      : Response.error())));
});
