// KOTONOHA 2 · espace Fiches : assemblage des cartes unifiées (cartes Anki importées et fiches natives du corpus) à partir du
// domaine (core/fiches, core/planif). Rien n'est calculé ici qui relève du planificateur : file du jour, prévisions, statistiques et
// recherche sont celles du domaine. Ce module ne fait que réunir les entrées (journal, corpus Anki de l'appareil, catalogue) et
// garder le résultat en mémoire tant que le journal ne change pas.
import {
  construireFiches, cartesNatives, cartesAnki, reglagesDepuisJournal, reglagesGeneraux, fuseauLocal, FAMILLES,
  lecturesDepuisAnki, fusionnerLectures,
} from '../../../../core/fiches/index.js';
import { texteBrut } from '../../../../core/anki.js';
import { contexteJour } from '../../../../core/planif/index.js';
import { ankiDe } from '../../anki-etat.js';

/** Libellés des facettes exercées par les fiches natives. */
export const FACETTES = Object.freeze({
  'V-SEN': 'Sens du mot', 'V-LEC': 'Lecture du mot', 'V-FOR': 'Dire en japonais',
  'K-SEN': 'Sens du kanji', 'K-ECR': 'Écrire le kanji', 'K-REC': 'Reconnaître le kanji', 'K-LCT': 'Lire un mot du kanji',
  'G-COMP': 'Comprendre la construction', 'G-PROD': 'Employer la construction',
});
/** Types de fiches natives. */
export const TYPES_NATIFS = Object.freeze({ vocabulaire: 'Vocabulaire', kanji: 'Kanji', grammaire: 'Grammaire', contexte: 'En contexte' });
/** Drapeaux (couleurs d'Anki). */
export const DRAPEAUX = Object.freeze(['Aucun', 'Rouge', 'Orange', 'Vert', 'Bleu', 'Rose', 'Turquoise', 'Violet']);

/**
 * Cartes du moment. Recalculées quand le journal ou le corpus Anki changent.
 * @returns {Promise<{cartes: any[], anki: any[], natives: any[], reglages: any, generaux: any, corpus: any, parSujet: Map<string, any>, erreurAnki: any}>}
 */
export async function charger(ctx) {
  const j = ctx.journal, A = ankiDe(ctx);
  if (!ctx._fichesNatives && ctx.cat) ctx._fichesNatives = construireFiches(ctx.cat);
  if (ctx._fichesNatives) indexerKanji(ctx._fichesNatives.kanjis);
  let corpus = null, erreurAnki = null;
  try { corpus = (await A.vide()) ? null : await A.corpus(); } catch (e) { erreurAnki = e; }
  indexerAnki(corpus);
  const n = j.ops.length, c = ctx._fichesCartes;
  if (c && c.n === n && c.corpus === corpus && c.natifs === ctx._fichesNatives) return c;
  const derived = j.derived, reglages = reglagesDepuisJournal(derived);
  const natives = ctx._fichesNatives ? cartesNatives(ctx._fichesNatives.fiches, derived, { fuseau: fuseauLocal }) : [];
  const anki = corpus ? cartesAnki(corpus.items, { reglages }) : [];
  const cartes = [...anki, ...natives];
  const res = { n, corpus, natifs: ctx._fichesNatives, reglages, cartes, anki, natives, generaux: reglagesGeneraux(reglages, fuseauLocal), parSujet: new Map(cartes.map((x) => [x.sujet, x])), erreurAnki };
  ctx._fichesCartes = res;
  return res;
}

/** Jour (au sens d'Anki : heure de début comprise) de l'instant. */
export const jourActuel = (D, maintenant) => contexteJour(maintenant, D.generaux.jour).jour;

/**
 * Paquets du tableau : paquets Anki importés (un par paquet d'origine), puis les fiches KOTONOHA et leurs familles.
 * @returns {{id: string, nom: string, source: 'anki'|'natif', parent?: boolean, tranche?: boolean, parentNom?: string, niveau: number}[]}
 */
export function paquets(D) {
  const anki = new Map(), tranches = new Map();
  for (const c of D.anki) {
    if (!anki.has(c.paquet)) anki.set(c.paquet, c.paquetNom);
    if (c.tranche && !tranches.has(c.tranche.id)) tranches.set(c.tranche.id, { ...c.tranche, paquet: c.paquet });
  }
  const out = [...anki.entries()].sort((a, b) => a[1].localeCompare(b[1], 'fr')).flatMap(([id, nom]) => [
    { id, nom, source: 'anki', niveau: 0 },
    // Tranches de 500 notes dans l'ordre du paquet (Core 2k/6k : les mots les plus courants d'abord), étudiables séparément.
    ...[...tranches.values()].filter((t) => t.paquet === id).sort((a, b) => a.debut - b.debut)
      .map((t) => ({ id: t.id, nom: t.nom, source: 'anki', tranche: true, parentNom: nom, niveau: 1 })),
  ]);
  if (D.natives.length) {
    out.push({ id: 'fiches', nom: 'Fiches KOTONOHA', source: 'natif', parent: true, niveau: 0 });
    const familles = new Set(D.natives.map((c) => c.paquet));
    for (const [k, nom] of Object.entries(FAMILLES)) if (familles.has(`fiches.${k}`)) out.push({ id: `fiches.${k}`, nom, source: 'natif', niveau: 1 });
  }
  return out;
}

/* Kanji du corpus par caractère (lectures on et kun, sens) : les fiches en tirent leurs champs On’yomi et Kun’yomi, y compris pour
   un mot de vocabulaire ou une carte Anki dont le paquet n’a pas ces champs. */
let kanjiParCaractere = new Map(), kanjiIndexes = null;
function indexerKanji(kanjis) {
  if (kanjis === kanjiIndexes) return;
  kanjiIndexes = kanjis;
  kanjiParCaractere = new Map((kanjis || []).map((k) => [k.car, k]));
}
/** Kanji du corpus pour un caractère, ou null. */
export const kanjiDuCorpus = (car) => kanjiParCaractere.get(car) ?? null;

/* Lectures tirées du CONTENU des paquets Anki importés (core/fiches/lectures-anki.js) : recalculées quand le corpus Anki change. */
let lecturesAnki = new Map(), corpusIndexe = null;
function indexerAnki(corpus) {
  if (corpus === corpusIndexe) return;
  corpusIndexe = corpus;
  const notes = new Set();
  for (const i of corpus?.items || []) if (i.note) notes.add(i.note);
  lecturesAnki = lecturesDepuisAnki([...notes].map((n) => (n.champs || []).map(texteBrut)), (car) => kanjiDuCorpus(car));
}
/** Lectures on et kun d'un kanji : corpus de KOTONOHA, complété de ce que vos paquets Anki en disent. */
export const lecturesKanji = (car) => fusionnerLectures(kanjiDuCorpus(car), lecturesAnki.get(car));

/** Fiche native à présenter pour une carte (plusieurs fiches peuvent exercer la même facette) : rotation stable selon les révisions. */
export const ficheDe = (carte) => (carte.fiches ? carte.fiches[(carte.etat.repetitions || 0) % carte.fiches.length] : null);
