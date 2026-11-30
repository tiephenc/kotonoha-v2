// KOTONOHA 2 · espace Lire : logique pure (aucun accès au DOM, au journal ni au réseau), testée dans tests/unit/esp-lire-logique.test.mjs.
// Un texte personnel est un document `texte` : { titre, source, date, texte, notes }. Un mot retenu est un document `note` :
// { genre: 'mot', titre, mot, lecture, sens, langue, source: {sorte, ref, titre}, phrase, texte }. Une observation de lecture sur un
// texte du parcours est un document `note` : { genre: 'observation-lecture', titre, texte, source: {sorte: 'lecon', ref} }.

export const TITRE_MAX = 120;
export const SOURCE_MAX = 120;
export const TEXTE_MAX = 60_000;
export const NOTES_MAX = 6_000;
export const RESUME_MAX = 3_000;
export const URL_MAX = 400;
/** Un document de la V2 pèse au plus 200 000 caractères une fois sérialisé : le texte et les notes restent largement en dessous. */
export const PHRASE_MAX = 240;

const JAPONAIS = /[぀-ヿ㐀-鿿豈-﫿ｦ-ﾟ]/u;
const KANJI = /[㐀-䶿一-鿿豈-﫿々]/u;
/** Le texte contient-il du japonais ? */
export const contientJaponais = (s) => JAPONAIS.test(String(s ?? ''));

/** Segment d'adresse d'un document (`ku:doc:<uuid>` -> `<uuid>`), compatible avec les segments autorisés du routeur. */
export const segmentDeDoc = (id) => String(id).replace(/^ku:doc:/, '');
export const SEGMENT_DOC = /^[a-z0-9][a-z0-9_-]{0,47}$/;
export const docDeSegment = (seg) => (SEGMENT_DOC.test(String(seg ?? '')) ? `ku:doc:${seg}` : null);

/** Adresse web utilisable comme lien de source : http(s) seulement (jamais javascript:, data:…). Retourne l'adresse nettoyée ou ''. */
export function urlSure(s) {
  const t = String(s ?? '').trim();
  if (!t || t.length > URL_MAX) return '';
  try { const u = new URL(t); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : ''; } catch { return ''; }
}

/** Retours à la ligne uniformes, bords nettoyés, jamais plus d'une ligne vide. */
export function normaliserTexte(s) {
  return String(s ?? '').replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
/** Paragraphes d'un texte collé : une ligne non vide = un paragraphe. */
export const paragraphes = (texte) => normaliserTexte(texte).split(/\n+/).map((p) => p.trim()).filter(Boolean);

/** Date `AAAA-MM-JJ` valide, ou chaîne vide. */
export function dateValide(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ''));
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
/** `2026-11-29` -> `29/11/2026`. */
export const dateFr = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };

/**
 * Valide le formulaire d'ajout ou de modification d'un texte. Retourne les données à enregistrer ou les erreurs par champ.
 * @param {{titre?: string, source?: string, date?: string, texte?: string, notes?: string}} f
 * @returns {{ok: true, data: {titre: string, source: string, date: string, texte: string, notes: string}} | {ok: false, erreurs: Record<string, string>}}
 */
export function validerTexte(f) {
  const titre = String(f.titre ?? '').trim().replace(/\s+/g, ' '), source = String(f.source ?? '').trim().replace(/\s+/g, ' ');
  const date = String(f.date ?? '').trim(), texte = normaliserTexte(f.texte), notes = String(f.notes ?? '').trim(), url = String(f.url ?? '').trim();
  const erreurs = {};
  if (url && !urlSure(url)) erreurs.url = 'L’adresse doit commencer par https:// (ou http://) ; laissez le champ vide si vous n’en avez pas.';
  if (!titre) erreurs.titre = 'Donnez un titre à ce texte, pour le retrouver ensuite.';
  else if (titre.length > TITRE_MAX) erreurs.titre = `Le titre est trop long (${TITRE_MAX} caractères au plus).`;
  if (source.length > SOURCE_MAX) erreurs.source = `La source est trop longue (${SOURCE_MAX} caractères au plus).`;
  if (date && !dateValide(date)) erreurs.date = 'Cette date n’est pas valide : choisissez-en une dans le calendrier, ou laissez le champ vide.';
  if (!texte) erreurs.texte = 'Collez le texte japonais à lire.';
  else if (!contientJaponais(texte)) erreurs.texte = 'Ce texte ne contient pas de japonais : collez un extrait écrit en japonais.';
  else if (texte.length > TEXTE_MAX) erreurs.texte = `Ce texte est trop long (${TEXTE_MAX.toLocaleString('fr-FR')} caractères au plus) : collez-en un extrait.`;
  if (notes.length > NOTES_MAX) erreurs.notes = `Les observations sont trop longues (${NOTES_MAX.toLocaleString('fr-FR')} caractères au plus).`;
  if (Object.keys(erreurs).length) return { ok: false, erreurs };
  return { ok: true, data: { titre, source, url, date, texte, notes } };
}

/** Chiffres de lecture, sans prétendre estimer un niveau JLPT : caractères, kanji distincts, part de kanji. */
export function statistiques(texte) {
  const s = String(texte ?? '').replace(/\s/g, '');
  const car = [...s];
  const kanji = new Set(car.filter((c) => KANJI.test(c)));
  const nbKanji = car.filter((c) => KANJI.test(c)).length;
  return { caracteres: car.length, kanjiDistincts: kanji.size, tauxKanji: car.length ? nbKanji / car.length : 0, paragraphes: paragraphes(texte).length };
}

/** Phrase (jusqu'à 。！？) d'un paragraphe qui contient la forme donnée ; à défaut le début du paragraphe. Sans furigana. */
export function phraseContenant(paragraphe, forme) {
  const plain = String(paragraphe ?? '').replace(/\{[^}]*\}/g, '');
  const phrases = plain.match(/[^。！？!?]+[。！？!?]?/gu) ?? [plain];
  const p = phrases.find((x) => x.includes(forme)) ?? plain;
  return p.trim().slice(0, PHRASE_MAX);
}

/** Document `note` d'un mot retenu. `source` : { sorte: 'lecon'|'texte', ref, titre }. */
export function donneesMot({ mot, lecture = '', sens, langue = '', source, phrase = '' }) {
  const m = String(mot).slice(0, 60), l = String(lecture ?? '').slice(0, 80), s = String(sens).slice(0, 300);
  return {
    genre: 'mot', titre: m, mot: m, lecture: l, sens: s, langue: String(langue ?? ''),
    source: { sorte: source.sorte, ref: String(source.ref), titre: String(source.titre ?? '').slice(0, TITRE_MAX) },
    phrase: String(phrase ?? '').slice(0, PHRASE_MAX), texte: `${l ? `${l} · ` : ''}${s}`,
  };
}
/** Notes de genre « mot » parmi des documents `note`. */
export const motsRetenus = (notes) => notes.filter((d) => d?.data?.genre === 'mot');
/** Le mot est-il déjà retenu ? Même mot et même lecture. */
export const dejaRetenu = (notes, mot, lecture = '') => motsRetenus(notes).some((d) => d.data.mot === mot && (d.data.lecture || '') === (lecture || ''));

/** Textes dont le titre, la source ou le contenu contiennent la recherche (sans tenir compte de la casse). */
export function chercherTextes(docs, q) {
  const k = String(q ?? '').trim().toLocaleLowerCase('fr');
  if (!k) return docs;
  return docs.filter((d) => [d.data.titre, d.data.source, d.data.texte, d.data.notes].some((x) => String(x ?? '').toLocaleLowerCase('fr').includes(k)));
}

/**
 * Leçons du catalogue qui ont un texte de lecture, par niveau dans l'ordre du parcours.
 * @param {{niveaux: Record<string, {unites: number[]}>, lecon: (n: number) => any}} cat
 * @returns {{niveau: string, lecons: any[]}[]}
 */
export function textesParNiveau(cat) {
  return Object.keys(cat.niveaux).map((niveau) => ({
    niveau,
    lecons: [...cat.niveaux[niveau].unites].sort((a, b) => a - b).map((n) => cat.lecon(n)).filter((l) => l?.lecture),
  })).filter((g) => g.lecons.length);
}

/**
 * Version à garder par défaut lors de l'affichage d'un conflit : jamais choisie à la place de l'apprenant ; cette fonction ne sert
 * qu'à présenter les versions dans un ordre stable (la plus récente d'abord).
 */
export const versionsEnConflit = (doc) => [{ obj: doc.obj, t: doc.t, data: doc.data }, ...doc.conflits].sort((a, b) => b.t - a.t || (a.obj < b.obj ? -1 : 1));

/** Observations des deux versions réunies pour une fusion : chaque observation distincte est gardée une fois. */
export function fusionnerNotes(...notes) {
  const vus = new Set(), out = [];
  for (const n of notes) { const t = String(n ?? '').trim(); if (t && !vus.has(t)) { vus.add(t); out.push(t); } }
  return out.join('\n\n— autre version —\n\n');
}
