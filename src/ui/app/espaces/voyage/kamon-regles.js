// KOTONOHA 2 · conditions d'obtention des kamon dans la V2, DÉRIVÉES du journal (un kamon n'est jamais « donné » : il est calculé).
// La V1 (app/kamon.js) accordait chaque kamon selon une règle `unlock` ; on garde les mêmes clés et on les transpose sur les données du
// journal (voir voyage-progression.js). Les clés de la V1 restent dans kamon-donnees.js ; ce module porte les règles et les libellés V2.
// Aucun kamon ne mesure un niveau de japonais, aucun ne se perd, les jours d'étude n'ont pas à être consécutifs.
import { modulesTermines, niveauAvancement, NB_MODULES } from './voyage-progression.js';

const pl = (n, s, p = s + 's') => (n > 1 ? p : s);

/** Règles par clé `unlock` : { mesure(bilan, ctx) -> nombre, cible, besoin (texte V2), unite }. `ctx.destinations` : destinations atteintes / total. */
export const REGLES = Object.freeze({
  first: { cible: 1, unite: 'leçon', mesure: (b) => b.leconsMarquees.size, besoin: 'Marquer une première leçon comme étudiée' },
  days3: { cible: 3, unite: 'jours', mesure: (b) => b.joursEtude, besoin: 'Étudier trois jours (pas forcément de suite)' },
  days7: { cible: 7, unite: 'jours', mesure: (b) => b.joursEtude, besoin: 'Étudier sept jours (pas forcément de suite)' },
  days30: { cible: 30, unite: 'jours', mesure: (b) => b.joursEtude, besoin: 'Étudier trente jours (pas forcément de suite)' },
  days100: { cible: 100, unite: 'jours', mesure: (b) => b.joursEtude, besoin: 'Étudier cent jours (pas forcément de suite)' },
  r100: { cible: 100, unite: 'réponses', mesure: (b) => b.reponses, besoin: 'Enregistrer 100 réponses sur le site' },
  r1000: { cible: 1000, unite: 'réponses', mesure: (b) => b.reponses, besoin: 'Enregistrer 1 000 réponses sur le site' },
  r5000: { cible: 5000, unite: 'réponses', mesure: (b) => b.reponses, besoin: 'Enregistrer 5 000 réponses sur le site' },
  // Le dernier kamon de modules (clé V1 « mod24 ») demande TOUS les modules du cursus : il arrive avec la fin du parcours.
  ...Object.fromEntries([1, 3, 6, 9, 12, 15, 18, 21, 24].map((n) => [`mod${n}`, {
    cible: n === 24 ? NB_MODULES : n, unite: 'modules', mesure: (b) => modulesTermines(b.leconsMarquees),
    besoin: n === 24 ? `Terminer les ${NB_MODULES} modules du parcours, du N4 au N2 (leçons marquées comme étudiées)` : n === 1 ? 'Terminer toutes les leçons d’un premier module (marquées comme étudiées)' : `Terminer toutes les leçons de ${n} modules (marquées comme étudiées)`,
  }])),
  exam: { cible: 1, unite: 'réponse d’examen', mesure: (b) => b.evaluations, besoin: 'Répondre à une série d’examen blanc (réponses de simulation ou d’évaluation)' },
  lvN4: { cible: 1, unite: 'niveau', mesure: (b) => niveauMesure('N4', b), besoin: 'Terminer tous les modules du niveau N4', detail: (b) => niveauDetail('N4', b) },
  lvN3: { cible: 1, unite: 'niveau', mesure: (b) => niveauMesure('N3', b), besoin: 'Terminer tous les modules du niveau N3', detail: (b) => niveauDetail('N3', b) },
  lvN2: { cible: 1, unite: 'niveau', mesure: (b) => niveauMesure('N2', b), besoin: 'Terminer tous les modules du niveau N2', detail: (b) => niveauDetail('N2', b) },
  deck: { cible: 20, unite: 'cartes', mesure: (b) => b.anki, besoin: 'Réviser au moins vingt cartes d’un paquet Anki importé' },
  cm100: { cible: 100, unite: 'mots', mesure: (b) => b.motsM4, besoin: 'Consolider 100 facettes de mots (état M4 ou plus) dans le vocabulaire' },
  voyage: { cible: 1, unite: 'voyage', mesure: (b, c) => (c && c.voyageComplet ? 1 : 0), besoin: 'Atteindre toutes les destinations du voyage', detail: (b, c) => (c ? `${c.destinationsAtteintes} sur ${c.destinationsTotal} destinations` : '') },
});
const niveauMesure = (niv, b) => { const a = niveauAvancement(niv, b.leconsMarquees); return a.total > 0 && a.fait === a.total ? 1 : 0; };
const niveauDetail = (niv, b) => { const a = niveauAvancement(niv, b.leconsMarquees); return `${a.fait} sur ${a.total} ${pl(a.total, 'module')}`; };

/**
 * Statut de chaque kamon, dans l'ordre donné.
 * @param {{id: string, unlock: string, need: string}[]} kamon @param {any} bilan
 * @param {{voyageComplet?: boolean, destinationsAtteintes?: number, destinationsTotal?: number}} [ctx]
 * @returns {{id: string, obtenu: boolean, n: number, cible: number, unite: string, besoin: string, detail: string}[]}
 */
export function statutsKamon(kamon, bilan, ctx = {}) {
  return kamon.map((k) => {
    const r = REGLES[k.unlock];
    if (!r) return { id: k.id, obtenu: false, n: 0, cible: 1, unite: '', besoin: k.need, detail: '' };
    const n = Math.min(r.mesure(bilan, ctx), r.cible);
    return { id: k.id, obtenu: n >= r.cible, n, cible: r.cible, unite: r.unite, besoin: r.besoin, detail: r.detail ? r.detail(bilan, ctx) : '' };
  });
}
export { NB_MODULES };

/**
 * Dates d'obtention d'ORIGINE (V1 : `S.g.kamon`, ou dates des anciens badges `S.g.badges`) : quand une migration les aura importées, elles
 * pourront être passées ici. Fonction pure : la liste est FACULTATIVE (absente ou vide : les statuts sont rendus inchangés) et rien n'est
 * inventé. Une date valide (nombre entier de millisecondes ≥ 0) pour un kamon connu le marque obtenu (il l'était dans la V1 : on ne perd
 * rien) et la rend disponible dans `obtenuLe`. Une date invalide ou un identifiant inconnu est ignoré.
 * @param {ReturnType<typeof statutsKamon>} statuts
 * @param {Record<string, number> | {id: string, t: number}[] | null | undefined} dates
 */
export function appliquerDatesOrigine(statuts, dates) {
  if (!dates) return statuts;
  const table = new Map();
  const ajouter = (id, t) => { if (typeof id === 'string' && Number.isSafeInteger(t) && t >= 0) table.set(id, t); };
  if (Array.isArray(dates)) for (const d of dates) { if (d) ajouter(d.id, d.t); } else if (typeof dates === 'object') for (const [id, t] of Object.entries(dates)) ajouter(id, t);
  if (!table.size) return statuts;
  return statuts.map((s) => (table.has(s.id) ? { ...s, obtenu: true, obtenuLe: table.get(s.id), origine: true } : s));
}
