// KOTONOHA 2 · espace Fiches : faces d'une carte. Carte Anki : champs choisis par son gabarit (lu, jamais exécuté), affichés par
// `champSur` (HTML du paquet analysé hors document et reconstruit sur liste blanche ; jamais d'innerHTML sur une donnée).
// Fiche native : invite et lignes de son recto et de son verso, japonais balisé lang="ja" avec ses furigana.
// Format commun à toutes les fiches (natives et Anki) : le verso commence toujours par On’yomi, Kun’yomi et Traduction, puis
// Explication s'il y en a une. Les fiches de grammaire n'ont que Traduction et Explication. Un champ sans donnée affiche « — ».
import { h, brut, jaFurigana, melange } from '../../dom.js';
import { champSur } from '../../anki-rendu.js';
import { facesCarte, texteBrut } from '../../../../core/anki.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { ficheDe, FACETTES, lecturesKanji } from './donnees.js';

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

/** Étiquettes du corpus présentées au format des fiches. */
const ETIQUETTES = { 'Lectures on': 'On’yomi', 'Lectures kun': 'Kun’yomi' };
/** Une ligne de fiche native : étiquette, texte (japonais avec furigana, anglais balisé, français avec ses passages japonais). */
function ligne(l) {
  const valeur = l.ja ? jaFurigana(l.texte, 'dd') : l.langue === 'en' ? h('dd', { lang: 'en' }, brut(l.texte)) : h('dd', {}, melange(l.texte));
  if (l.fr) valeur.append(h('span', { class: 'fi-trad' }, brut(l.fr)));
  return [h('dt', {}, ETIQUETTES[l.etiquette] ?? l.etiquette), valeur];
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

/** Range des éléments par partie ; `debut` (champs du format commun) ouvre « L’essentiel ». Une seule partie : pas de titre. */
function enParties(elements, partie, rendre, debut = []) {
  const groupes = new Map(PARTIES.map(([k]) => [k, []]));
  for (const e of elements) groupes.get(partie(e)).push(e);
  const pleines = PARTIES.filter(([k]) => groupes.get(k).length || (k === 'essentiel' && debut.length));
  const rendu = (xs, k) => { const dl = rendre(xs); if (k === 'essentiel') dl.prepend(...debut); return dl; };
  if (pleines.length < 2) return rendu(elements, 'essentiel');
  return h('div', { class: 'fi-parties' }, ...pleines.map(([k, titre]) =>
    h('section', { class: 'fi-partie', 'data-partie': k }, h('h3', { class: 'fi-partie-titre' }, titre), rendu(groupes.get(k), k))));
}

/* ——— Format commun : On’yomi, Kun’yomi, Traduction, Explication ——— */
const KANJI = /[㐀-䶿一-鿿]/gu, UN_KANJI = /[㐀-䶿一-鿿]/u;
const decoupe = (s) => (Array.isArray(s) ? s : String(s ?? '').split(/[・,、;；]/)).map((t) => String(t).trim()).filter(Boolean);
/** Lectures on et kun des kanji d'un texte, kanji par kanji, d'après le corpus et vos paquets Anki (liste vide : lecture inconnue). */
function lecturesDesKanji(texte) {
  const on = [], kun = [];
  for (const car of new Set(String(texte ?? '').match(KANJI) || [])) {
    const k = lecturesKanji(car);
    on.push({ car, lectures: k.on });
    kun.push({ car, lectures: k.kun });
  }
  return { on, kun };
}
const vide = () => h('dd', { class: 'fi-vide' }, '—', h('span', { class: 'fi-sr' }, ' (non renseigné)'));
/** Lectures : une seule liste pour un kanji, « 日 : ニチ・ジツ · 本 : ホン » pour un mot de plusieurs kanji (« — » pour un kanji sans lecture). */
function ddLectures(parKanji) {
  if (!parKanji.some((x) => x.lectures.length)) return vide();
  if (parKanji.length === 1) return h('dd', { lang: 'ja' }, parKanji[0].lectures.join('・'));
  return h('dd', { lang: 'ja' }, ...parKanji.flatMap((x, i) => [i ? ' · ' : '', h('span', { class: 'fi-kanji-lecture' }, `${x.car} : ${x.lectures.join('・') || '—'}`)]));
}
const ddTexte = (t, langue) => (t == null || String(t).trim() === '' ? vide() : h('dd', langue === 'en' ? { lang: 'en' } : {}, melange(String(t))));
const paire = (nom, dd) => [h('dt', { class: 'fi-std' }, nom), dd];

/** Champs du format commun d'une fiche native, et étiquettes du verso qu'ils remplacent. */
function standardNatif(f) {
  const d = f.donnees || {};
  if (f.type === 'grammaire' || (f.type === 'contexte' && d.cible?.genre === 'grammaire')) {
    const trad = f.type === 'contexte' ? d.phrase?.fr : d.emploi;
    return { debut: [...paire('Traduction', ddTexte(trad)), ...(d.explication ? paire('Explication', ddTexte(d.explication)) : [])],
      retire: f.type === 'contexte' ? ['Traduction de la phrase'] : ['Emploi', 'Explication'] };
  }
  if (f.type === 'kanji') {
    const k = lecturesKanji(d.kanji);
    const on = k.on.length ? k.on : decoupe(d.on), kun = k.kun.length ? k.kun : decoupe(d.kun);
    return { debut: [...paire('On’yomi', ddLectures([{ car: d.kanji, lectures: on }])),
      ...paire('Kun’yomi', ddLectures([{ car: d.kanji, lectures: kun }])), ...paire('Traduction', ddTexte(d.sens))],
    retire: ['Lectures on', 'Lectures kun', 'Sens', 'Sens du kanji'] };
  }
  // Vocabulaire et mot en contexte : lectures des kanji du mot ; la traduction est le sens du mot (anglais JMdict s'il n'y en a pas d'autre).
  const l = lecturesDesKanji(d.expression);
  return { debut: [...paire('On’yomi', ddLectures(l.on)), ...paire('Kun’yomi', ddLectures(l.kun)),
    ...paire('Traduction', ddTexte(d.sens, d.langueSens))],
  retire: d.langueSens === 'en' ? ['Sens', 'Sens (anglais, JMdict)'] : ['Sens'] };
}

/* Cartes Anki : les champs du format commun se reconnaissent au nom que l'auteur du paquet leur a donné. */
const CHAMPS_STD = {
  on: /on.?yomi|音読|^on$|on[ ’'-]?reading|lectures? on/i,
  kun: /kun.?yomi|訓読|^kun$|kun[ ’'-]?reading|lectures? kun/i,
  traduction: /meaning|^sens$|sens\b|signification|translation|traduction|english|fran[çc]ais|french|d[ée]finition|gloss/i,
  explication: /explication|explanation|^notes?$|remarque|comment|mn[ée]mo|astuce|hint|usage/i,
};
const PAS_TRADUCTION = /sentence|phrase|exempl|example|例|audio|son\b|sound|image/i;
function standardAnki(it, f) {
  const noms = it.modele?.champs || [], champs = it.note.champs || [];
  const trouve = (cle) => {
    const i = noms.findIndex((n, k) => CHAMPS_STD[cle].test(n) && texteBrut(champs[k] ?? '') !== '' && (cle !== 'traduction' || !PAS_TRADUCTION.test(n)));
    return i < 0 ? null : { nom: noms[i], valeur: champs[i] };
  };
  const ddChamp = (x) => { const dd = h('dd', {}); if (JAPONAIS.test(texteBrut(x.valeur))) dd.lang = 'ja'; dd.append(champSur(x.valeur, {})); return dd; };
  const on = trouve('on'), kun = trouve('kun'), expl = trouve('explication');
  // Champ du mot : le premier qui porte des kanji, hors phrases d'exemple. Sans champ de traduction nommé : le premier champ sans japonais.
  const utiles = noms.map((n, k) => ({ nom: n, valeur: champs[k] ?? '', brut: texteBrut(champs[k] ?? '') })).filter((x) => x.brut !== '' && !PAS_TRADUCTION.test(x.nom) && !/^[\d\s.,:-]*$/.test(x.brut));
  const trad = trouve('traduction') ?? utiles.find((x) => !JAPONAIS.test(x.brut) && !CHAMPS_STD.explication.test(x.nom) && !/tag|[ée]tiquette|index|rank|ordre|order|level|niveau|jlpt|source|pos$|part of speech/i.test(x.nom)) ?? null;
  const mot = utiles.find((x) => UN_KANJI.test(x.brut));
  // Sans champ de lectures : celles des kanji du mot, d'après le corpus.
  const l = (!on || !kun) ? lecturesDesKanji(mot?.brut) : null;
  const debut = [
    ...paire('On’yomi', on ? ddChamp(on) : ddLectures(l.on)),
    ...paire('Kun’yomi', kun ? ddChamp(kun) : ddLectures(l.kun)),
    ...paire('Traduction', trad ? ddChamp(trad) : vide()),
    ...(expl ? paire('Explication', ddChamp(expl)) : []),
  ];
  return { debut, retire: [on, kun, trad, expl].filter(Boolean).map((x) => x.nom) };
}

/** Verso Anki : le format commun, puis chaque autre champ sous son nom, dans sa partie. */
function versoAnki(it, f) {
  const std = standardAnki(it, f), reste = f.verso.filter((x) => x.filtre === 'cloze' || !std.retire.includes(x.nom));
  return enParties(reste, partieAnki, (xs) => h('dl', { class: 'fi-lignes fi-lignes-anki' }, ...xs.flatMap((x) => [h('dt', {}, nomAnki(x.nom)), champAnki(x, f.cloze, true, 'dd')])), std.debut);
}
function versoNatif(fiche) {
  const std = standardNatif(fiche);
  const ls = fiche.verso.lignes.filter((l) => l && !std.retire.includes(l.etiquette));
  return enParties(ls, (l) => partieNative(l, fiche.verso.lignes), lignes, std.debut);
}

/**
 * Faces d'une carte unifiée.
 * @returns {{recto: HTMLElement, verso: () => HTMLElement, invite: string|null, reponseRemplaceRecto: boolean}}
 *   `reponseRemplaceRecto` : texte à trous, dont le verso montre le même texte, trou révélé (comme le gabarit « Cloze » d'Anki).
 */
export function faces(carte) {
  if (carte.source === 'anki') {
    const it = carte.item, f = facesCarte(it.note, it.modele, it.carte.ord);
    return { invite: null, recto: faceAnki(f.recto, f.cloze, false), verso: () => versoAnki(it, f), reponseRemplaceRecto: !!f.cloze };
  }
  const f = ficheDe(carte);
  return { invite: f.recto.invite, recto: lignes(f.recto.lignes), verso: () => versoNatif(f), reponseRemplaceRecto: false };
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

/* ——— Vocalisation ———
   Ce qu'une fiche fait entendre, en kana autant que possible (la synthèse vocale lit mal un kanji isolé ou une lecture rare) :
   mot de vocabulaire → sa lecture ; kanji → ses lectures on puis kun ; phrase (contexte, exemple de grammaire) → la phrase ;
   carte Anki → un champ tout en kana, sinon la lecture entre parenthèses ou les furigana du mot, sinon son premier champ japonais. */
const KANA_SEUL = /^[ぁ-ゖァ-ヺー・、。！？\s]+$/u;
const sansCrochets = (t) => String(t).replace(/\s*([㐀-䶿一-鿿々]+)\[([^\]]+)\]/gu, '$2').replace(/\s+/g, '');
/** Textes japonais à dire pour une carte (au plus deux : le mot ou la lecture, puis une phrase). @returns {string[]} */
export function paroles(carte) {
  if (carte.source === 'anki') {
    const it = carte.item, noms = it.modele?.champs || [];
    const champs = (it.note.champs || []).map((v, i) => ({ nom: noms[i] ?? '', brut: texteBrut(v) })).filter((x) => x.brut && !/audio|sound|son\b|image/i.test(x.nom));
    const kana = champs.find((x) => KANA_SEUL.test(x.brut) && !/sentence|phrase|exemple|example/i.test(x.nom));
    if (kana) return [kana.brut];
    for (const x of champs) {
      const p = x.brut.match(/[(（]([^)）]+)[)）]/u);
      const lecture = p && p[1].split(/[/／]/u).map((t) => t.replace(/[・\s]/g, '')).find((t) => /^[ぁ-ゖー]+$/u.test(t));
      if (lecture && UN_KANJI.test(x.brut)) return [lecture];
      if (/\[[ぁ-ゖァ-ヺー\s]+\]/u.test(x.brut)) return [sansCrochets(x.brut)];
    }
    const ja = champs.find((x) => JAPONAIS.test(x.brut));
    return ja ? [ja.brut.replace(/[(（][^)）]*[)）]/gu, '').trim()] : [];
  }
  const f = ficheDe(carte), d = f?.donnees || {};
  if (f?.type === 'kanji') {
    const l = lecturesKanji(d.kanji);
    const mot = d.mot?.lecture ? [d.mot.lecture] : [];
    const lectures = [...l.on, ...l.kun.map((r) => r.replace(/[-.]/g, ''))];
    return mot.length ? mot : lectures.length ? [lectures.join('、')] : [];
  }
  if (f?.type === 'grammaire') { const e = d.exemples?.[0]; return e ? [sansFurigana(e.ja)] : []; }
  const phrase = d.phrase?.ja ? sansFurigana(d.phrase.ja) : null;
  const mot = d.lecture || d.expression || null;
  return [mot, phrase].filter(Boolean);
}
