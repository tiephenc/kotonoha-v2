// KOTONOHA 2 · furigana « selon mon niveau » (V1 `applyFuri`, modes tous / selon mon niveau / aucun). Domaine pur.
// La préférence `affichage.furigana` garde son sujet et ses anciennes valeurs (vrai = tous, faux = aucun) ; le jeton
// « niveau » s'y ajoute. Un kanji est « connu » quand l'apprenant a étudié la leçon qui le présente (section Kanji cochée
// ou leçon terminée) : ses furigana sont alors masqués. Aucune estimation de niveau JLPT, aucun nouveau type d'opération.
import { etatLecon, sectionEtudiee } from './parcours.js';

export const MODES_FURIGANA = Object.freeze(['tous', 'niveau', 'aucun']);
export const SUJET_FURIGANA = 'affichage.furigana';

/** Valeur de préférence -> mode. Booléens anciens : vrai = tous, faux = aucun ; toute autre valeur = tous (défaut). */
export function modeFurigana(valeur) {
  if (valeur === 'niveau') return 'niveau';
  if (valeur === false || valeur === 'aucun') return 'aucun';
  return 'tous';
}
/** Mode -> valeur enregistrée : « tous » reste le booléen vrai (compatible avec les écrans qui lisent un booléen). */
export const valeurFurigana = (mode) => (mode === 'niveau' ? 'niveau' : mode === 'aucun' ? false : true);
/** Mode -> attribut `data-furigana` de la page. */
export const attributFurigana = (mode) => (mode === 'aucun' ? 'masque' : mode === 'niveau' ? 'niveau' : 'visible');

/** Kanji des leçons étudiées. @param {any[]} lecons leçons du catalogue @param {Record<string, {v: any}>} prefs */
export function kanjiConnus(lecons, prefs) {
  const out = new Set();
  for (const l of lecons ?? []) {
    if (!l.kanji?.length) continue;
    if (sectionEtudiee(prefs, l.numero, 'kanji') || etatLecon(l, prefs).etat === 'terminee') for (const k of l.kanji) if (k.caractere) out.add(k.caractere);
  }
  return out;
}
/** Vrai quand tous les kanji de `base` sont connus. */
export const baseConnue = (base, connus) => !!connus && connus.size > 0 && [...base].every((c) => connus.has(c));
