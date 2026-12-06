// KOTONOHA 2 · espace Fiches : faces d'une carte. Carte Anki : champs choisis par son gabarit (lu, jamais exécuté), affichés par
// `champSur` (HTML du paquet analysé hors document et reconstruit sur liste blanche ; jamais d'innerHTML sur une donnée).
// Fiche native : invite et lignes de son recto et de son verso, japonais balisé lang="ja" avec ses furigana.
import { h, brut, jaFurigana, melange } from '../../dom.js';
import { champSur } from '../../anki-rendu.js';
import { facesCarte, texteBrut } from '../../../../core/anki.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { ficheDe, FACETTES } from './donnees.js';

const JAPONAIS = /[぀-ヿ㐀-鿿]/u;

function faceAnki(liste, cloze, revele) {
  return h('div', { class: 'fi-champs-anki' }, ...liste.map((x) => champAnki(x, cloze, revele)));
}
function champAnki(x, cloze, revele, balise = 'div') {
  const d = h(balise, { class: 'fi-champ-anki' });
  if (JAPONAIS.test(texteBrut(x.valeur))) d.lang = 'ja';
  d.append(champSur(x.valeur, { filtre: x.filtre, trou: cloze, revele }));
  return d;
}

/** Une ligne de fiche native : étiquette, texte (japonais avec furigana, anglais balisé, français avec ses passages japonais). */
function ligne(l) {
  const valeur = l.ja ? jaFurigana(l.texte, 'dd') : l.langue === 'en' ? h('dd', { lang: 'en' }, brut(l.texte)) : h('dd', {}, melange(l.texte));
  if (l.fr) valeur.append(h('span', { class: 'fi-trad' }, brut(l.fr)));
  return [h('dt', {}, l.etiquette), valeur];
}
const lignes = (liste) => h('dl', { class: 'fi-lignes' }, ...liste.flatMap(ligne));

/* Verso découpé en parties toujours visibles. Fiches natives : chaque étiquette a sa partie. Cartes Anki : la partie se déduit du
   nom du champ (choisi par l'auteur du paquet) ; un nom inconnu reste dans « L'essentiel ». */
const PARTIES = [['essentiel', 'L’essentiel'], ['exemples', 'Exemples'], ['regles', 'Nuances et règles'], ['reperes', 'Repères']];
const NATIVES = {
  exemples: ['Exemple', 'Autre exemple'],
  regles: ['Explication', 'Nuance', 'Restriction', 'Registre', 'Nuance de la leçon'],
  reperes: ['Sens (anglais, JMdict)', 'Vocabulaire associé', 'Leçon d’origine', 'Source'],
};
const NOMS_ANKI = [
  ['exemples', /exemple|example|sentence|phrase|例/i],
  ['regles', /note|nuance|remarque|remark|comment|explication|explanation|usage|grammar|grammaire|restriction|registre|astuce|hint|mn[ée]mo/i],
  ['reperes', /source|tag|étiquette|le[çc]on|lesson|chapitre|chapter|niveau|level|jlpt|fr[ée]quen|related|associ|lien|link|deck|paquet/i],
];
/** Noms de champs Anki courants, en français. */
const TRADUCTION = { front: 'Recto', back: 'Verso', 'back extra': 'Complément', extra: 'Complément', text: 'Texte', reading: 'Lecture',
  meaning: 'Sens', definition: 'Définition', word: 'Mot', expression: 'Expression', example: 'Exemple', examples: 'Exemples',
  sentence: 'Phrase', notes: 'Notes', note: 'Note', kanji: 'Kanji', furigana: 'Furigana', translation: 'Traduction' };
const nomAnki = (nom) => TRADUCTION[String(nom).trim().toLowerCase()] ?? nom;

function partieNative(l, lignesVerso) {
  // Mot sans sens français : son sens anglais est la réponse, pas un repère.
  if (l.etiquette === 'Sens (anglais, JMdict)' && !lignesVerso.some((x) => x && x.etiquette === 'Sens')) return 'essentiel';
  return Object.keys(NATIVES).find((k) => NATIVES[k].includes(l.etiquette)) ?? 'essentiel';
}
const partieAnki = (x) => (x.filtre === 'cloze' ? 'essentiel' : NOMS_ANKI.find(([, re]) => re.test(x.nom))?.[0] ?? 'essentiel');

/** Range des éléments par partie ; une seule partie : pas de titre (rien à distinguer). */
function enParties(elements, partie, rendre) {
  const groupes = new Map(PARTIES.map(([k]) => [k, []]));
  for (const e of elements) groupes.get(partie(e)).push(e);
  const pleines = PARTIES.filter(([k]) => groupes.get(k).length);
  if (pleines.length < 2) return rendre(elements);
  return h('div', { class: 'fi-parties' }, ...pleines.map(([k, titre]) =>
    h('section', { class: 'fi-partie', 'data-partie': k }, h('h3', { class: 'fi-partie-titre' }, titre), rendre(groupes.get(k)))));
}

/** Verso Anki : chaque champ sous son nom, dans sa partie. */
function versoAnki(liste, cloze) {
  return enParties(liste, partieAnki, (xs) => h('dl', { class: 'fi-lignes fi-lignes-anki' }, ...xs.flatMap((x) => [h('dt', {}, nomAnki(x.nom)), champAnki(x, cloze, true, 'dd')])));
}
function versoNatif(liste) {
  const ls = liste.filter(Boolean);
  return enParties(ls, (l) => partieNative(l, ls), lignes);
}

/**
 * Faces d'une carte unifiée.
 * @returns {{recto: HTMLElement, verso: () => HTMLElement, invite: string|null, reponseRemplaceRecto: boolean}}
 *   `reponseRemplaceRecto` : texte à trous, dont le verso montre le même texte, trou révélé (comme le gabarit « Cloze » d'Anki).
 */
export function faces(carte) {
  if (carte.source === 'anki') {
    const it = carte.item, f = facesCarte(it.note, it.modele, it.carte.ord);
    return { invite: null, recto: faceAnki(f.recto, f.cloze, false), verso: () => versoAnki(f.verso, f.cloze), reponseRemplaceRecto: !!f.cloze };
  }
  const f = ficheDe(carte);
  return { invite: f.recto.invite, recto: lignes(f.recto.lignes), verso: () => versoNatif(f.verso.lignes), reponseRemplaceRecto: false };
}

/** Texte court d'une carte (listes du navigateur) : recto sans balises ni furigana. */
export function apercu(carte) {
  if (carte.source === 'anki') {
    const it = carte.item, f = facesCarte(it.note, it.modele, it.carte.ord);
    return texteBrut(f.recto.map((x) => x.valeur).join(' · ')).replace(/\{\{c\d+::([\s\S]*?)(::[\s\S]*?)?\}\}/g, '$1').slice(0, 120) || '(recto vide)';
  }
  const f = ficheDe(carte);
  return f.recto.lignes.map((l) => sansFurigana(l.texte)).join(' · ').slice(0, 120);
}

/** Nature d'une carte en quelques mots : modèle Anki, ou facette de la fiche native. */
export const nature = (carte) => (carte.source === 'anki' ? `Anki · ${carte.type}` : FACETTES[carte.facette] ?? carte.facette);
