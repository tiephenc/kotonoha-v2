// KOTONOHA 2 · espace Vocabulaire : logique pure (aucun DOM, aucun accès réseau, aucune horloge).
// Elle assemble les mots (vocabulaire des leçons, en français, et listes de fréquence JMdict, en anglais), les recherche
// (écriture, kana, rōmaji, sens), calcule l'état de chaque mot depuis le moteur de consolidation (core/consolidation.js :
// jamais un compteur à part) et fabrique les questions des séances. Rien n'est traduit ni inventé : un sens anglais reste
// affiché en anglais et signalé comme tel.
import { parseFacet, scheduled } from '../../../../core/consolidation.js';
import { permutation, rng } from '../../../../core/melange.js';
import { ordreParcours } from '../../../../core/carte-parcours.js';

export const ESPACE_ID = 'vocab';
/** Identifiant d'un mot dans le journal : `vocab:<id du mot>` (id du mot : jeton court, utilisable dans une adresse). */
export const idJournal = (id) => `${ESPACE_ID}:${id}`;

const KANJI = /[㐀-䶿一-鿿豈-﫿々]/u;
const JAPONAIS = /[぀-ヿ㐀-鿿豈-﫿々ー]/u;
export const contientKanji = (s) => KANJI.test(s);
export const estJaponais = (s) => JAPONAIS.test(s);

// ——— Texte : normalisations ———
/** Minuscules sans accents (comparaison de sens français et anglais, de rōmaji). */
export const normaliser = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').trim();
/** Katakana -> hiragana (la barre de prolongation ー reste). */
export const versHiragana = (s) => String(s ?? '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
/** Lecture comparable : hiragana, sans espace, voyelles longues en écriture unique (おお = おう, ええ = えい). */
export const lectureComparable = (s) => versHiragana(String(s ?? '').normalize('NFKC')).replace(/[\s・'’-]/g, '').replace(/おお/g, 'おう').replace(/ええ/g, 'えい');

const SYLLABES = (() => {
  const t = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お', n: 'ん' };
  const lignes = {
    k: 'かきくけこ', g: 'がぎぐげご', s: 'さしすせそ', z: 'ざじずぜぞ', t: 'たちつてと', d: 'だぢづでど', h: 'はひふへほ', b: 'ばびぶべぼ', p: 'ぱぴぷぺぽ', m: 'まみむめも', r: 'らりるれろ',
  };
  for (const [c, ks] of Object.entries(lignes)) [...ks].forEach((k, i) => { t[c + 'aiueo'[i]] = k; });
  Object.assign(t, { shi: 'し', si: 'し', chi: 'ち', ti: 'ち', tsu: 'つ', tu: 'つ', fu: 'ふ', ji: 'じ', zi: 'じ', ya: 'や', yu: 'ゆ', yo: 'よ', wa: 'わ', wo: 'を', na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の', di: 'ぢ', du: 'づ', hu: 'ふ' });
  const petits = { ya: 'ゃ', yu: 'ゅ', yo: 'ょ' };
  const base = { ky: 'き', gy: 'ぎ', sh: 'し', sy: 'し', j: 'じ', jy: 'じ', zy: 'じ', ch: 'ち', ty: 'ち', cy: 'ち', ny: 'に', hy: 'ひ', by: 'び', py: 'ぴ', my: 'み', ry: 'り', dy: 'ぢ' };
  for (const [c, k] of Object.entries(base)) {
    for (const v of ['a', 'u', 'o']) {
      const y = 'y' + v;
      t[c + v] = k + petits[y]; // sha = し + ゃ ; ja = じ + ゃ ; jya aussi
    }
    if (['sh', 'ch', 'j'].includes(c)) t[c + 'e'] = k + 'ぇ';
  }
  return t;
})();
const MACRONS = { ā: 'aa', ī: 'ii', ū: 'uu', ē: 'ee', ō: 'ou', Ā: 'aa', Ī: 'ii', Ū: 'uu', Ē: 'ee', Ō: 'ou' };

/**
 * Rōmaji (Hepburn ou Kunrei, voyelles longues en macron ou doublées) -> hiragana. Rend null si le texte n'est pas du rōmaji complet.
 * @param {string} texte
 */
export function romajiVersKana(texte) {
  let s = String(texte ?? '').normalize('NFC').toLowerCase().replace(/[āīūēō]/g, (c) => MACRONS[c]).replace(/[\s]/g, '');
  if (!s || !/^[a-z'’-]+$/.test(s)) return null;
  let out = '';
  while (s) {
    if (s[0] === '-' ) { s = s.slice(1); continue; }
    if (/^n['’]/.test(s)) { out += 'ん'; s = s.slice(2); continue; }
    if (/^tch/.test(s)) { out += 'っ'; s = s.slice(1); continue; }
    if (s.length >= 2 && s[0] === s[1] && /[kgszjtdhbpmrfwcy]/.test(s[0]) && s[0] !== 'n') { out += 'っ'; s = s.slice(1); continue; }
    if (s[0] === 'n' && (s.length === 1 || !/[aiueoy]/.test(s[1]))) { out += 'ん'; s = s.slice(1); continue; }
    let ok = false;
    for (const n of [3, 2, 1]) {
      const k = s.slice(0, n);
      if (SYLLABES[k] && k !== 'n') { out += SYLLABES[k]; s = s.slice(n); ok = true; break; }
    }
    if (!ok) return null;
  }
  return out;
}

// ——— Construction des mots ———
/**
 * @typedef {{ id: string, mot: string, lecture: string, sens: string, langue: 'fr'|'en', sensEn: string|null, pos: string|null, kanji: boolean,
 *   lecons: number[], listes: {id: string, rang: number}[], sensN: string, lectureN: string, motN: string, rangParcours: number }} Mot
 */
/**
 * Mots des leçons (vocabulaire, sens français) puis des listes de fréquence (JMdict, sens anglais). Un mot présent dans les deux
 * (même écriture, même lecture) n'est qu'une fiche : son identifiant est celui de sa première leçon, il porte aussi sa liste.
 * @param {{numero: number, niveau?: string, titre?: string|null, vocabulaire: {mot: string, lecture: string, sens: string}[]}[]} lecons
 * @param {{lists: {id: string, name: string, step: number, ids: string[]}[], notes: any[][]}|null} jmv valeur de v1-jmv.json
 */
export function construireMots(lecons, jmv = null) {
  /** @type {Mot[]} */
  const mots = [], parId = new Map(), parCle = new Map();
  const cle = (m, l) => `${m}\u0000${l}`;
  const creer = (o) => {
    const m = { pos: null, sensEn: null, lecons: [], listes: [], ...o };
    m.kanji = contientKanji(m.mot);
    m.sensN = normaliser(`${m.sens} ${m.sensEn ?? ''}`);
    m.lectureN = lectureComparable(m.lecture);
    m.motN = m.mot;
    mots.push(m); parId.set(m.id, m); parCle.set(cle(m.mot, m.lecture), m);
    return m;
  };
  const tri = [...lecons].sort((a, b) => a.numero - b.numero);
  const parLecon = [];
  for (const l of tri) {
    const ids = [];
    l.vocabulaire.forEach((v, i) => {
      const k = cle(v.mot, v.lecture);
      let m = parCle.get(k);
      if (!m) m = creer({ id: `l${l.numero}-${i}`, mot: v.mot, lecture: v.lecture, sens: v.sens, langue: 'fr' });
      if (!m.lecons.includes(l.numero)) m.lecons.push(l.numero);
      ids.push(m.id);
    });
    if (ids.length) parLecon.push({ numero: l.numero, niveau: l.niveau ?? null, titre: l.titre ?? null, motIds: ids });
  }
  const listes = [];
  if (jmv) {
    const notes = new Map(jmv.notes.map((n) => [n[0], n]));
    for (const L of jmv.lists) {
      const ids = [];
      L.ids.forEach((nid, i) => {
        const n = notes.get(nid);
        if (!n) return;
        const mot = n[7], lecture = n[9], sens = n[10], k = cle(mot, lecture);
        let m = parCle.get(k);
        if (m) { if (!m.sensEn) m.sensEn = sens; m.sensN = normaliser(`${m.sens} ${m.sensEn}`); m.pos = m.pos ?? (n[12] === 'None' ? null : n[12]); }
        else m = creer({ id: nid, mot, lecture, sens, langue: 'en', pos: n[12] === 'None' ? null : n[12] });
        if (!m.listes.some((x) => x.id === L.id)) m.listes.push({ id: L.id, rang: i + 1 });
        ids.push(m.id);
      });
      listes.push({ id: L.id, nom: L.name, step: L.step, motIds: ids });
    }
  }
  // Rang du mot dans le parcours (N5 d'abord) : sa première leçon dans l'ordre du parcours ; Infinity hors des leçons. Il ordonne
  // les mots nouveaux d'une séance. L'identifiant, lui, reste celui de la première leçon par numéro (journal inchangé).
  const rangLecon = new Map([...lecons].sort(ordreParcours).map((l, i) => [l.numero, i]));
  for (const m of mots) m.rangParcours = m.lecons.reduce((r, n) => Math.min(r, rangLecon.get(n) ?? Infinity), Infinity);
  return { mots, parId, listes, parLecon };
}

/** Nom court d'une liste de fréquence : « 1 à 500 ». @param {string} nom « JMdict nf01 (mots de fréquence 1 à 500) » */
export function plageDeListe(nom) { const m = /fréquence (\d+) à (\d+)/.exec(nom ?? ''); return m ? { de: Number(m[1]), a: Number(m[2]) } : null; }

// ——— Recherche ———
/**
 * Mots correspondant à une requête : écriture, lecture (kana ou rōmaji), sens (français ou anglais).
 * @param {Mot[]} mots @param {string} requete @param {number} [limite]
 */
export function rechercher(mots, requete, limite = 80) {
  const q = String(requete ?? '').trim();
  if (!q) return [];
  const qn = normaliser(q);
  const japonais = estJaponais(q);
  const kana = japonais ? lectureComparable(q) : (/^[a-zA-Zāīūēō'’ -]+$/.test(q) ? romajiVersKana(q) : null);
  const kanaC = kana ? lectureComparable(kana) : null;
  const res = [];
  for (const m of mots) {
    let s = 0;
    if (japonais) {
      if (m.mot === q) s = Math.max(s, 100);
      else if (m.mot.startsWith(q)) s = Math.max(s, 80);
      else if (m.mot.includes(q)) s = Math.max(s, 60);
    }
    if (kanaC && kanaC.length >= 1) {
      if (m.lectureN === kanaC) s = Math.max(s, 95);
      else if (kanaC.length >= 2 && m.lectureN.startsWith(kanaC)) s = Math.max(s, 75);
      else if (kanaC.length >= 2 && m.lectureN.includes(kanaC)) s = Math.max(s, 50);
    }
    if (!japonais && qn.length >= 2) {
      const mots = m.sensN.split(/[^a-z0-9]+/);
      if (m.sensN === qn) s = Math.max(s, 90);
      else if (mots.includes(qn)) s = Math.max(s, 70);
      else if (m.sensN.includes(qn)) s = Math.max(s, 40);
    }
    if (s > 0) res.push([s, m]);
  }
  res.sort((a, b) => b[0] - a[0] || (a[1].langue === b[1].langue ? 0 : a[1].langue === 'fr' ? -1 : 1) || (a[1].lecons[0] ?? 9999) - (b[1].lecons[0] ?? 9999) || (a[1].listes[0]?.rang ?? 0) - (b[1].listes[0]?.rang ?? 0));
  return res.slice(0, limite).map((x) => x[1]);
}

// ——— État des mots (dérivé du journal, via le moteur de consolidation) ———
export const ETATS = Object.freeze(['nouveau', 'en-cours', 'maitrise', 'a-revoir']);
export const LIBELLE_ETAT = Object.freeze({ nouveau: 'Nouveau', 'en-cours': 'En cours', maitrise: 'Maîtrisé', 'a-revoir': 'À revoir' });
/** Phrase qui explique chaque état (affichée, jamais portée par la couleur seule). */
export const EXPLICATION_ETAT = Object.freeze({
  nouveau: 'Jamais travaillé.',
  'en-cours': 'Déjà réussi, la mémorisation se poursuit.',
  maitrise: 'Retenu sur plusieurs jours (état M3 ou plus du moteur de consolidation).',
  'a-revoir': 'Une réponse récente était fausse, ou la révision prévue est arrivée à échéance.',
});

/**
 * Index des facettes par élément : `kf:vocab:l1-0#V-SEN` -> élément `vocab:l1-0`. @param {Record<string, any>} facets (consolidate(...).facets)
 * @returns {Map<string, any[]>}
 */
export function indexerFacettes(facets) {
  const idx = new Map();
  for (const [sujet, r] of Object.entries(facets ?? {})) {
    const p = parseFacet(sujet);
    if (!p) continue;
    const el = p.item.slice(3);
    if (!idx.has(el)) idx.set(el, []);
    idx.get(el).push(r);
  }
  return idx;
}
/**
 * État d'un élément d'après ses facettes. `jour` : jour civil local (core/revision.js, jourLocal).
 * nouveau : aucune réponse ; à revoir : dernière réponse fausse, facette fragile (MF) ou révision due ; maîtrisé : toutes les facettes
 * travaillées à M3 ou plus et rien à revoir ; sinon en cours.
 * @param {any[]|undefined} recs @param {number} jour
 */
export function etatDesFacettes(recs, jour) {
  const touchees = (recs ?? []).filter((r) => r.history?.length > 0);
  if (!touchees.length) return 'nouveau';
  const revoir = touchees.some((r) => r.state === 'MF' || r.remediate || ['echec', 'echec-avant', 'echec-diag'].includes(r.history.at(-1)?.ev) || (scheduled(r) && r.due != null && r.due <= jour));
  if (revoir) return 'a-revoir';
  return touchees.every((r) => ['M3', 'M4', 'M5'].includes(r.state)) ? 'maitrise' : 'en-cours';
}
export const etatMot = (idx, id, jour) => etatDesFacettes(idx.get(idJournal(id)), jour);
/** Décompte par état. @param {{id: string}[]} mots @param {Map<string, any[]>} idx */
export function bilanEtats(mots, idx, jour) {
  const b = { nouveau: 0, 'en-cours': 0, maitrise: 0, 'a-revoir': 0, total: mots.length };
  for (const m of mots) b[etatMot(idx, m.id, jour)]++;
  return b;
}

// ——— Séances ———
/**
 * Modes de séance (les sept de la V1). `type` : forme de la carte. Le sens de la carte (`sens`) s'applique aux modes qui le laissent libre.
 * Facette du moteur de consolidation : sens (V-SEN), forme/production (V-FOR), lecture (V-LEC), oral (V-ORA).
 */
export const MODES = Object.freeze({
  apprendre: { jeton: 'apprendre', code: 'a', titre: 'Apprendre', detail: 'Les mots nouveaux d’abord présentés (écriture, lecture, sens, voix), puis vérifiés.', type: 'apprendre', libre: false },
  reviser: { jeton: 'reviser', code: 'r', titre: 'Réviser', detail: 'Les mots à revoir en premier, en choix multiple.', type: 'choix', libre: true },
  flash: { jeton: 'flash', code: 'f', titre: 'Cartes à retourner', detail: 'Vous retournez la carte, puis dites si vous saviez.', type: 'carte', libre: true },
  qcm: { jeton: 'qcm', code: 'q', titre: 'Choix multiple', detail: 'Quatre propositions, une seule est juste.', type: 'choix', libre: true },
  ecoute: { jeton: 'ecoute', code: 'e', titre: 'Écouter', detail: 'Le mot est lu à voix haute : choisissez son sens.', type: 'choix', libre: false },
  prod: { jeton: 'prod', code: 'p', titre: 'Sens vers japonais', detail: 'Un sens s’affiche : choisissez le mot japonais.', type: 'choix', libre: false },
  saisie: { jeton: 'saisie', code: 's', titre: 'Écrire en kana', detail: 'Un sens s’affiche : écrivez le mot en kana (ou en rōmaji).', type: 'saisie', libre: false },
});
export const JETONS_MODES = Object.freeze(Object.keys(MODES));
/**
 * Sens de la carte. Les six sens de la V1 (français -> japonais, anglais -> japonais, japonais -> français, japonais -> anglais,
 * kanji -> lecture, mélangé) : la langue du sens suit le mot (français pour les leçons, anglais pour JMdict), donc quatre réglages.
 */
export const SENS = Object.freeze({
  'jp-sens': { jeton: 'jp-sens', titre: 'Japonais vers le sens', facette: 'V-SEN' },
  'sens-jp': { jeton: 'sens-jp', titre: 'Sens vers le japonais', facette: 'V-FOR' },
  lecture: { jeton: 'lecture', titre: 'Kanji vers la lecture', facette: 'V-LEC' },
  melange: { jeton: 'melange', titre: 'Mélangé', facette: null },
});
export const FACETTE_ECOUTE = 'V-ORA';
export const TAILLES_SERIE = Object.freeze([5, 10, 20, 30]);
export const NOUVEAUX_PAR_JOUR = Object.freeze([5, 10, 15, 20, 30, 50]);
export const REGLAGES_DEFAUT = Object.freeze({ nouveaux: 10, ordre: 'optimise', sens: 'jp-sens', taille: 10, ecrire: false, auto: false, romaji: true });

/** Le mot convient-il à la lecture « kanji vers lecture » ? */
export const aDesKanji = (m) => m.kanji && lectureComparable(m.lecture) !== m.mot;
/** Mots admis par un mode et un sens de carte (la lecture n'a de sens que pour un mot écrit avec des kanji). */
export function admisPourMode(mode, m, sens = 'jp-sens') {
  return !(MODES[mode]?.libre && sens === 'lecture') || aDesKanji(m);
}
const coupe = (t, n = 90) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

/** Sens effectif de la carte d'un mot (le mélange se résout mot par mot, déterministe). */
export function sensEffectif(mode, mot, sens, graine) {
  if (mode === 'ecoute') return 'ecoute';
  if (mode === 'prod') return 'sens-jp';
  if (mode === 'saisie') return 'saisie';
  if (mode === 'apprendre') return 'jp-sens';
  if (sens === 'melange') {
    const dispo = aDesKanji(mot) ? ['jp-sens', 'sens-jp', 'lecture'] : ['jp-sens', 'sens-jp'];
    return dispo[Math.floor(rng(`${graine}:${mot.id}:sens`)() * dispo.length)];
  }
  return sens === 'lecture' && !aDesKanji(mot) ? 'jp-sens' : sens;
}
const FACETTE_DE = { 'jp-sens': 'V-SEN', 'sens-jp': 'V-FOR', lecture: 'V-LEC', ecoute: FACETTE_ECOUTE, saisie: 'V-FOR' };
const reponseDe = (dir, m) => (dir === 'jp-sens' || dir === 'ecoute' ? coupe(m.sens) : dir === 'lecture' ? m.lecture : m.mot);

/**
 * Question d'un mot. `pool` : mots parmi lesquels tirer les leurres (texte différent). Déterministe pour une graine.
 * @param {keyof typeof MODES} mode @param {Mot} mot @param {Mot[]} pool @param {string} graine @param {keyof typeof SENS} [sens]
 */
export function creerQuestion(mode, mot, pool, graine, sens = 'jp-sens') {
  const def = MODES[mode], dir = sensEffectif(mode, mot, sens, graine);
  const q = { mode, motId: mot.id, dir, facette: FACETTE_DE[dir], type: def.type, langue: mot.langue, options: [], attendu: null };
  if (def.type === 'saisie') { q.attendu = { lecture: mot.lecture, ecriture: mot.mot }; return q; }
  if (def.type === 'carte' || def.type === 'apprendre') return q;
  const vrai = reponseDe(dir, mot), vus = new Set([vrai]);
  const r = rng(`${graine}:${mot.id}:${mode}:leurres`);
  const candidats = pool.filter((x) => x.id !== mot.id && (dir === 'lecture' ? aDesKanji(x) : dir === 'sens-jp' ? true : x.langue === mot.langue));
  // Leurres plausibles : longueur et catégorie voisines d'abord ; l'ordre final est permuté (la bonne réponse n'a pas de place fixe).
  const proches = (x) => Math.abs(reponseDe(dir, x).length - vrai.length) + (x.pos === mot.pos ? 0 : 2);
  const melanges = candidats.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const choisis = [];
  for (const x of melanges.slice(0, 40).sort((a, b) => proches(a) - proches(b)).concat(melanges.slice(40))) {
    const t = reponseDe(dir, x);
    if (vus.has(t)) continue;
    vus.add(t); choisis.push({ texte: t, correct: false, id: x.id });
    if (choisis.length === 3) break;
  }
  const options = [{ texte: vrai, correct: true, id: mot.id }, ...choisis];
  q.options = permutation(options.length, `${graine}:${mot.id}:${mode}`).map((i) => options[i]);
  return q;
}

/**
 * Une saisie est-elle la bonne ? Kana (hiragana ou katakana), rōmaji (si autorisé), ou l'écriture du mot elle-même.
 * @param {{lecture: string, ecriture: string}} attendu @param {string} saisie @param {{romaji?: boolean}} [o]
 */
export function evaluerSaisie(attendu, saisie, { romaji = true } = {}) {
  const brute = String(saisie ?? '').normalize('NFKC').trim();
  if (!brute) return { ok: false, vide: true, lu: '' };
  const kana = estJaponais(brute) ? brute : (romaji ? (romajiVersKana(brute) ?? brute) : brute);
  const lu = lectureComparable(kana);
  const ok = lu !== '' && (lu === lectureComparable(attendu.lecture) || brute.replace(/\s/g, '') === attendu.ecriture);
  return { ok, vide: false, lu: kana };
}

/** Rang d'un état dans une séance : ce qui est à revoir d'abord, puis les mots en cours, les nouveaux, les maîtrisés. */
const PRIORITE = { 'a-revoir': 0, 'en-cours': 1, nouveau: 2, maitrise: 3 };
/**
 * Nombre de mots dont le premier travail date d'aujourd'hui (nouveaux du jour). @param {Record<string, {first: number}>} learn @param {number} jour @param {(t: number) => number} jourDe
 */
export function nouveauxDuJour(learn, jour, jourDe) {
  const vus = new Map();
  for (const [s, v] of Object.entries(learn ?? {})) {
    const p = parseFacet(s);
    if (!p || !p.item.startsWith('kc:vocab:')) continue;
    const el = p.item.slice(3);
    vus.set(el, Math.min(vus.get(el) ?? Infinity, v.first));
  }
  let n = 0;
  for (const t of vus.values()) if (jourDe(t) === jour) n++;
  return n;
}
/**
 * Mots d'une séance. Ordre « optimisé » : à revoir, en cours, nouveaux, maîtrisés (stable et mélangé par la graine à priorité égale) ;
 * ordre « liste » : celui de la source. `nouveauxMax` : au plus ce nombre de mots nouveaux (source « auto »), sans limite si absent.
 * @param {Mot[]} candidats @param {Map<string, any[]>} idx @param {number} jour
 * @param {{mode: string, sens?: string, n?: number, graine: string, ordre?: 'liste'|'optimise', nouveauxMax?: number|null}} o
 */
export function choisirMotsSeance(candidats, idx, jour, { mode, sens = 'jp-sens', n = 10, graine, ordre = 'optimise', nouveauxMax = null }) {
  let adm = candidats.filter((m) => admisPourMode(mode, m, sens));
  if (mode === 'apprendre') adm = adm.filter((m) => etatMot(idx, m.id, jour) === 'nouveau');
  const etats = new Map(adm.map((m) => [m.id, etatMot(idx, m.id, jour)]));
  let ordonnes;
  if (ordre === 'liste') ordonnes = adm.filter((m) => etats.get(m.id) !== 'maitrise' || mode === 'flash');
  else {
    // À priorité égale, mélange par la graine ; les mots nouveaux, eux, arrivent dans l'ordre du parcours (N5 d'abord), sinon un
    // débutant recevrait des mots tirés au hasard dans tout le corpus N5-N1.
    const r = rng(`${graine}:${mode}:tri`), rang = (m) => (etats.get(m.id) === 'nouveau' ? m.rangParcours ?? Infinity : 0);
    ordonnes = adm.map((m) => [PRIORITE[etats.get(m.id)], rang(m), r(), m])
      .sort((a, b) => a[0] - b[0] || (a[1] === b[1] ? 0 : a[1] < b[1] ? -1 : 1) || a[2] - b[2]).map((x) => x[3]);
  }
  if (nouveauxMax == null) return ordonnes.slice(0, n);
  const out = []; let nv = 0;
  for (const m of ordonnes) {
    if (etats.get(m.id) === 'nouveau') { if (nv >= nouveauxMax) continue; nv++; }
    out.push(m);
    if (out.length >= n) break;
  }
  return out;
}

/** Jeton de source : `auto` (à revoir puis nouveaux), `nv`, `etudies`, `revoir`, `tout`, `jm-NN`, `lNN`. */
export const SOURCE_VALIDE = /^(auto|revoir|nv|etudies|tout|jm-\d{2}|l\d{1,3})$/;
export const SOURCES_GENERALES = Object.freeze(['auto', 'nv', 'etudies', 'revoir', 'tout']);
export const TITRE_SOURCE = Object.freeze({
  auto: 'À revoir, puis nouveaux mots', nv: 'Mots nouveaux', etudies: 'Mots déjà travaillés', revoir: 'Mots à revoir (difficiles)', tout: 'Tout le vocabulaire des leçons',
});
/**
 * Mots et titre d'une source de séance.
 * @param {ReturnType<typeof construireMots>} d @param {string} source @param {Map<string, any[]>} idx @param {number} jour
 * @returns {{titre: string, mots: Mot[], lecon?: number}|null}
 */
export function resoudreSource(d, source, idx, jour) {
  const lesMots = (ids) => ids.map((i) => d.parId.get(i)).filter(Boolean);
  const etat = (m) => etatMot(idx, m.id, jour);
  if (source === 'tout') return { titre: TITRE_SOURCE.tout, mots: d.mots.filter((m) => m.langue === 'fr') };
  if (source === 'revoir') return { titre: TITRE_SOURCE.revoir, mots: d.mots.filter((m) => etat(m) === 'a-revoir') };
  if (source === 'etudies') return { titre: TITRE_SOURCE.etudies, mots: d.mots.filter((m) => etat(m) !== 'nouveau') };
  if (source === 'nv') return { titre: TITRE_SOURCE.nv, mots: d.mots.filter((m) => m.langue === 'fr' && etat(m) === 'nouveau') };
  if (source === 'auto') return { titre: TITRE_SOURCE.auto, mots: d.mots.filter((m) => etat(m) === 'a-revoir' || (m.langue === 'fr' && etat(m) !== 'maitrise')) };
  const jm = /^jm-\d{2}$/.test(source) ? d.listes.find((l) => l.id === source) : null;
  if (jm) { const p = plageDeListe(jm.nom); return { titre: `Liste ${jm.id.slice(3).replace(/^0/, '')} · ${p ? `fréquence ${p.de} à ${p.a}` : jm.nom}`, mots: lesMots(jm.motIds) }; }
  const lc = /^l(\d{1,3})$/.exec(source);
  const lecon = lc ? d.parLecon.find((l) => l.numero === Number(lc[1])) : null;
  if (lecon) return { titre: `Vocabulaire de la leçon ${lecon.numero}`, mots: lesMots(lecon.motIds), lecon: lecon.numero };
  return null;
}

// ——— Séance interrompue : un jeton court (préférence du journal) suffit à la reprendre ———
/** `<code mode>.<source>.<graine 6 hex>.<minute de départ en base 36>.<position>` (32 caractères au plus, aucun texte libre). */
export function jetonReprise({ mode, source, graine, depart, pos }) {
  const code = MODES[mode]?.code;
  if (!code || !SOURCE_VALIDE.test(source)) return null;
  const t = `${code}.${source}.${String(graine).slice(0, 6)}.${Math.floor(depart / 60000).toString(36)}.${pos}`;
  return t.length <= 32 && /^[a-z0-9][a-z0-9._-]{0,31}$/.test(t) ? t : null;
}
/** @returns {{mode: string, source: string, graine: string, depart: number, pos: number}|null} */
export function lireJetonReprise(jeton) {
  const m = /^([a-z])\.([a-z0-9-]+)\.([0-9a-f]{6})\.([0-9a-z]{1,8})\.(\d{1,3})$/.exec(String(jeton ?? ''));
  if (!m) return null;
  const mode = JETONS_MODES.find((j) => MODES[j].code === m[1]);
  if (!mode || !SOURCE_VALIDE.test(m[2])) return null;
  return { mode, source: m[2], graine: m[3], depart: parseInt(m[4], 36) * 60000, pos: Number(m[5]) };
}
