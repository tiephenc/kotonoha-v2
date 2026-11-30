// KOTONOHA 2.0 · dossier de sauvegarde LOCAL choisi par l'apprenant (File System Access API : Chrome, Edge et navigateurs
// Chromium de bureau ; ni Firefox, ni Safari, ni iPhone). Une sauvegarde complète vérifiée (format de backup.js) y est écrite
// automatiquement une fois par jour, hors de la base du navigateur : elle survit à l'effacement des données du site.
// Rotation des SEULS fichiers écrits ici (nom exact) : le plus récent de chacun des 7 derniers jours, 4 dernières semaines,
// 6 derniers mois. La poignée du dossier (pas une donnée d'étude) est gardée dans une petite base dédiée `kx2-dossier-sauvegarde` (hors de l'espace `kotonoha2-` des données).
// Limite : un fichier déjà écrit n'est pas réécrit quand un texte est ensuite effacé définitivement (comme un fichier téléchargé).

const BASE = 'kx2-dossier-sauvegarde', MAG = 'h', CLE = 'dossier';
export const dossierPossible = () => typeof globalThis.showDirectoryPicker === 'function';

const idb = (mode, f) => new Promise((res, rej) => {
  const o = indexedDB.open(BASE, 1);
  o.onupgradeneeded = () => o.result.createObjectStore(MAG);
  o.onerror = () => rej(o.error);
  o.onsuccess = () => { const db = o.result, t = db.transaction(MAG, mode), r = f(t.objectStore(MAG)); t.oncomplete = () => { db.close(); res(r?.result); }; t.onabort = () => { db.close(); rej(t.error); }; };
});
/** Poignée gardée, sans créer la base quand aucun dossier n'a jamais été choisi. */
export async function lireDossier() {
  if (!dossierPossible()) return null;
  try { if (indexedDB.databases && !(await indexedDB.databases()).some((d) => d.name === BASE)) return null; } catch { /* liste indisponible */ }
  return idb('readonly', (s) => s.get(CLE)).catch(() => null);
}
const garderDossier = (h) => idb('readwrite', (s) => (h ? s.put(h, CLE) : s.delete(CLE)));

/** Choix du dossier (geste de l'apprenant obligatoire). */
export async function choisirDossier() {
  const h = await globalThis.showDirectoryPicker({ id: 'kotonoha2-sauvegardes', mode: 'readwrite' });
  await garderDossier(h);
  return h;
}
export const oublierDossier = () => garderDossier(null);

/** Nom d'un fichier : préfixe par compte (8 premiers caractères de l'identifiant), date locale. */
export const prefixe = (account) => `kotonoha2-sauvegarde-${account ? `${String(account).slice(0, 8)}-` : ''}`;
const date = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Fichiers à garder parmi des dates `AAAA-MM-JJ` (pure, testée). @param {string[]} dates @returns {Set<string>} */
export function datesGardees(dates, c = { jours: 7, semaines: 4, mois: 6 }) {
  const tri = [...new Set(dates)].sort().reverse(), garde = new Set();
  const sem = (s) => { const d = new Date(`${s}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const prendre = (cle, n) => { const vus = new Set(); for (const s of tri) { const k = cle(s); if (vus.has(k)) continue; if (vus.size >= n) break; vus.add(k); garde.add(s); } };
  prendre((s) => s, c.jours); prendre(sem, c.semaines); prendre((s) => s.slice(0, 7), c.mois);
  if (tri[0]) garde.add(tri[0]);
  return garde;
}

/**
 * Écrit la sauvegarde du jour si elle manque (ou `force`), puis applique la rotation. Ne lève jamais.
 * @param {{account: string|null, construire: () => Promise<{text: string}>, now?: () => number, force?: boolean}} a
 * @returns {Promise<{etat: 'aucun'|'autorisation'|'a-jour'|'faite'|'echec', fichier?: string, retires?: number, message?: string}>}
 */
export async function ecrireDansDossier({ account, construire, now = () => Date.now(), force = false }) {
  try {
    const h = await lireDossier();
    if (!h) return { etat: 'aucun' };
    if ((await h.queryPermission({ mode: 'readwrite' })) !== 'granted') return { etat: 'autorisation', dossier: h.name };
    const p = prefixe(account), nom = `${p}${date(now())}.json`, re = new RegExp(`^${p.replace(/[-]/g, '\\-')}(\\d{4}-\\d{2}-\\d{2})\\.json$`);
    const existants = [];
    for await (const [n, e] of h.entries()) { const m = e.kind === 'file' && re.exec(n); if (m) existants.push(m[1]); }
    if (!force && existants.includes(date(now()))) return { etat: 'a-jour', fichier: nom, dossier: h.name };
    const { text } = await construire(); // sauvegarde complète déjà vérifiée (relue et contrôlée) par backupJournal
    const f = await h.getFileHandle(nom, { create: true }), w = await f.createWritable();
    await w.write(new Blob([text], { type: 'application/json' })); await w.close();
    // Relecture : le fichier écrit doit être identique au texte vérifié.
    if ((await (await f.getFile()).text()) !== text) return { etat: 'echec', message: 'fichier relu différent du texte écrit' };
    const garde = datesGardees([...existants, date(now())]);
    let retires = 0;
    for (const d of existants) if (!garde.has(d)) { await h.removeEntry(`${p}${d}.json`); retires++; }
    return { etat: 'faite', fichier: nom, retires, dossier: h.name };
  } catch (e) { return { etat: 'echec', message: e?.message || String(e) }; }
}

/** Demande l'autorisation d'écrire (geste de l'apprenant, après un redémarrage du navigateur). */
export async function autoriserDossier() {
  const h = await lireDossier();
  return !!h && (await h.requestPermission({ mode: 'readwrite' })) === 'granted';
}
