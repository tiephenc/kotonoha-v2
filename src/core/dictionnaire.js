// KOTONOHA 2.0 · dictionnaire de lecture (domaine pur, sans DOM ni réseau).
// Sources, par ordre de priorité : le vocabulaire des leçons (sens français) puis l'extrait JMdict de la V1
// (8 188 entrées, sens anglais, CC BY-SA 4.0, EDRDG, repris sans modification). Rien n'est traduit ni inventé :
// un sens anglais reste affiché en anglais et signalé comme tel.
//
// Découpage : plus longue correspondance à partir de chaque position, avec une dé-flexion simple (formes en ます,
// て, た, ない, たい, adjectifs en く / かった…), sans jamais couper un mot porteur de furigana. C'est une aide de
// lecture, pas une analyse morphologique : un mot peut ne pas être reconnu, ou l'être sous une forme voisine.
import { segmenterFurigana } from './catalogue.js';

export const EMPREINTE_JMV = 'd8c64a40748f97a2f43f6179b5190205d717c417aa7a214c85c7900126eca561';
export const EMPREINTE_JMDICT = 'b3de71f80027af26da3b8995a2933ab6596bb07f62187ceca3888dd4e99de2d2';
export const LICENCE_JMV = 'Sens anglais : JMdict © Electronic Dictionary Research and Development Group (EDRDG), licence CC BY-SA 4.0 (entrées courantes, édition jmdict-simplified, et extrait de KOTONOHA V1), sans modification des sens.';

const KANJI = /[㐀-鿿豈-﫿々]/u;
const JAPONAIS = /[぀-ヿ㐀-鿿豈-﫿々ー]/u;
const KANA_SEUL = /^[぀-ヿー]+$/u;

/**
 * @param {{mot: string, lecture?: string, sens: string, lecon?: string|number}[]} vocab vocabulaire des leçons (français)
 * @param {any} [jmv] valeur de v1-jmv.json (`{notes: [...]}`), facultative
 * @param {{kanji?: {caractere: string, sens: string, on?: string, kun?: string, lecon?: string|number}[], anki?: {mot: string, lecture?: string, sens: string}[]}} [o]
 *   kanji des leçons (sens d'un kanji isolé, en dernier recours) et entrées tirées des fiches Anki de l'appareil
 * @param {any} [o.jmdict] valeur de donnees/dictionnaire/jmdict-commun.json (entrées courantes de JMdict, sens anglais)
 */
export function construireDico(vocab, jmv = null, { kanji = [], anki = [], jmdict = null } = {}) {
  const index = new Map();
  let max = 1;
  const ajouter = (cle, e) => {
    if (!cle || !JAPONAIS.test(cle)) return;
    const l = index.get(cle);
    if (l) { if (!l.some((x) => x.mot === e.mot && x.lecture === e.lecture && x.langue === e.langue)) l.push(e); } else index.set(cle, [e]);
    if (cle.length > max) max = cle.length;
  };
  for (const v of vocab) {
    const e = Object.freeze({ mot: v.mot, lecture: v.lecture || '', sens: v.sens, langue: 'fr', source: v.lecon != null ? `leçon ${v.lecon}` : 'leçons' });
    ajouter(v.mot, e);
    if (v.lecture && KANA_SEUL.test(v.mot)) ajouter(v.lecture, e);
  }
  for (const k of kanji) {
    if (!k.caractere || !k.sens) continue;
    ajouter(k.caractere, Object.freeze({ mot: k.caractere, lecture: [k.on, k.kun].filter(Boolean).join(' · '), sens: k.sens, langue: 'fr', kanji: true, source: k.lecon != null ? `kanji, leçon ${k.lecon}` : 'kanji des leçons' }));
  }
  for (const a of anki) ajouter(a.mot, Object.freeze({ mot: a.mot, lecture: a.lecture || '', sens: a.sens, langue: 'inconnue', source: 'vos fiches Anki' }));
  for (const [ks, rs, sens, usuel] of jmdict?.mots ?? []) {
    const lecture = rs[0] || '';
    for (const k of ks) ajouter(k, Object.freeze({ mot: k, lecture, sens, langue: 'en', source: 'JMdict' }));
    if (!ks.length || usuel) for (const r of rs) ajouter(r, Object.freeze({ mot: ks[0] || r, lecture: r, sens, langue: 'en', source: 'JMdict' }));
  }
  for (const n of jmv?.notes ?? []) {
    const [mot, lecture, sens, nature] = [n[7], n[9], n[10], n[12]];
    if (typeof mot !== 'string' || typeof sens !== 'string') continue;
    ajouter(mot, Object.freeze({ mot, lecture: lecture || '', sens, langue: 'en', nature: nature || '', source: 'JMdict' }));
  }
  return { index, max, taille: index.size };
}

/**
 * Fiches Anki de l'appareil -> entrées : le premier champ court entièrement japonais est le mot, un champ de kana seuls
 * sa lecture, le premier champ sans japonais son sens. Une fiche qui ne suit pas ce schéma (phrase, image…) est ignorée.
 * @param {{champs: string[]}[]} notes @param {(s: string) => string} texte champ Anki -> texte brut
 */
export function entreesAnki(notes, texte) {
  const out = [];
  for (const n of notes) {
    const c = (n.champs || []).map((v) => texte(v));
    const i = c.findIndex((v) => v && v.length <= 12 && [...v].every((x) => JAPONAIS.test(x)));
    if (i < 0) continue;
    const lecture = c.find((v, k) => k !== i && v && KANA_SEUL.test(v) && v.length <= 16) || '';
    const sens = c.find((v, k) => k !== i && v && !JAPONAIS.test(v) && /\p{L}/u.test(v));
    if (sens) out.push({ mot: c[i], lecture, sens: sens.length > 200 ? `${sens.slice(0, 199)}…` : sens });
  }
  return out;
}

// ——— Dé-flexion ———
const RANGS = { u: 'うくぐすつぬぶむる', i: 'いきぎしちにびみり', a: 'わかがさたなばまら' };
const godan = (rang, fin, base) => [...RANGS[rang]].map((k, n) => [k + fin, RANGS.u[n] + base]);
const RENYOU = ['ます', 'ました', 'ません', 'ませんでした', 'ましょう', 'たい', 'たかった', 'たくない', 'ながら', 'なさい', 'すぎる'];
const NEG = ['ない', 'なかった', 'なくて', 'ないで', 'れる', 'れた', 'せる'];
/** [suffixe, remplacement] ; appliquées récursivement (profondeur 3) : 食べています → 食べている → 食べて → 食べる. */
export const REGLES = Object.freeze([
  ...['ている', 'ています', 'ていた', 'ていました', 'てください', 'てしまう', 'てしまった', 'てみる', 'ておく'].flatMap((s) => [[s, 'て'], [s.replace('て', 'で'), 'で']]),
  ...RENYOU.flatMap((s) => [[s, 'る'], ...godan('i', s, '')]),
  ...NEG.flatMap((s) => [[s, 'る'], ...godan('a', s, '')]),
  ['て', 'る'], ['た', 'る'], ['れば', 'る'],
  ['って', 'う'], ['って', 'つ'], ['って', 'る'], ['った', 'う'], ['った', 'つ'], ['った', 'る'],
  ['んで', 'ぬ'], ['んで', 'ぶ'], ['んで', 'む'], ['んだ', 'ぬ'], ['んだ', 'ぶ'], ['んだ', 'む'],
  ['いて', 'く'], ['いた', 'く'], ['いで', 'ぐ'], ['いだ', 'ぐ'], ['して', 'す'], ['した', 'す'],
  ['行って', '行く'], ['行った', '行く'],
  ['します', 'する'], ['しました', 'する'], ['しません', 'する'], ['しない', 'する'], ['して', 'する'], ['した', 'する'], ['したい', 'する'],
  ['きます', 'くる'], ['きました', 'くる'], ['こない', 'くる'], ['きて', 'くる'], ['きた', 'くる'],
  ['かった', 'い'], ['くない', 'い'], ['くなかった', 'い'], ['くて', 'い'], ['ければ', 'い'], ['く', 'い'], ['さ', 'い'], ['そう', 'い'],
  ['です', ''], ['でした', ''], ['な', ''], ['に', ''],
]);

/** Formes candidates (la forme lue d'abord), avec la chaîne des règles appliquées. */
export function deflechir(s) {
  const vus = new Map([[s, 0]]), file = [s];
  for (let k = 0; k < file.length; k++) {
    const f = file[k], prof = vus.get(f);
    if (prof >= 3) continue;
    for (const [suf, rep] of REGLES) {
      if ((f.length > suf.length || KANJI.test(suf)) && f.endsWith(suf)) {
        const g = f.slice(0, -suf.length) + rep;
        if (!vus.has(g)) { vus.set(g, prof + 1); file.push(g); }
      }
    }
  }
  return file;
}

/** Entrées d'une forme lue : [forme du dictionnaire, entrées] ou null. */
export function chercher(dico, s) {
  for (const f of deflechir(s)) { const e = dico.index.get(f); if (e) return { base: f, entrees: e }; }
  return null;
}

/**
 * Découpe un texte à furigana « 漢字{かんじ} » en jetons : {texte (avec furigana), brut, base?, entrees?}.
 * Les jetons sans entrée sont regroupés. Un mot de kana seuls n'est retenu qu'à partir de deux caractères
 * (les particules isolées ne sont pas proposées).
 */
export function decouper(dico, texte) {
  let segs;
  try { segs = segmenterFurigana(texte); } catch { return [{ texte, brut: texte }]; }
  // unités atomiques : un groupe à furigana ne se coupe pas ; le reste, caractère par caractère
  const unites = segs.flatMap((s) => (s.lecture ? [{ base: s.base, src: `${s.base}{${s.lecture}}` }] : [...s.base].map((c) => ({ base: c, src: c }))));
  const out = [];
  let libre = null;
  const pousserLibre = (u) => { if (!libre) { libre = { texte: '', brut: '' }; out.push(libre); } libre.texte += u.src; libre.brut += u.base; };
  for (let i = 0; i < unites.length;) {
    let trouve = null;
    if (JAPONAIS.test(unites[i].base)) {
      let s = '', fins = [];
      for (let j = i; j < unites.length && s.length < dico.max + 6 && JAPONAIS.test(unites[j].base); j++) { s += unites[j].base; fins.push([j + 1, s]); }
      for (let k = fins.length - 1; k >= 0 && !trouve; k--) {
        const [fin, forme] = fins[k];
        if (forme.length < 2 && !KANJI.test(forme)) continue;
        const r = chercher(dico, forme);
        if (r) trouve = { fin, forme, ...r };
      }
    }
    // groupe à furigana absent du dictionnaire : sens de chacun de ses kanji, signalé comme tel
    if (!trouve && unites[i].src !== unites[i].base) {
      const parts = [...unites[i].base].map((c) => (dico.index.get(c) || []).find((e) => e.kanji)).filter(Boolean);
      if (parts.length) trouve = { fin: i + 1, forme: unites[i].base, base: unites[i].base, entrees: parts, compose: true };
    }
    if (!trouve) { pousserLibre(unites[i]); i++; continue; }
    libre = null;
    out.push({ texte: unites.slice(i, trouve.fin).map((u) => u.src).join(''), brut: trouve.forme, base: trouve.base, entrees: trouve.entrees, ...(trouve.compose ? { compose: true } : {}) });
    i = trouve.fin;
  }
  return out;
}
