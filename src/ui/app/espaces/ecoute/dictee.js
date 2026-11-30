// KOTONOHA 2 · espace Écoute : logique pure de la dictée (aucun accès au DOM, au stockage ni au réseau).
// La dictée se saisit en kana. La lecture attendue vient des furigana du catalogue (« 毎朝{まいあさ} » → « まいあさ ») : rien n'est
// inventé. La comparaison est tolérante sur ce qui n'est pas de l'orthographe (espaces, ponctuation, hiragana ou katakana, tiret
// de prolongation, を/お, ぢ/じ, づ/ず) et stricte sur le reste : elle dit, caractère par caractère, ce qui est juste, faux, manquant
// ou en trop. Une saisie avec les kanji (clavier japonais) est aussi acceptée, comparée au texte d'origine.
import { segmenterFurigana, sansFurigana } from '../../../../core/catalogue.js';

const KANJI = /[㐀-鿿豈-﫿々〆]/u;
const VOYELLES = {
  a: 'あぁかがさざただなはばぱまやゃらわゎ', i: 'いぃきぎしじちぢにひびぴみり', u: 'うぅくぐすずっつづぬふぶぷむゆゅる',
  e: 'えぇけげせぜてでねへべぺめれ', o: 'おぉこごそぞとどのほぼぽもよょろをん',
};
const VERS_VOYELLE = new Map(Object.entries(VOYELLES).flatMap(([v, cs]) => [...cs].map((c) => [c, { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' }[v]])));
const PONCTUATION = /[\s、。，．,.！？!?…・･「」『』（）()［］\[\]｛｝{}〜～~:：;；"'“”‘’«»\-－—–]/gu;
const PLIAGE = new Map([['を', 'お'], ['ぢ', 'じ'], ['づ', 'ず']]);

/** Katakana → hiragana (les autres caractères sont laissés tels quels). */
export const enHiragana = (s) => String(s).replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/ヽ/g, 'ゝ').replace(/ヾ/g, 'ゞ');

/**
 * Lecture en kana d'un texte à furigana « 漢字{かんじ} ». `complet` : plus aucun kanji sans lecture (sinon la dictée en kana
 * n'a pas de réponse attendue fiable pour cette phrase).
 * @param {string} texte @returns {{kana: string, complet: boolean, texte: string}}
 */
export function lectureKana(texte) {
  let segs;
  try { segs = segmenterFurigana(texte); } catch { return { kana: sansFurigana(texte), complet: false, texte: sansFurigana(texte) }; }
  const kana = segs.map((s) => s.lecture ?? s.base).join('');
  return { kana, complet: !KANJI.test(kana), texte: sansFurigana(texte) };
}

/** Jetons comparables d'une saisie : `n` (forme pliée, comparée) et `o` (caractère à afficher, en hiragana). */
export function jetons(s) {
  const nette = enHiragana(String(s ?? '').normalize('NFKC')).replace(PONCTUATION, '');
  const out = [];
  for (const c of nette) {
    if (c === 'ー' && out.length) { const v = VERS_VOYELLE.get(out.at(-1).o); out.push({ n: v ?? 'ー', o: 'ー' }); continue; }
    out.push({ n: PLIAGE.get(c) ?? c, o: c });
  }
  return out;
}

/** Alignement de distance minimale (Levenshtein) entre deux suites de jetons ; rend la distance et les opérations dans l'ordre. */
function aligner(att, sai) {
  const n = att.length, m = sai.length;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (att[i - 1].n === sai[j - 1].n ? 0 : 1));
  }
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (att[i - 1].n === sai[j - 1].n ? 0 : 1)) {
      ops.push(att[i - 1].n === sai[j - 1].n ? { c: att[i - 1].o, etat: 'ok' } : { c: att[i - 1].o, etat: 'faux', saisi: sai[j - 1].o });
      i--; j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.push({ c: att[i - 1].o, etat: 'manque' }); i--; }
    else { ops.push({ c: sai[j - 1].o, etat: 'en-trop' }); j--; }
  }
  return { distance: d[n][m], ops: ops.reverse() };
}

/**
 * Compare une dictée à la phrase attendue.
 * @param {string} attendu texte à furigana d'origine @param {string} saisi ce que l'apprenant a écrit
 * @returns {{vide: boolean, juste: boolean, presque: boolean, taux: number, distance: number, reference: 'kana'|'texte', segments: {c: string, etat: 'ok'|'faux'|'manque'|'en-trop', saisi?: string}[]}}
 *   `taux` : part de la phrase attendue correctement écrite (0 à 1). `presque` : au plus un caractère sur dix de différence, mais pas juste.
 */
export function comparerDictee(attendu, saisi) {
  const lec = lectureKana(attendu);
  const sai = jetons(saisi);
  if (!sai.length) return { vide: true, juste: false, presque: false, taux: 0, distance: Infinity, reference: 'kana', segments: [] };
  const refs = [{ cle: 'kana', att: jetons(lec.kana) }];
  if (lec.texte !== lec.kana) refs.push({ cle: 'texte', att: jetons(lec.texte) });
  let meilleur = null;
  for (const r of refs) {
    const a = aligner(r.att, sai), taux = r.att.length ? Math.max(0, 1 - a.distance / Math.max(r.att.length, sai.length)) : 0;
    if (!meilleur || a.distance / Math.max(1, r.att.length) < meilleur.distance / Math.max(1, meilleur.longueur)) meilleur = { ...a, taux, reference: r.cle, longueur: r.att.length };
  }
  const juste = meilleur.distance === 0;
  return { vide: false, juste, presque: !juste && meilleur.distance <= Math.max(1, Math.floor(meilleur.longueur / 10)) && meilleur.taux >= 0.8, taux: meilleur.taux, distance: meilleur.distance, reference: meilleur.reference, segments: meilleur.ops };
}

/** Phrase utilisable en dictée : lecture complète et longueur raisonnable (3 à 40 caractères de kana). */
export const dicteePossible = (texte) => { const l = lectureKana(texte); return l.complet && jetons(l.kana).length >= 3 && jetons(l.kana).length <= 40; };

/**
 * Dictée à trous : les mots à kanji (segments avec furigana) sont remplacés par des blancs, que l'apprenant remplit en kana.
 * Au plus `max` trous, choisis de façon déterministe (le premier, puis le dernier, puis ceux du milieu) ; le reste de la phrase
 * est montré tel quel. Rend null si la phrase n'a aucun mot à kanji avec lecture (rien à compléter).
 * @param {string} texte texte à furigana @param {number} [max]
 * @returns {{parties: ({texte: string}|{trou: number, base: string, lecture: string})[], trous: {base: string, lecture: string}[]}|null}
 */
export function dicteeATrous(texte, max = 2) {
  let segs;
  try { segs = segmenterFurigana(texte); } catch { return null; }
  const idx = segs.map((s, i) => (s.lecture ? i : -1)).filter((i) => i >= 0);
  if (!idx.length) return null;
  const choisis = new Set([idx[0], idx.at(-1), ...idx.slice(1, -1)].slice(0, max));
  const parties = [], trous = [];
  segs.forEach((s, i) => {
    if (choisis.has(i)) { parties.push({ trou: trous.length, base: s.base, lecture: s.lecture }); trous.push({ base: s.base, lecture: s.lecture }); }
    else parties.push({ texte: s.base });
  });
  return { parties, trous };
}

/**
 * Vérifie les blancs d'une dictée à trous (même tolérance que la dictée complète).
 * @param {{base: string, lecture: string}[]} trous @param {string[]} saisies
 * @returns {{ok: boolean[], juste: boolean, nb: number}}
 */
export function verifierTrous(trous, saisies) {
  const ok = trous.map((t, i) => {
    const a = jetons(t.lecture), b = jetons(saisies[i] ?? ''), c = jetons(t.base);
    const egal = (x, y) => x.length > 0 && x.length === y.length && x.every((j, k) => j.n === y[k].n);
    return egal(a, b) || egal(c, b);
  });
  return { ok, juste: ok.length > 0 && ok.every(Boolean), nb: ok.filter(Boolean).length };
}
