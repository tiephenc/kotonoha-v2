// KOTONOHA 2.0 · planification des sauvegardes distantes (infra/sauvegarde-distante.js) : un maillon par jour au plus, quand le
// compte est connecté et qu'il y a du nouveau ; au démarrage (après un court délai), toutes les heures, et quand la page est
// masquée. Ne lève jamais : l'état est rapporté (événement `kx:sauvegarde-distante`) et affiché dans les réglages.
import { sauvegarderMaintenant, etatDistant } from '../infra/sauvegarde-distante.js';

const jour = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/**
 * @param {{journal: any, remote: any, corpus?: () => Promise<any>, now?: () => number, force?: boolean}} a
 * @returns {Promise<{etat: 'indisponible'|'vide'|'a-jour'|'rien'|'faite'|'reprise'|'echec', at?: number, code?: string, message?: string}>}
 */
export async function sauvegardeDistanteSiBesoin({ journal, remote, corpus = async () => null, now = () => Date.now(), force = false }) {
  try {
    if (typeof remote?.createSauvegarde !== 'function') return { etat: 'indisponible' };
    if (!journal?.ops?.length) return { etat: 'vide' };
    const e = await etatDistant(journal.store), enCours = await journal.store.getMeta('sauvd:en-cours');
    if (!force && !enCours && e && jour(e.at) === jour(now())) return { etat: 'a-jour', at: e.at };
    const r = await sauvegarderMaintenant({ journal, remote, corpus: await corpus(), t: now() });
    return { etat: r.etat, at: r.tete?.at ?? e?.at };
  } catch (x) { return { etat: 'echec', code: x?.code || 'erreur', message: x?.message || String(x) }; }
}

/**
 * @param {{journal: any, remote: any, corpus?: () => Promise<any>, now?: () => number, rapport?: (r: any) => void, delaiMs?: number}} a
 * @returns {{maintenant: () => Promise<any>, arreter: () => void}}
 */
export function planifierSauvegardeDistante({ journal, remote, corpus, now = () => Date.now(), rapport = () => {}, delaiMs = 30_000 }) {
  let enCours = null;
  const tourner = (force = false) => (enCours ??= sauvegardeDistanteSiBesoin({ journal, remote, corpus, now, force }).then((r) => { enCours = null; rapport(r); return r; }));
  const t0 = setTimeout(() => tourner(), delaiMs);
  const h = setInterval(() => tourner(), 3600_000);
  const vis = () => { if (document.visibilityState === 'hidden') tourner(); };
  globalThis.document?.addEventListener('visibilitychange', vis);
  return { maintenant: () => tourner(true), arreter: () => { clearTimeout(t0); clearInterval(h); globalThis.document?.removeEventListener('visibilitychange', vis); } };
}
