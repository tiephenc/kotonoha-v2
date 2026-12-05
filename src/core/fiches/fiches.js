// KOTONOHA 2 · fiches de révision natives (lot E). Domaine pur, déterministe : aucune horloge, aucun hasard, aucun accès au DOM,
// au stockage ni au réseau. Les fiches sont FABRIQUÉES à partir du corpus du catalogue (core/catalogue.js, chargé et vérifié par ses
// empreintes) : chaque ligne d'une fiche est un champ réel du corpus ou une citation exacte d'un de ses champs. Rien n'est rédigé,
// traduit ni complété ici. Ce qui manque au corpus manque à la fiche (le rapport de couverture le chiffre).
//
// État : une fiche n'a AUCUN état propre. Son `sujet` est celui du moteur de consolidation (`kf:<élément>#<FACETTE>`), avec les mêmes
// éléments que les espaces Vocabulaire (`vocab:<id>`, ui/app/espaces/vocab/logique.js) et Kanji (`kanji:u<hex>`, espaces/kanji/logique.js).
// Une réponse à une fiche et une réponse dans l'espace correspondant alimentent donc la même facette : aucune progression en double.
// La grammaire n'a pas d'espace : son élément est celui des exercices et de la migration V1 (`v1:grammaire:g1-1`, core/lexique.js).
import { chargerCatalogue, appliquerCorrections } from '../catalogue.js';
import { facetSubject, FACETS } from '../consolidation.js';
import { contientKanji, contientLeMot, masquerKanji, motAvecLecture, nuancesEtRestrictions, sansFurigana } from './correspondance.js';

export const TYPES = Object.freeze(['vocabulaire', 'kanji', 'grammaire', 'contexte']);
/** Facettes exercées par chaque famille de fiche. */
export const FACETTES_FICHES = Object.freeze({
  vocabulaire: Object.freeze(['V-SEN', 'V-LEC', 'V-FOR']),
  kanji: Object.freeze(['K-SEN', 'K-ECR', 'K-REC', 'K-LCT']),
  grammaire: Object.freeze(['G-COMP', 'G-PROD']),
  contexte: Object.freeze(['V-SEN', 'G-COMP']),
});
export const MAX_EXEMPLES_VOCAB = 3;

const idKanji = (c) => `u${c.codePointAt(0).toString(16)}`;
const elementDeLoc = (loc) => loc.replace(/#/g, '~');
const L = (etiquette, texte, extra = {}) => ({ etiquette, texte: texte == null ? null : String(texte), ...extra });
/** Un motif de grammaire est du japonais seulement s'il n'a aucune lettre latine (« 〜てから ») ; « Les trois groupes » ou « Particule は »
 * sont du français, éventuellement mêlé de japonais, que l'écran balise passage par passage. */
const motifJa = (m) => /[぀-ヿ㐀-鿿]/u.test(String(m ?? '')) && !/[A-Za-zÀ-ÿ]/u.test(String(m ?? ''));
const lignes = (...l) => l.filter((x) => x && x.texte !== null && x.texte.trim() !== '');
const decoupeLectures = (s) => String(s ?? '').split(/[・,、]/).map((t) => t.trim()).filter(Boolean);
const fixe = (o) => Object.freeze(o);

/**
 * Fabrique toutes les fiches d'un catalogue chargé (`chargerCatalogue`, éventuellement corrigé).
 * @param {{ lecons: () => any[] }} catalogue
 * @param {{ jmv?: { lists: any[], notes: any[][] } | null }} [o] listes de fréquence JMdict (v1-jmv.json) : sens ANGLAIS, signalé comme tel
 */
export function construireFiches(catalogue, { jmv = null } = {}) {
  const lecons = [...catalogue.lecons()].sort((a, b) => a.numero - b.numero);
  const fiches = [];
  const ajoute = (f) => fiches.push(fixe({ ...f, recto: fixe(f.recto), verso: fixe(f.verso) }));
  const base = (l) => ({ lecon: l.numero, niveau: l.niveau, titreLecon: l.titre ?? null, origine: l.origine });

  // ——— Exemples réels par leçon (phrases du corpus rattachées à une grammaire) ———
  const exemplesDeLecon = new Map(lecons.map((l) => [l.numero, l.grammaire.flatMap((g) => g.exemples.map((e) => ({ ...e, grammaire: g })))]));

  // ——— Vocabulaire : un mot par (écriture, lecture), identifiant de sa première leçon (comme construireMots) ———
  const mots = [], parCle = new Map();
  const cle = (m, l) => `${m}\u0000${l}`;
  for (const l of lecons) {
    l.vocabulaire.forEach((v, i) => {
      let m = parCle.get(cle(v.mot, v.lecture));
      if (!m) { m = { id: `l${l.numero}-${i}`, loc: v.loc, mot: v.mot, lecture: v.lecture, sens: v.sens, langue: 'fr', sensEn: null, pos: null, lecons: [], premiere: l }; parCle.set(cle(v.mot, v.lecture), m); mots.push(m); }
      if (!m.lecons.includes(l.numero)) m.lecons.push(l.numero);
    });
  }
  if (jmv) {
    const notes = new Map(jmv.notes.map((n) => [n[0], n]));
    for (const liste of jmv.lists) for (const nid of liste.ids) {
      const n = notes.get(nid);
      if (!n) continue;
      const pos = n[12] === 'None' ? null : n[12];
      const m = parCle.get(cle(n[7], n[9]));
      if (m) { if (!m.sensEn) m.sensEn = n[10]; m.pos = m.pos ?? pos; continue; }
      const neuf = { id: nid, loc: `jmv:${nid}`, mot: n[7], lecture: n[9], sens: n[10], langue: 'en', sensEn: null, pos, lecons: [], premiere: null };
      parCle.set(cle(neuf.mot, neuf.lecture), neuf); mots.push(neuf);
    }
  }

  // Une glose française portée par plusieurs mots (même texte, écritures différentes) n'a pas de réponse unique : pas de fiche V-FOR.
  const clefGlose = (m) => (m.langue === 'fr' ? m.sens.trim().toLowerCase() : `en:${m.id}`);
  const compteGloses = new Map();
  for (const m of mots) compteGloses.set(clefGlose(m), (compteGloses.get(clefGlose(m)) ?? 0) + 1);
  const glosesDoubles = new Set([...compteGloses].filter(([, n]) => n > 1).map(([k]) => k));

  for (const m of mots) {
    const element = `vocab:${m.id}`;
    const l = m.premiere;
    const enAnglais = m.langue === 'en';
    // Exemples : phrases des leçons du mot qui contiennent exactement ce mot (écriture, lecture, groupes de furigana alignés).
    const exemples = [];
    for (const n of m.lecons) for (const e of exemplesDeLecon.get(n) ?? []) if (contientLeMot(m.mot, m.lecture, e.jp)) exemples.push(e);
    const ex = exemples.slice(0, MAX_EXEMPLES_VOCAB).map((e) => ({ loc: e.loc, ja: e.jp, fr: e.fr, grammaire: e.grammaire.loc }));
    const sens = L(enAnglais ? 'Sens (anglais, JMdict)' : 'Sens', m.sens, { langue: m.langue });
    const sensAnglais = m.sensEn ? L('Sens (anglais, JMdict)', m.sensEn, { langue: 'en' }) : null;
    const origineLecon = l ? L('Leçon d’origine', `${l.numero}${l.titre ? ` · ${l.titre}` : ''}`) : L('Source', 'Liste de fréquence JMdict');
    const commun = {
      type: 'vocabulaire', element, loc: m.loc, ...(l ? base(l) : { lecon: null, niveau: null, titreLecon: null, origine: 'jmdict' }),
      donnees: { expression: m.mot, lecture: m.lecture, sens: m.sens, langueSens: m.langue, sensAnglais: m.sensEn, categorie: m.pos, lecons: m.lecons, exemples: ex, exemplesTotal: exemples.length },
    };
    const versExemples = ex.map((e, i) => L(i === 0 ? 'Exemple' : 'Autre exemple', sansFurigana(e.ja), { ja: true, fr: e.fr, loc: e.loc }));
    const f = (facette, recto, verso) => ajoute({ ...commun, id: `fiche:${facette}:${m.loc}`, facette, sujet: facetSubject(`kc:${element}`, facette), recto, verso });
    f('V-SEN', { invite: 'Que signifie ce mot ?', lignes: lignes(L('Expression', m.mot, { ja: true })) },
      { lignes: lignes(L('Lecture', m.lecture, { ja: true }), sens, sensAnglais, origineLecon, ...versExemples) });
    if (contientKanji(m.mot)) {
      f('V-LEC', { invite: 'Comment se lit ce mot ?', lignes: lignes(L('Expression', m.mot, { ja: true })) },
        { lignes: lignes(L('Lecture', m.lecture, { ja: true }), sens, sensAnglais, origineLecon) });
    }
    if (!glosesDoubles.has(clefGlose(m))) f('V-FOR', { invite: 'Comment dit-on cela en japonais ?', lignes: lignes(sens) },
      { lignes: lignes(L('Expression', m.mot, { ja: true }), L('Lecture', m.lecture, { ja: true }), sensAnglais, origineLecon, ...versExemples) });

    // Compréhension en contexte d'un mot : une fiche par phrase réelle qui le contient (au plus MAX_EXEMPLES_VOCAB), facette V-SEN.
    // Un mot dont le sens affiché a plusieurs acceptions séparées par « ; » n'a pas de fiche de contexte : rien ne dit laquelle la phrase illustre.
    for (const e of m.sens.includes(';') ? [] : exemples.slice(0, MAX_EXEMPLES_VOCAB)) {
      ajoute({
        ...commun, type: 'contexte', id: `fiche:ctx:V-SEN:${m.loc}@${e.loc}`, facette: 'V-SEN', sujet: facetSubject(`kc:${element}`, 'V-SEN'),
        loc: e.loc, donnees: { ...commun.donnees, cible: { genre: 'mot', expression: m.mot, lecture: m.lecture }, phrase: { loc: e.loc, ja: e.jp, fr: e.fr, grammaire: e.grammaire.loc } },
        recto: { invite: `Que signifie « ${m.mot} » dans cette phrase ?`, lignes: lignes(L('Phrase', e.jp, { ja: true })) },
        verso: { lignes: lignes(L('Lecture', m.lecture, { ja: true }), sens, L('Traduction de la phrase', e.fr)) },
      });
    }
  }

  // ——— Kanji : un kanji par caractère, identifiant de sa première leçon (comme construireKanji) ———
  const kanjis = [], kanjiParId = new Map();
  for (const l of lecons) for (const x of l.kanji) {
    const id = idKanji(x.caractere);
    let k = kanjiParId.get(id);
    if (!k) { k = { id, loc: x.loc, car: x.caractere, sens: x.sens, on: x.on, kun: x.kun, exemples: x.exemples, premiere: l, lecons: [] }; kanjiParId.set(id, k); kanjis.push(k); }
    if (!k.lecons.includes(l.numero)) k.lecons.push(l.numero);
  }
  const motsConnus = [...mots.map((m) => ({ ecriture: m.mot, lecture: m.lecture }))];
  const parEcritureLecture = new Map(mots.filter((m) => m.langue === 'fr').map((m) => [`${m.mot}|${m.lecture}`, m]));
  for (const k of kanjis) for (const t of String(k.exemples ?? '').split('・')) { const p = motAvecLecture(t.trim()); if (p) motsConnus.push(p); }
  for (const k of kanjis) {
    const element = `kanji:${k.id}`, l = k.premiere;
    const on = decoupeLectures(k.on), kun = decoupeLectures(k.kun);
    const associes = String(k.exemples ?? '').split('・').map((t) => t.trim()).filter(Boolean).map((brut) => {
      const p = motAvecLecture(brut);
      const dansVoc = p ? parEcritureLecture.get(`${p.ecriture}|${p.lecture}`) : null;
      return { brut, ecriture: p?.ecriture ?? sansFurigana(brut), lecture: p?.lecture ?? null, sens: dansVoc ? dansVoc.sens : null };
    });
    const lectures = [L('Lectures on', on.join(' ; ') || null, { ja: true }), L('Lectures kun', kun.join(' ; ') || null, { ja: true })];
    const libelleAssocies = associes.map((a) => (a.lecture ? `${a.ecriture} (${a.lecture})` : a.ecriture)).join(' ; ');
    const versAssocies = L('Vocabulaire associé', libelleAssocies || null, { ja: true });
    const origineLecon = L('Leçon d’origine', `${l.numero}${l.titre ? ` · ${l.titre}` : ''}`);
    const commun = { type: 'kanji', element, loc: k.loc, ...base(l), donnees: { kanji: k.car, sens: k.sens, on, kun, vocabulaireAssocie: associes, lecons: k.lecons } };
    const f = (facette, suffixe, recto, verso, extra = {}) => ajoute({ ...commun, ...extra, id: `fiche:${facette}:${k.loc}${suffixe}`, facette, sujet: facetSubject(`kc:${element}`, facette), recto, verso });
    f('K-SEN', '', { invite: 'Quel est le sens de ce kanji ?', lignes: lignes(L('Kanji', k.car, { ja: true })) }, { lignes: lignes(L('Sens', k.sens), ...lectures, versAssocies, origineLecon) });
    f('K-ECR', '', { invite: 'Écrivez ce kanji.', lignes: lignes(L('Sens', k.sens), ...lectures) }, { lignes: lignes(L('Kanji', k.car, { ja: true }), versAssocies, origineLecon) });
    associes.forEach((a, i) => {
      if (!a.ecriture.includes(k.car)) return; // un mot associé qui ne contient pas le kanji ne donne pas de fiche
      const sensDuMot = a.sens ? L('Sens du mot', a.sens) : null;
      if (a.lecture) {
        if (!a.sens || a.sens.trim().toLowerCase() !== String(k.sens).trim().toLowerCase()) f('K-LCT', `@${i}`, { invite: 'Comment se lit ce mot ?', lignes: lignes(L('Mot', a.ecriture, { ja: true })) },
          { lignes: lignes(L('Lecture', a.lecture, { ja: true }), sensDuMot, L('Kanji', k.car, { ja: true }), L('Sens du kanji', k.sens), origineLecon) }, { donnees: { ...commun.donnees, mot: a } });
        const masque = a.sens ? masquerKanji(a.ecriture, a.lecture, k.car, motsConnus) : null; // sens du mot obligatoire au recto
        if (masque) {
          f('K-REC', `@${i}`, { invite: 'Quel kanji se cache sous ＿ ?', lignes: lignes(L('Mot', masque, { ja: true }), L('Lecture', a.lecture, { ja: true }), sensDuMot) },
            { lignes: lignes(L('Kanji', k.car, { ja: true }), L('Sens du kanji', k.sens), L('Mot complet', a.ecriture, { ja: true }), origineLecon) }, { donnees: { ...commun.donnees, mot: a } });
        }
      }
    });
  }

  // ——— Grammaire : une fiche G-COMP, une G-PROD, et une fiche de reconnaissance par exemple rattaché ———
  for (const l of lecons) for (const g of l.grammaire) {
    const element = elementDeLoc(g.loc);
    const { nuances, restrictions, registres } = nuancesEtRestrictions(g.explication ?? '');
    const note = typeof l.champs?.nuance === 'string' && l.champs.nuance.trim() ? { loc: `${l.loc}#nuance`, texte: l.champs.nuance } : null;
    const exs = g.exemples.map((e) => ({ loc: e.loc, ja: e.jp, fr: e.fr }));
    const versExs = exs.map((e, i) => L(i === 0 ? 'Exemple' : 'Autre exemple', e.ja, { ja: true, fr: e.fr, loc: e.loc }));
    const commun = {
      type: 'grammaire', element, loc: g.loc, ...base(l),
      donnees: { motif: g.motif, construction: g.forme, emploi: g.sens, explication: g.explication, nuances, restrictions, registres, noteLecon: note, exemples: exs, id: g.id },
    };
    const f = (facette, recto, verso) => ajoute({ ...commun, id: `fiche:${facette}:${g.loc}`, facette, sujet: facetSubject(`kc:${element}`, facette), recto, verso });
    f('G-COMP', { invite: 'Quel est l’emploi de cette construction ?', lignes: lignes(L('Motif', g.motif, { ja: motifJa(g.motif) })) },
      { lignes: lignes(L('Construction', g.forme, { ja: true }), L('Emploi', g.sens), L('Explication', g.explication),
        ...nuances.map((t) => L('Nuance', t)), ...restrictions.map((t) => L('Restriction', t)), ...registres.map((t) => L('Registre', t)), note ? L('Nuance de la leçon', note.texte) : null, ...versExs) });
    if (g.forme && g.sens) {
      f('G-PROD', { invite: 'Quelle construction employer pour dire cela ?', lignes: lignes(L('Emploi', g.sens), L('Motif', g.motif, { ja: motifJa(g.motif) })) },
        { lignes: lignes(L('Construction', g.forme, { ja: true }), L('Explication', g.explication), ...restrictions.map((t) => L('Restriction', t)), ...versExs) });
    }
    for (const e of g.exemples) {
      ajoute({
        ...commun, type: 'contexte', id: `fiche:ctx:G-COMP:${g.loc}@${e.loc}`, loc: e.loc, facette: 'G-COMP', sujet: facetSubject(`kc:${element}`, 'G-COMP'),
        donnees: { ...commun.donnees, cible: { genre: 'grammaire', motif: g.motif }, phrase: { loc: e.loc, ja: e.jp, fr: e.fr, grammaire: g.loc } },
        recto: { invite: 'Quelle construction cette phrase illustre-t-elle ?', lignes: lignes(L('Phrase', e.jp, { ja: true })) },
        verso: { lignes: lignes(L('Motif', g.motif, { ja: motifJa(g.motif) }), L('Construction', g.forme, { ja: true }), L('Emploi', g.sens), L('Traduction de la phrase', e.fr)) },
      });
    }
  }

  const parId = new Map(), parSujet = new Map();
  for (const f of fiches) {
    if (parId.has(f.id)) throw new Error(`fiches : identifiant en double ${f.id}`);
    parId.set(f.id, f);
    if (!parSujet.has(f.sujet)) parSujet.set(f.sujet, []);
    parSujet.get(f.sujet).push(f);
    if (!FACETS[f.facette]) throw new Error(`fiches : facette inconnue ${f.facette}`);
  }
  return Object.freeze({ fiches: Object.freeze(fiches), parId, parSujet, mots, kanjis });
}

/**
 * Charge le catalogue comme le fait `chargerCatalogue` (empreintes et volumes vérifiés ; suppléments N5 et N1 si `lireSupplement`),
 * applique la surcouche de corrections autorisées (`appliquerCorrections`, comme `chargerCatalogueServi` côté navigateur), puis fabrique
 * les fiches. Aucune donnée n'est lue autrement. La surcouche est obligatoire : sans elle, les fiches porteraient en silence le texte
 * d'origine, non corrigé. `corrections: null` demande explicitement le texte d'origine (contrôles du corpus brut).
 * @param {(nom: string) => Promise<string>} lire
 * @param {{ lireSupplement?: ((f: string) => Promise<string>) | null, jmv?: any, corrections: { corrections: any[] } | null }} o
 */
export async function chargerFiches(lire, { lireSupplement = null, jmv = null, corrections } = {}) {
  if (corrections === undefined) throw new Error('chargerFiches : surcouche de corrections requise (donnees/corrections/CORRECTIONS.json), ou null pour le texte d’origine');
  const verifie = await chargerCatalogue(lire, { lireSupplement });
  return construireFiches(corrections === null ? verifie : appliquerCorrections(verifie, corrections), { jmv });
}

/** Une fiche a-t-elle un contenu réel ? Recto et verso portent au moins une ligne non vide, et aucune ligne n'est vide. */
export function contenuReel(f) {
  const ok = (side) => Array.isArray(side.lignes) && side.lignes.length > 0 && side.lignes.every((x) => typeof x.texte === 'string' && x.texte.trim() !== '');
  return !!f.id && !!f.sujet && ok(f.recto) && ok(f.verso) && typeof f.recto.invite === 'string' && f.recto.invite !== '';
}

/** Sujet de consolidation d'une fiche (alias lisible). */
export const sujetDeFiche = (f) => f.sujet;
