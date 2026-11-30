// KOTONOHA 2 · espace Lire : analyse d'un texte avec le dictionnaire intégré (vocabulaire et kanji repérés, répartition par niveau du
// parcours, estimation INDICATIVE). Logique pure : le dictionnaire (core/dictionnaire.js) et le catalogue sont passés en paramètres ;
// testée dans tests/unit/esp-lire-analyse.test.mjs. L'estimation reprend l'heuristique de la V1 (app/lecture.js, analyse) : part des
// mots hors parcours ou de niveau N2 et plus, part des kanji hors des leçons, part du N3 ; elle n'a aucune valeur d'évaluation.
import { decouper } from '../../../../core/dictionnaire.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { paragraphes } from './logique.js';

const KANJI = /[㐀-䶿一-鿿豈-﫿々]/u;
const ORDRE = ['N5', 'N4', 'N3', 'N2', 'N1'];

/** Niveau de la leçon citée dans la provenance d'une entrée (« leçon 12 », « kanji, leçon N5-3 »), ou null. */
const niveauDeSource = (src, cat) => {
  const m = /leçon (N[1-5]-B?\d{1,2}|\d{1,3})(?!\d)/.exec(String(src ?? ''));
  if (!m) return null;
  if (/^N[1-5]-/.test(m[1])) return m[1].slice(0, 2);
  return cat.lecon(Number(m[1]))?.niveau ?? null;
};

/**
 * @param {any} dico dictionnaire de `construireDico`
 * @param {string} texte texte de l'apprenant (japonais brut ou à furigana 漢字{かんじ})
 * @param {{lecon: (n: number) => any}} cat catalogue des leçons
 * @returns {{mots: {mot: string, forme: string, lecture: string, sens: string, langue: string, niveau: string|null, source: string}[], kanji: {c: string, niveau: string|null, sens: string}[], repartition: Record<string, number>, horsParcours: number, estimation: string, caracteres: number}}
 */
export function analyserTexte(dico, texte, cat) {
  const mots = [], vus = new Set();
  for (const p of paragraphes(texte)) {
    for (const j of decouper(dico, p)) {
      if (!j.entrees || j.compose) continue;
      const cle = j.base;
      if (vus.has(cle)) continue;
      vus.add(cle);
      // Les sens du parcours (français) priment sur ceux de JMdict (anglais) : ils donnent aussi le niveau.
      const e = j.entrees.find((x) => x.langue === 'fr' && !x.kanji) ?? j.entrees[0];
      mots.push({ mot: j.brut, forme: j.base, lecture: e.lecture || '', sens: e.sens, langue: e.langue || '', niveau: niveauDeSource(e.source, cat), source: e.source });
    }
  }
  const car = [...sansFurigana(texte)].filter((c) => KANJI.test(c));
  const kanji = [];
  for (const c of new Set(car)) {
    const e = (dico.index.get(c) || []).find((x) => x.kanji);
    kanji.push({ c, niveau: e ? niveauDeSource(e.source, cat) : null, sens: e?.sens ?? '' });
  }
  const repartition = Object.fromEntries(ORDRE.map((n) => [n, 0]));
  for (const m of mots) if (m.niveau && m.niveau in repartition) repartition[m.niveau]++;
  const horsParcours = mots.filter((m) => !m.niveau).length;
  const nb = mots.length || 1;
  const dur = (mots.filter((m) => !m.niveau || m.niveau === 'N2' || m.niveau === 'N1').length) / nb;
  const moyen = mots.filter((m) => m.niveau === 'N3').length / nb;
  const kHors = kanji.length ? kanji.filter((k) => !k.niveau).length / kanji.length : 0;
  const score = dur * 0.6 + kHors * 0.3 + moyen * 0.1;
  const estimation = !mots.length ? '—' : score < 0.18 ? 'N4 environ' : score < 0.32 ? 'N3 environ' : 'N2 ou plus';
  return { mots, kanji, repartition, horsParcours, estimation, caracteres: [...String(sansFurigana(texte)).replace(/\s/g, '')].length };
}
