// KOTONOHA 2.0 · configuration PUBLIQUE du service de comptes et de synchronisation (projet Firebase dédié à la V2, Q-36).
// La clé d'API web de Firebase est publique par conception : elle identifie le projet, elle n'autorise rien. La sécurité repose
// sur les règles Firestore (`v2/firebase/firestore.rules`) et sur l'authentification. Aucun secret ici, jamais.
// Projet : `kotonoha-v2-sync`, offre gratuite Spark, Firestore `(default)` en `eur3`, fournisseur « Adresse e-mail/Mot de passe ».
// Le projet de la V1 (`kotonoha-8c959`) n'est jamais utilisé par la V2.
export const CONFIG_COMPTE = Object.freeze({
  projectId: 'kotonoha-v2-sync',
  apiKey: 'AIzaSyCaDQFu0xcSgst3QBMGR63eJk6dXzQzCio',
  authDomain: 'kotonoha-v2-sync.firebaseapp.com',
});

/** Projets refusés quoi qu'il arrive (V1, autres applications). */
export const PROJETS_INTERDITS = Object.freeze(['kotonoha-8c959', 'voltframe-app']);

/** Configuration utilisable, ou null (projet interdit ou champs invalides : l'application reste « sur cet appareil »). */
export function configValide(c = CONFIG_COMPTE) {
  if (!c || PROJETS_INTERDITS.includes(c.projectId)) return null;
  if (!/^[a-z0-9-]{4,40}$/.test(c.projectId || '') || !/^[A-Za-z0-9_-]{20,60}$/.test(c.apiKey || '')) return null;
  return c;
}
