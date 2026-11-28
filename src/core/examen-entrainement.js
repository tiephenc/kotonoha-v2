// KOTONOHA 2.0 · examen d'entraînement d'un niveau (étude personnelle). Domaine pur.
// Structure d'épreuve (quatre parties, consignes, corrigé expliqué, résultat par partie), mais AUCUNE note certifiée :
// un examen noté ou une simulation n'admet que des items de niveau vérifié (`selectionnerExamen`, Q-12), ce que le corpus
// n'a pas. Les items passent donc par `selectionner` en mode `personnel`, comme l'étude personnelle, et sont étiquetés.
// Lecture et écoute : on tire des textes et des dialogues entiers, chacun avec toutes ses questions, comme à l'épreuve.
import { selectionner } from './selection-evaluation.js';
import { rattacherPerso } from './exercices.js';

/** Parties de l'examen d'entraînement, dans l'ordre de l'épreuve. `n` : nombre de questions visé ; `minutes` : durée indicative. */
export const PARTIES_EXAMEN = Object.freeze([
  Object.freeze({ cle: 'langue', titre: 'Vocabulaire, kanji et grammaire', n: 15, minutes: 15,
    consigne: 'Pour chaque question, choisissez la réponse qui convient le mieux.' }),
  Object.freeze({ cle: 'ordre', titre: 'Construction de phrases', n: 5, minutes: 5,
    consigne: 'Remettez les éléments dans l’ordre pour former une phrase correcte.' }),
  Object.freeze({ cle: 'lecture', titre: 'Compréhension écrite', n: 6, minutes: 15,
    consigne: 'Lisez chaque texte, puis répondez aux questions qui le suivent.' }),
  Object.freeze({ cle: 'ecoute', titre: 'Compréhension orale', n: 4, minutes: 10,
    consigne: 'Écoutez chaque dialogue (ou lisez sa transcription si la voix n’est pas disponible), puis répondez.' }),
]);

/** Partie d'un item du catalogue. */
export function partieDe(it) {
  if (it.type === 'ordonner') return 'ordre';
  if (it.source === 'lecture') return 'lecture';
  if (it.source === 'ecoute') return 'ecoute';
  return 'langue'; // quiz des leçons, items « vocabulaire », « kanji », « grammaire » des unités d'entraînement aux formats
}

/** Regroupe des items par support (texte ou dialogue), dans l'ordre d'apparition. */
function parSupport(items) {
  const m = new Map();
  for (const it of items) { const k = it.support?.cle ?? it.id; if (!m.has(k)) m.set(k, []); m.get(k).push(it); }
  return [...m.values()];
}

/**
 * Compose un examen d'entraînement à partir de tous les items d'un niveau.
 * @param {any[]} pool @param {{graine: any}} o
 * @returns {{parties: {cle: string, titre: string, consigne: string, minutes: number, items: any[]}[], total: number, complet: boolean, manques: string[]}}
 */
export function composerExamen(pool, { graine }) {
  if (graine === undefined || graine === null || graine === '') throw new Error('graine obligatoire');
  // Admissibles en étude personnelle, dans un ordre tiré de la graine (aucun item n'est ajouté ni modifié).
  const admis = selectionner(pool, { mode: 'personnel', n: pool.length, graine: `${graine}|examen` }).items;
  const manques = [];
  const parties = PARTIES_EXAMEN.map((p) => {
    const candidats = admis.filter((it) => partieDe(it) === p.cle);
    let items;
    if (p.cle === 'lecture' || p.cle === 'ecoute') {
      // supports entiers, tirés dans l'ordre mélangé, jusqu'à atteindre le nombre visé
      items = [];
      for (const g of parSupport(candidats)) { if (items.length >= p.n) break; items.push(...g); }
    } else items = candidats.slice(0, p.n);
    if (items.length < p.n) manques.push(`${p.titre} : ${items.length} question(s) disponible(s) pour ${p.n}`);
    return { cle: p.cle, titre: p.titre, consigne: p.consigne, minutes: p.minutes, items: items.map((it) => (it.statut === 'verifie' ? it : rattacherPerso(it))) };
  }).filter((p) => p.items.length > 0);
  const total = parties.reduce((s, p) => s + p.items.length, 0);
  return { parties, total, complet: manques.length === 0, manques };
}

/**
 * Résultat indicatif : par partie et global, avec la liste des questions manquées par leçon.
 * @param {{parties: {cle: string, titre: string, items: any[]}[]}} ex @param {Map<string, boolean>} justes id → juste
 */
export function resultatExamen(ex, justes) {
  const parties = ex.parties.map((p) => {
    const ok = p.items.filter((it) => justes.get(it.id) === true).length;
    return { cle: p.cle, titre: p.titre, justes: ok, total: p.items.length, taux: p.items.length ? ok / p.items.length : 0 };
  });
  const tous = ex.parties.flatMap((p) => p.items);
  const manqueesParLecon = new Map();
  for (const it of tous) if (justes.get(it.id) !== true) manqueesParLecon.set(it.lecon, (manqueesParLecon.get(it.lecon) ?? 0) + 1);
  const ok = parties.reduce((s, p) => s + p.justes, 0);
  return { parties, justes: ok, total: tous.length, taux: tous.length ? ok / tous.length : 0, manqueesParLecon: [...manqueesParLecon].sort((a, b) => b[1] - a[1] || a[0] - b[0]) };
}
