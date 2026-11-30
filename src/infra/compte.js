// KOTONOHA 2.0 · service de comptes de l'application réelle : session, démarrage avec synchronisation, connexion, création,
// reconnexion après expiration, déconnexion, mot de passe oublié. Auth et Firestore par l'API REST (auth.js, remote-firestore.js).
//
// Où vivent les choses (SEC-02) :
//   - `localStorage['kotonoha2.compte']` : l'identifiant du compte ACTIF sur cet appareil (pas un jeton, pas une adresse) ;
//   - la session (jetons, adresse) : base IndexedDB du compte (`kotonoha2-u-<uid>`, méta `session`) ;
//   - les données d'étude : une base par compte ; la base sans compte (`kotonoha2-local`) n'est jamais effacée par une connexion.
// Changer de compte (connexion, déconnexion) recharge la page : chaque base est ouverte par la coquille au démarrage.
// Une session expirée ne bascule JAMAIS en local en silence (SEC-01) : la synchronisation passe en « session expirée » et
// l'écran Compte propose de se reconnecter, sur le même compte.
import { firebaseAuth, sessionStorageOf, checkPassword, MIN_PASSWORD } from './auth.js';
import { firestoreRemote, POLITIQUE_SPARK } from './remote-firestore.js';
import { openIdbStore, dbName } from './store-idb.js';
import { CONFIG_COMPTE, configValide } from './config-compte.js';

export { MIN_PASSWORD, checkPassword };
export const CLE_COMPTE = 'kotonoha2.compte';
/** Rattachement demandé à la connexion : `{uid}` ; exécuté une fois au démarrage suivant (sync-rattachement.js). */
export const CLE_RATTACHER = 'kotonoha2.rattacher';
const UID = /^[A-Za-z0-9]{1,128}$/;
const typed = (code, message) => Object.assign(new Error(message), { code });

const lire = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const ecrire = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch { return false; } };
export const compteActif = () => { const u = lire(CLE_COMPTE); return u && UID.test(u) ? u : null; };

let service = null;
/** Service de comptes de cette page (null : non configuré, ou contexte de test qui fournit son propre port). */
export const serviceCompte = () => service;

/**
 * Crée le service et prépare le démarrage. Sans configuration valide : null (l'application reste « sur cet appareil »).
 * Avec un compte actif dont la session est trouvée : `{account, remote}` à passer à `demarrer`. Aucune requête réseau ici.
 * @param {{config?: any, fetch?: typeof fetch}} [o]
 * @returns {Promise<{account: string|null, remote: any}>}
 */
export async function preparerCompte({ config = CONFIG_COMPTE, fetch: f } = {}) {
  const cfg = configValide(config);
  if (!cfg) return { account: null, remote: null };
  const uid = compteActif();
  let auth = null, store = null, etat = { connecte: false };
  if (uid) {
    try {
      store = await openIdbStore(dbName(uid));
      auth = firebaseAuth({ apiKey: cfg.apiKey, ...(f ? { fetch: f } : {}), storage: sessionStorageOf(store) });
      const s = await auth.restore();
      if (!s || s.uid !== uid) { store.close(); store = null; auth = null; ecrire(CLE_COMPTE, null); } // pointeur périmé : sans compte
      else etat = { connecte: true, uid, email: s.email, expiree: s.expired };
    } catch { auth = null; }
  }
  const remote = auth ? firestoreRemote({ projectId: cfg.projectId, uid, apiKey: cfg.apiKey, getToken: () => auth.getToken(), politique: POLITIQUE_SPARK, ...(f ? { fetch: f } : {}) }) : null;
  service = creerService({ cfg, f, auth, store, etat, remote });
  return { account: etat.connecte ? uid : null, remote };
}

function creerService({ cfg, f, auth, store, etat, remote }) {
  const ecouteurs = new Set();
  const changer = () => { for (const x of ecouteurs) x(); };
  /** Connexion ou création sur un compte NOUVEAU pour cette page : session enregistrée dans la base du compte, puis rechargement. */
  async function ouvrirSur(action, email, password, rattacher) {
    let memoire = null;
    const tmp = firebaseAuth({ apiKey: cfg.apiKey, ...(f ? { fetch: f } : {}), storage: { get: async () => memoire, set: async (s) => { memoire = s; }, clear: async () => { memoire = null; } } });
    const r = await tmp[action](email, password);
    if (!UID.test(r.uid)) throw typed('refused', 'Identifiant de compte inattendu.');
    const st = await openIdbStore(dbName(r.uid));
    try { await st.setMeta('session', memoire); } finally { st.close(); }
    if (!ecrire(CLE_COMPTE, r.uid)) throw typed('stockage', 'Le navigateur refuse d’enregistrer le compte actif (stockage local indisponible).');
    ecrire(CLE_RATTACHER, rattacher ? JSON.stringify({ uid: r.uid }) : null);
    return { uid: r.uid, email: r.email, recharger: true };
  }
  return {
    configure: true,
    get etat() { return { ...etat }; },
    get remote() { return remote; },
    on(x) { ecouteurs.add(x); return () => ecouteurs.delete(x); },
    /** @param {string} email @param {string} password @param {{rattacher?: boolean}} [o] */
    connecter: (email, password, { rattacher = false } = {}) => ouvrirSur('signIn', String(email || '').trim(), password, rattacher),
    creer: (email, password, { rattacher = false } = {}) => ouvrirSur('signUp', String(email || '').trim(), password, rattacher),
    /** Session expirée : nouvelle connexion sur le MÊME compte (aucun rechargement, la synchronisation reprend). */
    async reconnecter(password) {
      if (!auth || !etat.email) throw typed('refused', 'Aucun compte à reconnecter.');
      const r = await auth.signIn(etat.email, password);
      if (r.uid !== etat.uid) { await auth.signOut(); throw typed('refused', 'Ce mot de passe ouvre un autre compte.'); }
      etat = { ...etat, expiree: false }; changer();
      return r;
    },
    /** Déconnexion de cet appareil : jetons oubliés ; les données du compte restent dans sa base, retrouvées à la reconnexion. */
    async deconnecter() {
      try { await auth?.signOut(); } finally { ecrire(CLE_COMPTE, null); ecrire(CLE_RATTACHER, null); }
      return { recharger: true };
    },
    oublie: (email) => {
      const a = auth || firebaseAuth({ apiKey: cfg.apiKey, ...(f ? { fetch: f } : {}) });
      return a.sendPasswordReset(String(email || '').trim());
    },
    /** La session a-t-elle encore ses jetons ? */
    get active() { return !!auth?.active; },
    fermer() { store?.close(); },
  };
}

/** Rattachement demandé pour ce compte ? Le lit et l'efface (une seule exécution). @param {string} uid */
export function prendreRattachement(uid) {
  const v = lire(CLE_RATTACHER);
  if (!v) return false;
  ecrire(CLE_RATTACHER, null);
  try { return JSON.parse(v)?.uid === uid; } catch { return false; }
}
