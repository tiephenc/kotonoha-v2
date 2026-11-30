// KOTONOHA 2.0 · rattachement, à la connexion, du travail fait SANS compte sur cet appareil (base `kotonoha2-local`) au compte.
// Choix explicite de l'apprenant (case cochée à la connexion). Passe par le chemin vérifié des sauvegardes : copie complète vérifiée
// de la base sans compte, aperçu, copie préalable du compte, ajout par UNION (rien n'est retiré, ni dans le compte ni dans la base
// sans compte, qui reste intacte), opération `restore` tracée. Les opérations ajoutées partent ensuite par la synchronisation.
// Les fiches Anki importées sans compte sont ajoutées au corpus du compte par union, de la même façon.
import { openLocal } from './open.js';
import { backupJournal, planRestore, applyRestore } from '../infra/backup.js';
import { openAnkiStore, ankiDbName } from '../infra/anki-store.js';
import { newId } from '../core/ids.js';

/** Corpus Anki sans compte, sans créer la base s'il n'existe pas. */
async function corpusSansCompte() {
  try { if (indexedDB.databases && !(await indexedDB.databases()).some((d) => d.name === ankiDbName(null))) return null; } catch { /* liste indisponible : on ouvre */ }
  const st = await openAnkiStore(null);
  try { const c = await st.exporter(); return c.versions?.length ? c : null; } finally { st.close(); }
}

/**
 * @param {{journal: any, now?: () => number}} ctx journal du compte ouvert par la coquille
 * @returns {Promise<{etat: 'vide'|'fait'|'refuse', ajoutees?: number, cartes?: number, message?: string}>}
 */
export async function rattacherTravailLocal({ journal, now = () => Date.now() }) {
  if (typeof journal?.account !== 'string') return { etat: 'refuse', message: 'aucun compte ouvert' };
  const local = await openLocal({ account: null, now });
  try {
    const corpus = await corpusSansCompte();
    if (!local.ops.length && !corpus) return { etat: 'vide' };
    const t = now();
    let ajoutees = 0, cartes = 0;
    if (local.ops.length) {
      const { backup } = await backupJournal(local, t, 'complete', { corpus });
      const plan = await planRestore(journal, backup, { adopterSansCompte: true });
      if (!plan.ok) return { etat: 'refuse', message: plan.message };
      const r = await applyRestore(journal, plan, t);
      if (!r.ok) return { etat: 'refuse', message: r.message };
      ajoutees = r.added.length;
    }
    if (corpus) {
      const st = await openAnkiStore(journal.account);
      try {
        const a = await st.restaurer(corpus); cartes = a.cartes;
        await st.ajouterJournal({ id: newId('ku', 'imp', t), t, action: 'restauration', versions: a.versions, cartes: a.cartes, revisions: a.revisions });
      } finally { st.close(); }
    }
    return { etat: 'fait', ajoutees, cartes };
  } finally { local.close(); }
}
