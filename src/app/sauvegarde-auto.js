// KOTONOHA 2.0 · sauvegardes automatiques sur l'appareil (08 §10.1, D-08) et rappel d'export.
// - Un maillon par jour au plus, au démarrage puis toutes les heures, quand le journal contient des opérations :
//   `autoBackup` (infra/backup.js) ajoute les opérations nouvelles, applique la rotation (7 jours, 4 semaines,
//   12 mois) et vérifie toute la chaîne. Chaque point conservé est restaurable par union (rien n'est retiré).
// - Ces points vivent dans la même base que le journal : ils protègent d'une erreur ou d'une corruption, pas
//   d'un effacement des données du site par le navigateur. Seul un fichier téléchargé (ou la synchronisation)
//   protège de cela : d'où le rappel d'export, mémorisé par appareil (localStorage, facultatif).
import { autoBackup, chainOf, chainPoint } from '../infra/backup.js';

const jour = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const CLE_DERNIER_EXPORT = 'kotonoha2.dernier-export';
export const RAPPEL_EXPORT_JOURS = 7;

/**
 * Fait le maillon du jour s'il manque. Ne lève jamais : renvoie un état.
 * @param {any} journal @param {number} t
 * @returns {Promise<{etat: 'vide'|'a-jour'|'faite'|'chaine-invalide'|'echec', erreurs?: string[], message?: string}>}
 */
export async function sauvegardeAutoSiBesoin(journal, t) {
  try {
    if (!journal?.ops?.length || !journal.store?.listBackups) return { etat: 'vide' };
    const liens = chainOf(await journal.store.listBackups());
    const dernier = liens[liens.length - 1];
    if (dernier && jour(dernier.at) === jour(t)) return { etat: 'a-jour' };
    const r = await autoBackup(journal, t);
    return r.check.ok ? { etat: 'faite' } : { etat: 'chaine-invalide', erreurs: r.check.errors };
  } catch (e) { return { etat: 'echec', message: e?.message || String(e) }; }
}

/**
 * Points de restauration automatiques, du plus récent au plus ancien.
 * @param {any} journal @returns {Promise<{index: number, at: number, operations: number}[]>}
 */
export async function pointsAuto(journal) {
  const liens = chainOf(await journal.store.listBackups());
  return liens.map((l, i) => ({ index: i, at: l.at, operations: l.cum?.count ?? 0 })).reverse();
}

/** Sauvegarde complète (objet vérifiable) correspondant au point `index` de la chaîne. @param {any} journal @param {number} index */
export async function sauvegardeDuPoint(journal, index) {
  const liens = chainOf(await journal.store.listBackups());
  if (!liens[index]) throw new Error('point de restauration introuvable');
  return chainPoint(liens, index, { account: journal.account, dev: journal.dev });
}

/**
 * Lance la planification : au démarrage, toutes les heures, et quand l'apprenant quitte la page (onglet masqué,
 * application en arrière-plan sur mobile), pour que le travail d'une séance ait son point le jour même.
 * @param {() => any} getJournal @param {() => number} now @param {(r: any) => void} [rapport]
 */
export function planifierSauvegardeAuto(getJournal, now, rapport = () => {}) {
  let enCours = null;
  const tourner = () => (enCours ??= sauvegardeAutoSiBesoin(getJournal(), now()).then((r) => { enCours = null; rapport(r); return r; }));
  tourner();
  globalThis.document?.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') tourner(); });
  return setInterval(tourner, 3600_000);
}

// ——— Rappel d'export (par appareil ; absent ou illisible = jamais exporté) ———
export function noterExport(t = Date.now()) { try { localStorage.setItem(CLE_DERNIER_EXPORT, String(t)); } catch { /* stockage indisponible : le rappel restera affiché */ } }
export function dernierExport() { try { const v = Number(localStorage.getItem(CLE_DERNIER_EXPORT)); return Number.isFinite(v) && v > 0 ? v : null; } catch { return null; } }

/**
 * Faut-il rappeler de télécharger une sauvegarde ? Oui s'il y a du travail enregistré et aucun export depuis
 * `RAPPEL_EXPORT_JOURS` jours (ou jamais), sauf si la synchronisation protège déjà les données.
 * @param {{operations: number, dernier: number|null, now: number, synchronise?: boolean}} a
 */
export function rappelExport({ operations, dernier, now, synchronise = false }) {
  if (synchronise || operations === 0) return null;
  if (dernier == null) return { jours: null };
  const jours = Math.floor((now - dernier) / 864e5);
  return jours >= RAPPEL_EXPORT_JOURS ? { jours } : null;
}
