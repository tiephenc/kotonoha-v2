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
  return h('div', { class: 'fi-champs-anki' }, ...liste.map((x) => {
    const d = h('div', { class: 'fi-champ-anki' });
    if (JAPONAIS.test(texteBrut(x.valeur))) d.lang = 'ja';
    d.append(champSur(x.valeur, { filtre: x.filtre, trou: cloze, revele }));
    return d;
  }));
}

/** Une ligne de fiche native : étiquette, texte (japonais avec furigana, anglais balisé, français avec ses passages japonais). */
function ligne(l) {
  const valeur = l.ja ? jaFurigana(l.texte, 'dd') : l.langue === 'en' ? h('dd', { lang: 'en' }, brut(l.texte)) : h('dd', {}, melange(l.texte));
  if (l.fr) valeur.append(h('span', { class: 'fi-trad' }, brut(l.fr)));
  return [h('dt', {}, l.etiquette), valeur];
}
const lignes = (liste) => h('dl', { class: 'fi-lignes' }, ...liste.flatMap(ligne));

/**
 * Faces d'une carte unifiée.
 * @returns {{recto: HTMLElement, verso: () => HTMLElement, invite: string|null, reponseRemplaceRecto: boolean}}
 *   `reponseRemplaceRecto` : texte à trous, dont le verso montre le même texte, trou révélé (comme le gabarit « Cloze » d'Anki).
 */
export function faces(carte) {
  if (carte.source === 'anki') {
    const it = carte.item, f = facesCarte(it.note, it.modele, it.carte.ord);
    return { invite: null, recto: faceAnki(f.recto, f.cloze, false), verso: () => faceAnki(f.verso, f.cloze, true), reponseRemplaceRecto: !!f.cloze };
  }
  const f = ficheDe(carte);
  return { invite: f.recto.invite, recto: lignes(f.recto.lignes), verso: () => lignes(f.verso.lignes), reponseRemplaceRecto: false };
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
