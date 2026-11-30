// KOTONOHA 2 · atelier : logique pure (aucun DOM, aucun réseau), testée dans tests/unit/esp-atelier-logique.test.mjs.
// Honnêteté : les vérifications portent sur la FORME du texte (longueur, registre, ponctuation, espaces, points visés, kanji) ; elles ne
// corrigent ni la grammaire ni le sens et ne sont jamais présentées comme une correction. Portées de la V1 (app/atelier.js, checks et endings).
import { ATELIER } from './donnees.js';

export const NIVEAUX = Object.freeze(['N5', 'N4', 'N3', 'N2', 'N1']);
export const TEXTE_MAX = 8_000;
export const CORR_MAX = 12_000;

/** Texte sans notation de furigana ni espaces superflus. */
export const brutJa = (s) => String(s ?? '').replace(/\{[^}]*\}/g, '');
/** Caractères hors espaces (comme le compteur de la V1). */
export const compter = (texte) => [...brutJa(texte).replace(/\s/g, '')].length;

export const sujetPar = (id) => ATELIER.sujets.find((s) => s.id === id) ?? null;
export const scenePar = (id) => ATELIER.scenarios.find((s) => s.id === id) ?? null;
export const SEGMENT = /^[a-z0-9][a-z0-9_-]{0,47}$/;
export const segmentDeDoc = (id) => String(id).replace(/^ku:doc:/, '');
export const docDeSegment = (seg) => (SEGMENT.test(String(seg ?? '')) ? `ku:doc:${seg}` : null);

const POLI = /(です|ます|ました|ません|でした|ましょう|ませんでした|ください|でしょう)$/;
const NEUTRE = /(だ|である|だった|ではない|じゃない|った|いた|えた|んだ|のだ|だろう|ない|なかった|[うくすつぬぶむるぐ]|い)$/;

/** Fins de phrases : combien en です・ます (p) et en forme neutre (n). */
export function fins(texte) {
  const S = brutJa(texte).split(/[。！？!?\n]+/).map((s) => s.trim().replace(/[」』）)\s]+$/, '').replace(/(よね|ね|よ|か|な|けど|が)$/, '')).filter((s) => s.length > 1);
  let p = 0, n = 0;
  for (const s of S) { if (POLI.test(s)) p++; else if (NEUTRE.test(s)) n++; }
  return { p, n, total: S.length };
}
/** Registre d'une réplique : 'poli', 'neutre', 'mixte' ou null. */
export const registre = (t) => { const e = fins(t); return e.p > 0 && e.n === 0 ? 'poli' : e.n > 0 && e.p === 0 ? 'neutre' : e.p && e.n ? 'mixte' : null; };

const JA = '[぀-ヿ㐀-鿿]';
const KANJI = /[㐀-䶿一-鿿々]/u;
/** Critères de la grille d'auto-évaluation : cochés par l'apprenant ; une vérification automatique peut les éclairer (`auto`). */
export const CRITERES = Object.freeze([
  { id: 'consigne', libelle: 'J’ai répondu à la consigne du sujet.', auto: null },
  { id: 'points', libelle: 'J’ai employé les points de grammaire visés.', auto: 'points' },
  { id: 'registre', libelle: 'J’ai gardé un seul registre (です・ます ou forme neutre) du début à la fin.', auto: 'registre' },
  { id: 'ponctuation', libelle: 'J’ai écrit 、 et 。 (pas de virgule latine) et sans espaces entre les mots.', auto: 'ponctuation' },
  { id: 'particules', libelle: 'J’ai relu mes particules (は, が, を, に, で…).', auto: null },
  { id: 'longueur', libelle: 'Mon texte a la longueur visée.', auto: 'longueur' },
  { id: 'voix', libelle: 'Je me suis relu à voix haute.', auto: null },
]);

/**
 * Vérifications de forme. @param {string} texte @param {any} suj sujet (len, g, m) ou null
 * @param {{inconnus?: string[]}} [o] mots écrits en kanji non reconnus par le dictionnaire intégré (calculés ailleurs, facultatif)
 * @returns {{id: string, k: 'ok'|'info'|'style'|'typo', critere: string|null, t: string}[]}
 */
export function verifier(texte, suj, { inconnus } = {}) {
  const out = [], P = brutJa(texte), len = compter(texte);
  const add = (id, k, t, critere = null) => out.push({ id, k, t, critere });
  if (suj?.len) {
    if (len < suj.len[0]) add('longueur', 'info', `Longueur : ${len} caractères, objectif ${suj.len[0]} à ${suj.len[1]} : pas encore atteint.`, 'longueur');
    else if (len > suj.len[1]) add('longueur', 'info', `Longueur : ${len} caractères, objectif ${suj.len[0]} à ${suj.len[1]} : l’objectif est dépassé (ce n’est pas une faute).`, 'longueur');
    else add('longueur', 'ok', `Longueur : ${len} caractères, dans l’objectif (${suj.len[0]} à ${suj.len[1]}).`, 'longueur');
  }
  const e = fins(texte);
  if (e.p && e.n) add('registre', 'style', `Registre : ${e.p} phrase${e.p > 1 ? 's' : ''} en です・ます et ${e.n} en forme neutre. Dans un texte suivi, on garde en général un seul registre (sauf citation).`, 'registre');
  else if (e.total) add('registre', 'ok', `Registre homogène : ${e.p ? 'です・ます' : 'forme neutre'}.`, 'registre');
  let ponct = false;
  if (new RegExp(`${JA}[,.](?!\\d)`).test(P)) { ponct = true; add('virgule', 'style', 'Ponctuation : en japonais, on écrit 、 et 。 plutôt que la virgule et le point latins.', 'ponctuation'); }
  if (new RegExp(`${JA}[!?]`).test(P)) { ponct = true; add('exclam', 'style', 'Ponctuation : préférez ！ et ？ (pleine chasse) dans un texte japonais.', 'ponctuation'); }
  if (new RegExp(`${JA} +${JA}`).test(P)) { ponct = true; add('espaces', 'style', 'Espaces : le japonais s’écrit sans espace entre les mots.', 'ponctuation'); }
  const dup = P.match(/([をがはにでへと])\1/);
  if (dup) add('doublon', 'typo', `Particule doublée : « ${dup[0]} » (faute de frappe ?).`);
  if (len > 20 && !/[。！？!?]\s*$/.test(P.trim())) { ponct = true; add('final', 'style', 'La dernière phrase ne se termine pas par 。.', 'ponctuation'); }
  if (len && !ponct) add('ponct-ok', 'ok', 'Ponctuation et espaces : rien à signaler.', 'ponctuation');
  if (suj?.g) suj.g.forEach((g, i) => { const hit = ((suj.m && suj.m[i]) || [g]).some((x) => P.includes(x)); add(`point-${i}`, hit ? 'ok' : 'info', `Point visé « 〜${g} » : ${hit ? 'repéré dans le texte' : 'pas encore repéré (cherche seulement la forme écrite ; une autre conjugaison est possible)'}.`, 'points'); });
  if (inconnus?.length) add('inconnus', 'info', `Mots en kanji que le dictionnaire intégré ne reconnaît pas (à vérifier : orthographe, mot rare, nom propre) : ${inconnus.slice(0, 12).join('、')}${inconnus.length > 12 ? '…' : ''}`);
  if (len) {
    const kj = [...P].filter((c) => KANJI.test(c)).length, ka = [...P].filter((c) => /[぀-ゟ゠-ヿ]/.test(c)).length;
    add('kanji', 'info', `Kanji : ${Math.round((kj / len) * 100)} % des caractères ; kana : ${Math.round((ka / len) * 100)} %.`);
  }
  return out;
}
/** Éclairage automatique par critère : 'ok' si toutes les vérifications liées sont bonnes, 'info' sinon, null si aucune. */
export function eclairageParCritere(verifs) {
  const m = {};
  for (const v of verifs) { if (!v.critere) continue; const cur = m[v.critere]; m[v.critere] = !cur ? v.k : (cur === 'ok' && v.k === 'ok' ? 'ok' : 'info'); }
  return m;
}
export const ETIQUETTE = Object.freeze({ ok: ['✓', 'Repéré'], info: ['i', 'Information'], style: ['≈', 'Style'], typo: ['!', 'À vérifier'] });

/** Consigne à copier dans un assistant au choix de l'apprenant, ou à remettre à un enseignant (reprise de la V1). */
export function consigneCorrection(texte, suj, niveau) {
  return `Tu es professeur de japonais pour des francophones. Corrige ce texte écrit par un apprenant de niveau JLPT ${niveau}.
${suj ? `Sujet : ${suj.t} — ${suj.c}${suj.g ? ` (points visés : ${suj.g.map((g) => '〜' + g).join(', ')})` : ''}\n` : ''}
Règles :
1. Distingue clairement les ERREURS (grammaire, particules, conjugaison, vocabulaire, kanji, registre incohérent) des VARIANTES STYLISTIQUES acceptables. Ne présente jamais une variante acceptable comme une faute, et n'invente pas d'erreur.
2. Pour chaque erreur : l'extrait fautif, la correction, une explication courte en français.
3. Propose ensuite une version complète reformulée de façon naturelle, au même niveau.
4. Termine par deux ou trois points réussis.
Réponds en français (exemples en japonais).

Texte :
${texte}`;
}
/** Consigne de jeu de rôle (reprise de la V1). */
export const consigneJeuDeRole = (situation, niveau) => `Joue avec moi un jeu de rôle en japonais. Situation : ${situation}. Mon niveau : JLPT ${niveau}. Parle uniquement en japonais adapté à ce niveau, une réplique courte à la fois, et attends ma réponse. Ne me corrige pas pendant l'échange. Quand j'écris « おわり », arrête et donne en français : mes erreurs réelles (avec correction et explication), les tournures maladroites mais acceptables, et des formulations plus naturelles.`;

/** Ordre d'affichage stable (V1 : mélange à graine) des réponses proposées. */
export function melanger(tableau, graine) {
  const a = tableau.map((x, i) => [x, i]); let s = graine;
  for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const STATUT = Object.freeze({ ok: ['Naturel', 'ok'], mid: ['Possible, mais…', 'mid'], no: ['À revoir', 'no'] });
/** Libellé de comparaison d'une réponse libre avec le registre de la situation. */
export function noteRegistre(reponse, scene) {
  const voulu = /poli/.test(scene.reg) ? 'poli' : 'neutre', obtenu = registre(reponse);
  if (!obtenu || obtenu === voulu) return null;
  return `Registre : ${obtenu === 'mixte' ? 'mélange de formes polies et neutres' : obtenu === 'poli' ? 'forme polie' : 'forme neutre'} ; la situation demande plutôt ${voulu === 'poli' ? 'la forme polie (です・ます)' : 'la forme neutre, entre amis'}.`;
}
/** Réponses modèles (statut « ok ») d'un tour. */
export const modeles = (tour) => tour.o.filter((o) => o[1] === 'ok');

/**
 * Point visé -> entrées de grammaire du catalogue et leurs exemples (modèle de comparaison, contenu V1 réel).
 * @param {{grammaire: any[], exemples: any[]}} base @param {string} g point visé @param {number|null} unite
 */
export function modeleDuPoint(base, g, unite) {
  const gram = (base.grammaire.filter((x) => (unite == null || Number(x.unite) === Number(unite)) && brutJa(x.pat).includes(g))[0])
    ?? base.grammaire.find((x) => brutJa(x.pat).includes(g)) ?? null;
  if (!gram) return null;
  return { unite: Number(gram.unite), motif: gram.pat, sens: gram.mean, forme: gram.form, exemples: base.exemples.filter((e) => e.grammaire === gram.id).sort((a, b) => a.rang - b.rang).slice(0, 3).map((e) => ({ jp: e.valeur[0], fr: e.valeur[1] })) };
}

/** Sujet « Écrire avec la leçon n » : ses points de grammaire deviennent les points visés (V1 : unitSujet). */
export function sujetDeLecon(base, n) {
  const u = base.unites.find((x) => Number(x.unite) === n);
  const gr = base.grammaire.filter((x) => Number(x.unite) === n);
  if (!u || !gr.length) return null;
  const coeurs = [];
  for (const x of gr) brutJa(x.pat).replace(/[（(][^)）]*[)）]/g, '').split(/[/／・、,\s]+/).forEach((p) => { const c = p.replace(/[〜～…]/g, '').trim(); if (c.length >= 2 && /[ぁ-ん]/.test(c) && !coeurs.includes(c)) coeurs.push(c); });
  const g = coeurs.slice(0, 3), lv = u.niveau;
  return { id: `unite-${n}`, lv, t: `Écrire avec la leçon ${n}`, c: `Écrivez un court texte (cinq phrases ou plus) en employant les points de grammaire de la leçon ${n}.`, g, m: g.map((x) => [x]), u: g.map(() => n), len: lv === 'N5' ? [80, 160] : lv === 'N4' ? [120, 250] : lv === 'N3' ? [200, 400] : [300, 600] };
}

/** Mots écrits en kanji que le dictionnaire ne reconnaît pas : suites de kanji (avec leurs kana de fin) des segments libres. */
export function inconnusDuTexte(decouper, dico, texte) {
  const vus = new Set();
  for (const ligne of brutJa(texte).split(/\n+/)) {
    for (const j of decouper(dico, ligne)) {
      if (j.entrees) continue;
      for (const m of String(j.brut).matchAll(/[㐀-䶿一-鿿々]+/gu)) vus.add(m[0]);
    }
  }
  return [...vus];
}
