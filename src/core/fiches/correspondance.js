// KOTONOHA 2 · fiches natives : règles de correspondance EXACTES entre le corpus et les fiches (domaine pur).
// Rien n'est deviné : un mot n'est « dans » une phrase que si son écriture s'y trouve à l'identique, alignée sur les groupes de
// furigana de la phrase, et que les lectures de la phrase redonnent exactement la lecture du mot. Aucun texte n'est produit ici.

const KANJI = /[㐀-䶿一-鿿豈-﫿々〆ヶ]/u;
const HIRAKATA = /^[぀-ヿー]+$/u;
export const contientKanji = (s) => KANJI.test(s);
export const sansFurigana = (s) => String(s ?? '').replace(/\{[^}]*\}/g, '');
const estKana = (s) => HIRAKATA.test(s);

/**
 * Unités d'une phrase à furigana : une unité par groupe « 漢字{かんじ} » (texte = les kanji, lecture = le contenu des accolades)
 * ou par caractère isolé (lecture = le caractère lui-même s'il est kana ou ponctuation, null s'il s'agit d'un kanji sans furigana).
 * Rend null si la phrase est mal formée (accolade isolée, imbriquée, ou groupe sans kanji avant lui).
 * @param {string} s @returns {{ t: string, r: string|null }[]|null}
 */
export function unitesDePhrase(s) {
  const out = []; let tampon = [];
  const vider = () => { for (const c of tampon) out.push({ t: c, r: KANJI.test(c) ? null : c }); tampon = []; };
  const cs = [...String(s)];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (c === '}') return null;
    if (c !== '{') { tampon.push(c); continue; }
    const j = cs.indexOf('}', i);
    if (j < 0) return null;
    const lecture = cs.slice(i + 1, j).join('');
    if (lecture.includes('{') || !estKana(lecture)) return null;
    let k = tampon.length; while (k > 0 && KANJI.test(tampon[k - 1])) k--;
    const base = tampon.slice(k).join('');
    if (!base) return null;
    tampon = tampon.slice(0, k); vider();
    out.push({ t: base, r: lecture }); i = j;
  }
  vider();
  return out;
}

/**
 * Le mot (écriture + lecture du corpus) figure-t-il dans la phrase ? Conditions cumulées : (1) l'écriture est une sous-suite exacte
 * des unités, sans couper un groupe de furigana ; (2) l'écriture contient au moins un kanji (un mot en kana seul est trop ambigu
 * pour être reconnu sans analyse morphologique : il est écarté) ; (3) les lectures des unités couvertes redonnent exactement la
 * lecture du mot. Rend le nombre d'occurrences retenues.
 * @param {string} mot @param {string} lecture @param {string} phrase phrase du corpus, avec furigana
 */
export function occurrencesDuMot(mot, lecture, phrase) {
  if (!mot || !lecture || !contientKanji(mot)) return 0;
  const u = unitesDePhrase(phrase);
  if (!u) return 0;
  const mc = [...mot];
  let n = 0;
  for (let i = 0; i < u.length; i++) {
    let txt = '', lec = '', j = i;
    while (j < u.length && [...txt].length < mc.length) { txt += u[j].t; if (u[j].r === null) { lec = null; } else if (lec !== null) lec += u[j].r; j++; }
    if (txt === mot && lec === lecture) n++;
  }
  return n;
}
export const contientLeMot = (mot, lecture, phrase) => occurrencesDuMot(mot, lecture, phrase) > 0;

/**
 * Lecture complète d'un mot écrit « 起{お}きる » ou « 閉店{へいてん} » (forme du champ « vocabulaire » des kanji). Rend
 * { ecriture, lecture } ou null si un kanji reste sans lecture.
 * @param {string} s
 */
export function motAvecLecture(s) {
  const u = unitesDePhrase(String(s).trim());
  if (!u || !u.length || u.some((x) => x.r === null)) return null;
  return { ecriture: u.map((x) => x.t).join(''), lecture: u.map((x) => x.r).join('') };
}

/** Découpe un texte en phrases sans couper un passage entre 「 」 ou « » ni une parenthèse. Texte conservé tel quel. @param {string} t */
export function phrases(t) {
  const out = []; let depth = 0, cur = '';
  const cs = [...String(t)];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i]; cur += c;
    if ('「«(（'.includes(c)) depth++;
    else if ('」»)）'.includes(c)) depth = Math.max(0, depth - 1);
    else if (depth === 0 && (c === '.' || c === '!' || c === '?' || c === '。') && (i + 1 >= cs.length || /\s/.test(cs[i + 1]))) { out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// Marqueurs explicites, ancrés sur des formulations réellement présentes dans le corpus. Une phrase n'est classée que si elle est
// citée telle quelle ; l'explication complète reste toujours donnée à côté.
const MARQUE_RESTRICTION = /(ne s['’]emploie|ne s['’]utilise|ne se (dit|met|construit)|on ne l['’]emploie|ne peut pas être|ne modifie pas|n['’]accepte ni|jamais)/i;
const MARQUE_REGISTRE = /à éviter/i; // simple note de registre : jamais classée en restriction
const MARQUE_NUANCE = /^(attention|piège|pièges|nuance|la nuance|contrairement|différence|la différence)(?![a-zà-ÿ])|(?<!sans )nuance/i;
/** Phrases de l'explication qui portent une restriction d'emploi, une nuance, une note de registre ; chaque phrase est une citation exacte. @param {string} expl */
export function nuancesEtRestrictions(expl) {
  const nuances = [], restrictions = [], registres = [];
  for (const p of phrases(expl)) {
    const brut = sansFurigana(p);
    if (MARQUE_REGISTRE.test(brut)) registres.push(p);
    else if (MARQUE_RESTRICTION.test(brut)) restrictions.push(p);
    else if (MARQUE_NUANCE.test(brut)) nuances.push(p);
  }
  return { nuances, restrictions, registres };
}

const CHIFFRE = /[〇零一二三四五六七八九十百千万0-9０-９]/u;
export const MASQUE = '＿';
/**
 * Masque d'un mot pour la fiche K-REC : le kanji visé est remplacé par « ＿ » (jamais « 〇 », qui est aussi le chiffre zéro).
 * Rend null si la fiche serait ambiguë ou trompeuse : mot d'un seul caractère, partie visible numérique, ou autre mot connu du
 * corpus (même lecture, même longueur) qui ne diffère que là où se trouve le kanji visé.
 * @param {string} ecriture @param {string} lecture @param {string} kanji @param {{ecriture: string, lecture: string}[]} connus
 */
export function masquerKanji(ecriture, lecture, kanji, connus) {
  const cs = [...ecriture];
  if (cs.length < 2 || !cs.includes(kanji)) return null;
  const visible = cs.filter((c) => c !== kanji);
  if (!visible.length || visible.some((c) => CHIFFRE.test(c))) return null;
  const pos = cs.map((c, i) => (c === kanji ? i : -1)).filter((i) => i >= 0);
  for (const w of connus) {
    if (w.ecriture === ecriture || w.lecture !== lecture) continue;
    const ws = [...w.ecriture];
    if (ws.length === cs.length && ws.every((c, i) => pos.includes(i) || c === cs[i])) return null;
  }
  return cs.map((c) => (c === kanji ? MASQUE : c)).join('');
}
