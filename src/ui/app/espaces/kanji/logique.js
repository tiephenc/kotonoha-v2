// KOTONOHA 2 · espace Kanji : logique pure (aucun DOM, aucune horloge). Kanji des leçons, ordre des traits KanjiVG, bilan trait par trait
// d'une correction (core/kana-trace.js, utilisé tel quel), état d'un kanji dérivé du journal, recherche, choix des kanji d'une série.
import { preparerModele, corriger } from '../../../../core/kana-trace.js';
import { ordreParcours } from '../../../../core/carte-parcours.js';
import { etatDesFacettes, normaliser, lectureComparable, romajiVersKana, estJaponais, versHiragana } from '../vocab/logique.js';

export const ESPACE_ID = 'kanji';
export const FACETTE = 'K-ECR';
/** Identifiant d'un kanji dans une adresse et dans le journal : `u` + point de code en hexadécimal (jamais le caractère). 食 -> u98df. */
export const idKanji = (c) => `u${c.codePointAt(0).toString(16)}`;
export const idJournal = (id) => `${ESPACE_ID}:${id}`;
export const ID_VALIDE = /^u[0-9a-f]{4,6}$/;
export const caractereDe = (id) => (ID_VALIDE.test(id) ? String.fromCodePoint(parseInt(id.slice(1), 16)) : null);
/** Chemins SVG d'un kanji dans KanjiVG : séparés par « | », un par trait, dans l'ordre. */
export const traitsKvg = (chaine) => (typeof chaine === 'string' && chaine ? chaine.split('|') : []);

export const LIBELLE_ETAT_KANJI = Object.freeze({ nouveau: 'Nouveau', 'en-cours': 'En cours', maitrise: 'Maîtrisé', 'a-revoir': 'À revoir' });
export const etatKanji = (idx, id, jour) => etatDesFacettes(idx.get(idJournal(id)), jour);

/**
 * Kanji des leçons, sans doublon, dans l'ordre du parcours (N5 d'abord) : un kanji prend le niveau de sa première leçon du parcours.
 * L'identifiant d'un kanji est son point de code : cet ordre ne change aucun identifiant du journal.
 * @param {{numero: number, niveau?: string, kanji: {caractere: string, sens: string, on: string, kun: string, exemples: string}[]}[]} lecons
 */
export function construireKanji(lecons) {
  const liste = [], parId = new Map(), parLecon = new Map();
  for (const l of [...lecons].sort(ordreParcours)) {
    const ids = [];
    for (const x of l.kanji) {
      const id = idKanji(x.caractere);
      let k = parId.get(id);
      if (!k) {
        const lectures = (s) => String(s ?? '').split(/[・,、]/).map((t) => t.trim()).filter(Boolean);
        k = { id, car: x.caractere, sens: x.sens, on: lectures(x.on), kun: lectures(x.kun), exemples: String(x.exemples ?? '').split('・').map((t) => t.trim()).filter(Boolean), lecons: [], niveau: l.niveau ?? null };
        parId.set(id, k); liste.push(k);
      }
      if (!k.lecons.includes(l.numero)) k.lecons.push(l.numero);
      ids.push(id);
    }
    if (ids.length) parLecon.set(l.numero, { numero: l.numero, niveau: l.niveau ?? null, titre: l.titre ?? null, ids });
  }
  return { liste, parId, parLecon };
}

// ——— Correction : bilan trait par trait ———
export const LIBELLE_TRAIT = Object.freeze({
  ok: 'juste', sens: 'tracé à l’envers', ordre: 'dans le mauvais ordre', position: 'mal placé', forme: 'forme ou direction différente', manquant: 'manquant', 'en-trop': 'en trop',
});
/**
 * Statut de chaque trait attendu (et des traits en trop), d'après une correction : nombre, direction, position, ordre.
 * @param {ReturnType<typeof corriger>} res @returns {{trait: number, statut: keyof typeof LIBELLE_TRAIT}[]}
 */
export function bilanTraits(res) {
  const type = new Map();
  for (const d of res.diagnostics ?? []) if (d.trait != null && !type.has(d.trait) && LIBELLE_TRAIT[d.type]) type.set(d.trait, d.type);
  const out = [];
  for (let i = 1; i <= res.nbAttendus; i++) {
    if (i > res.nbTraces) out.push({ trait: i, statut: 'manquant' });
    else out.push({ trait: i, statut: type.get(i) ?? (res.fautifs?.includes(i) ? 'forme' : 'ok') });
  }
  for (let i = res.nbAttendus + 1; i <= res.nbTraces; i++) out.push({ trait: i, statut: 'en-trop' });
  return out;
}
/**
 * Compare le tracé de l'apprenant (points [x, y] dans le cadre 109 × 109) au modèle KanjiVG.
 * @param {ReturnType<typeof preparerModele>} modele @param {number[][][]} trace
 */
export function corrigerKanji(modele, trace) {
  const res = corriger(modele, trace);
  return { ...res, bilan: bilanTraits(res) };
}
export const modeleKanji = (chemins) => preparerModele(chemins);
/** Phrase résumant une correction (jamais culpabilisante). */
export function phraseCorrection(res, copie = false) {
  if (res.abandon) return 'Pas de souci : voici le modèle, avec l’ordre des traits. Ce kanji reviendra plus tard.';
  if (res.reussi) return copie ? 'Bien recopié : traits, ordre et sens sont conformes.' : 'Tracé reconnu : le nombre de traits, leur ordre et leur sens sont conformes.';
  const n = res.bilan.filter((b) => b.statut !== 'ok').length;
  return `${n} trait${n > 1 ? 's' : ''} à revoir. Le modèle est affiché, trait par trait ; les traits à corriger sont en rouge, marqués d’une croix.`;
}

// ——— Recherche et séries ———
/** Kanji correspondant à la requête : le caractère, un sens (français), une lecture (kana ou rōmaji). */
export function rechercherKanji(liste, requete, limite = 60) {
  const q = String(requete ?? '').trim();
  if (!q) return [];
  const qn = normaliser(q), kana = estJaponais(q) ? lectureComparable(q) : (/^[a-zA-Zāīūēō'’ -]+$/.test(q) ? lectureComparable(romajiVersKana(q) ?? '') : '');
  const res = [];
  for (const k of liste) {
    let s = 0;
    if (q.includes(k.car)) s = 100;
    if (qn.length >= 2) { const m = normaliser(k.sens); if (m === qn) s = Math.max(s, 90); else if (m.split(/[^a-z0-9]+/).includes(qn)) s = Math.max(s, 70); else if (m.includes(qn)) s = Math.max(s, 40); }
    // lecture kun « お-きる » : le mot entier (おきる) et la seule racine (お) sont tous deux reconnus
    if (kana) for (const l of [...k.on, ...k.kun]) for (const forme of [l.replace(/[-.]/g, ''), l.split(/[-.]/)[0]]) { const c = lectureComparable(versHiragana(forme)); if (!c) continue; if (c === kana) s = Math.max(s, 85); else if (kana.length >= 2 && c.startsWith(kana)) s = Math.max(s, 50); }
    if (s) res.push([s, k]);
  }
  return res.sort((a, b) => b[0] - a[0]).slice(0, limite).map((x) => x[1]);
}
const PRIORITE = { 'a-revoir': 0, 'en-cours': 1, nouveau: 2, maitrise: 3 };
/** Kanji d'une série, par priorité (à revoir, en cours, nouveaux, maîtrisés), ordre de la source à égalité. */
export function choisirKanjiSerie(candidats, idx, jour, n = 8) {
  return candidats.map((k, i) => [PRIORITE[etatKanji(idx, k.id, jour)], i, k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map((x) => x[2]);
}
export const SOURCE_SERIE = /^(revoir|nouveaux|tout|l\d{1,3}|n[1-5])$/;
export function resoudreSerie(d, source, idx, jour) {
  if (source === 'tout') return { titre: 'Tous les kanji des leçons', kanji: d.liste };
  if (source === 'revoir') return { titre: 'Kanji à reprendre', kanji: d.liste.filter((k) => etatKanji(idx, k.id, jour) === 'a-revoir') };
  if (source === 'nouveaux') return { titre: 'Kanji nouveaux', kanji: d.liste.filter((k) => etatKanji(idx, k.id, jour) === 'nouveau') };
  const lc = /^l(\d{1,3})$/.exec(source);
  if (lc) { const l = d.parLecon.get(Number(lc[1])); return l ? { titre: `Kanji de la leçon ${l.numero}`, kanji: l.ids.map((i) => d.parId.get(i)) } : null; }
  const nv = /^n([1-5])$/.exec(source);
  if (nv) { const niv = `N${nv[1]}`; return { titre: `Kanji du niveau ${niv}`, kanji: d.liste.filter((k) => k.niveau === niv) }; }
  return null;
}
