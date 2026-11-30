// KOTONOHA 2 · espace Écoute : les écoutes du catalogue, rangées par niveau (domaine pur, aucun accès au DOM).
// Une écoute = un dialogue (lignes [locuteur, texte à furigana]) et ses questions. Tout vient du catalogue chargé et vérifié :
// dialogues de leçon (`lecon.ecoute`) et écoutes d'entraînement des unités de méthode (`champs.items` d'une unité d'écoute).
// Rien n'est rédigé ici.
import { poolDeLecon, poolSpecial } from '../../../../core/exercices.js';
import { lectureKana, dicteePossible } from './dictee.js';

export const NIVEAUX = Object.freeze(['N5', 'N4', 'N3', 'N2', 'N1']);

/** Identifiant d'adresse (`l12`, `m230-3`) : jeton court accepté par le routeur. */
const idLecon = (n) => `l${n}`;
const idMethode = (n, i) => `m${n}-${i}`;

/**
 * @typedef {{id: string, niveau: string, lecon: number, titre: string, lignes: {loc: string, texte: string}[], questions: any[], statut: string, methode: boolean}} Ecoute
 * @param {{lecons: () => any[]}} cat @returns {Ecoute[]} dans l'ordre du parcours (niveau, puis numéro de leçon)
 */
export function listerEcoutes(cat) {
  const out = [];
  for (const l of cat.lecons()) {
    const base = { niveau: l.niveau, lecon: l.numero, statut: l.statutNiveau };
    const items = [...poolDeLecon(l), ...poolSpecial(l)].filter((i) => i.source === 'ecoute' && i.support);
    if (l.ecoute) {
      out.push({ ...base, id: idLecon(l.numero), titre: l.ecoute.title ?? `Écoute de la leçon ${l.numero}`, lignes: l.ecoute.lines.map((x) => ({ loc: x[0], texte: x[1] })),
        questions: items.filter((i) => i.support.cle === l.ecoute.loc), methode: false });
    }
    const parCle = new Map();
    for (const i of items) if (!l.ecoute || i.support.cle !== l.ecoute.loc) { if (!parCle.has(i.support.cle)) parCle.set(i.support.cle, []); parCle.get(i.support.cle).push(i); }
    let k = 0;
    for (const qs of parCle.values()) {
      const s = qs[0].support;
      out.push({ ...base, id: idMethode(l.numero, k++), titre: s.title || `Écoute d’entraînement ${k}`, lignes: s.lines.map((x) => ({ loc: x[0], texte: x[1] })), questions: qs, methode: true });
    }
  }
  const rang = new Map(NIVEAUX.map((n, i) => [n, i]));
  return out.sort((a, b) => rang.get(a.niveau) - rang.get(b.niveau) || a.lecon - b.lecon || a.id.localeCompare(b.id, 'en', { numeric: true }));
}

/** Nombre d'écoutes par niveau (les niveaux absents du catalogue valent 0). */
export const compterParNiveau = (ecoutes) => Object.fromEntries(NIVEAUX.map((n) => [n, ecoutes.filter((e) => e.niveau === n).length]));

/** Répliques d'une écoute utilisables en dictée (lecture en kana complète), avec leur rang d'origine. */
export const repliquesDictee = (e) => e.lignes.map((l, k) => ({ k, ...l })).filter((l) => dicteePossible(l.texte));

/** Durée de répétition (shadowing) d'une réplique, en ms : le temps de la redire, avec un plancher ; `facteur` : 0,7 court, 1 normal, 1,6 long. */
export function dureeRepetition(texte, facteur = 1) {
  const mores = lectureKana(texte).kana.replace(/[\s、。！？!?…「」]/g, '').length;
  return Math.round(Math.max(2000, 700 + mores * 330) * facteur);
}

/** Le dialogue a-t-il des questions (compréhension orale) ? */
export const aDesQuestions = (e) => e.questions.length > 0;
