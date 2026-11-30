// KOTONOHA 2.0 · core/planif/fsrs — FSRS paramétrable : FSRS-4.5 (17 paramètres), FSRS-5 (19), FSRS-6 (21). Domaine pur.
//
// Deux jeux de formules, au choix de l'appelant (`formules`) :
//  - 'anki' (défaut) : exactement ce que fait Anki, c'est-à-dire la crate fsrs-rs 6.6.2 (version verrouillée dans le
//    Cargo.lock d'Anki, branche main lue le 30/11/2026), calcul en f32 :
//      · 17 paramètres → convertis vers la forme FSRS-6 (`check_and_fill_parameters` : w4 += 2·w5, w5 = ln(3·w5+1)/3,
//        w6 += 0,5, puis w17 = w18 = w19 = 0 et décroissance 0,5) ;
//      · 19 paramètres → complétés par w19 = 0 et décroissance 0,5 ;
//      · 21 paramètres → tels quels (FSRS-6, décroissance w20 réglable) ;
//      · paramètres bornés (`clip_parameters`, une étape de réapprentissage, sans plancher de court terme) ;
//      · aucun paramètre → valeurs par défaut de FSRS-6 (DEFAULT_PARAMETERS de fsrs-rs 6.6.2).
//  - 'version' : les formules d'origine de chaque version, sans conversion :
//      · FSRS-4.5 : celles de `src/core/fsrs.js` (V1), sans l'arrondi au millième ;
//      · FSRS-5   : ts-fsrs 4.7.1 (`src/fsrs/algorithm.ts`), sans l'arrondi `toFixed(8)` ;
//      · FSRS-6   : fsrs-rs 6.6.2 (formules d'origine de FSRS-6), calcul en double précision.
//
// Courbe d'oubli : R(t, S) = (1 + facteur·t/S)^(−déclin), facteur = 0,9^(−1/déclin) − 1 (19/81 pour un déclin de 0,5).
// Aucune horloge : `delta` est un nombre de jours entier fourni par l'appelant (0 = même jour : stabilité à court terme).

const F32 = Math.fround, F64 = (x) => x;

/** DEFAULT_PARAMETERS de fsrs-rs 6.6.2 (FSRS-6). */
export const PARAMETRES_FSRS6 = Object.freeze([0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542]);
/** default_w de ts-fsrs 4.7.1 (FSRS-5). */
export const PARAMETRES_FSRS5 = Object.freeze([0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621]);
/** Paramètres publiés de FSRS-4.5 (ceux de `src/core/fsrs.js`). */
export const PARAMETRES_FSRS45 = Object.freeze([0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755]);

const S_MIN = 0.001, S_MAX = 36500, D_MIN = 1, D_MAX = 10, INIT_S_MAX = 100;

/** `check_and_fill_parameters` puis `clip_parameters` (fsrs-rs 6.6.2), en f32. @param {number[]} p */
export function parametresAnki(p) {
  const w = Array.from(p ?? [], (x) => F32(x));
  let r;
  if (w.length === 0) r = PARAMETRES_FSRS6.map(F32);
  else if (w.length === 17) {
    r = w.slice();
    r[4] = F32(r[5] * 2 + r[4]);
    r[5] = F32(F32(Math.log(F32(r[5] * 3 + 1))) / 3);
    r[6] = F32(r[6] + 0.5);
    r.push(0, 0, 0, 0.5);
  } else if (w.length === 19) r = [...w, 0, 0.5];
  else if (w.length === 21) r = w.slice();
  else throw new Error(`paramètres FSRS invalides : ${w.length} valeurs (17, 19 ou 21 attendues)`);
  if (r.some((x) => !Number.isFinite(x))) throw new Error('paramètres FSRS invalides : valeur non finie');
  const bornes = [[S_MIN, INIT_S_MAX], [S_MIN, INIT_S_MAX], [S_MIN, INIT_S_MAX], [S_MIN, INIT_S_MAX], [D_MIN, D_MAX], [0.001, 4], [0.001, 4], [0.001, 0.75], [0, 4.5], [0, 0.8], [0.001, 3.5], [0.001, 5], [0.001, 0.25], [0.001, 0.9], [0, 4], [0, 1], [1, 6], [0, 2], [0, 2], [0, 0.8], [0.1, 0.8]];
  return r.map((x, i) => Math.min(Math.max(x, F32(bornes[i][0])), F32(bornes[i][1])));
}

const verifNote = (g) => { if (![1, 2, 3, 4].includes(g)) throw new Error(`note FSRS invalide : ${g}`); return g; };

/** Formules FSRS-6 de fsrs-rs 6.6.2 (`model.rs`), arithmétique `r` (f32 pour Anki). */
function moteurFsrs6(w, r) {
  const decay = r(-w[20]);
  const facteur = r(r(Math.exp(r(r(Math.log(r(0.9))) / decay))) - 1);
  const retr = (t, s) => r(Math.pow(r(r(r(t / s) * facteur) + 1), decay));
  const intervalle = (s, dr) => r(r(s / facteur) * r(r(Math.pow(r(dr), r(1 / decay))) - 1));
  const s0 = (g) => w[Math.min(Math.max(g - 1, 0), 3)];
  const d0 = (g) => r(r(w[4] - r(Math.exp(r(w[5] * Math.max(g - 1, 0))))) + 1);
  const clampD = (d) => Math.min(Math.max(d, D_MIN), D_MAX), clampS = (s) => Math.min(Math.max(s, F32(S_MIN)), S_MAX);
  const succes = (s, d, R, g) => {
    const dur = g === 2 ? w[15] : 1, facile = g === 4 ? w[16] : 1;
    return r(s * r(r(r(r(r(r(r(Math.exp(w[8])) * r(11 - d)) * r(Math.pow(s, -w[9]))) * r(r(Math.exp(r(r(1 - R) * w[10]))) - 1)) * dur) * facile) + 1));
  };
  const echec = (s, d, R) => {
    const n = r(r(r(w[11] * r(Math.pow(d, -w[12]))) * r(r(Math.pow(r(s + 1), w[13])) - 1)) * r(Math.exp(r(r(1 - R) * w[14]))));
    return Math.min(n, r(s / r(Math.exp(r(w[17] * w[18])))));
  };
  const courtTerme = (s, g) => {
    const sinc = r(r(Math.exp(r(w[17] * r(r(g - 3) + w[18])))) * r(Math.pow(s, -w[19])));
    return r(s * (g >= 2 ? Math.max(sinc, 1) : sinc));
  };
  const etape = (m, delta, g) => {
    verifNote(g);
    if (!m) return { stabilite: clampS(s0(g)), difficulte: clampD(d0(g)) };
    const s = clampS(m.stabilite), d = clampD(m.difficulte);
    const R = retr(delta, s);
    let ns = g === 1 ? echec(s, d, R) : succes(s, d, R, g);
    if (delta === 0) ns = courtTerme(s, g);
    const amorti = r(d + r(r(r(10 - d) * r(-w[6] * (g - 3))) / 9));
    const nd = clampD(r(r(w[7] * r(d0(4) - amorti)) + amorti));
    return { stabilite: clampS(ns), difficulte: nd };
  };
  return { decay: -decay, facteur, retrievabilite: retr, intervalle, etape };
}

/** FSRS-4.5 d'origine (formules de `src/core/fsrs.js`, sans arrondi). */
function moteurFsrs45(w) {
  const decay = -0.5, facteur = 19 / 81;
  const retr = (t, s) => Math.pow(1 + facteur * Math.max(0, t) / s, decay);
  const clampD = (d) => Math.min(10, Math.max(1, d));
  const d0 = (g) => clampD(w[4] - (g - 3) * w[5]);
  const etape = (m, delta, g) => {
    verifNote(g);
    if (!m) return { stabilite: w[g - 1], difficulte: d0(g) };
    const R = retr(delta, m.stabilite);
    const d = clampD(w[7] * d0(4) + (1 - w[7]) * (m.difficulte - w[6] * (g - 3)));
    const s = g === 1
      ? Math.min(m.stabilite, w[11] * Math.pow(d, -w[12]) * (Math.pow(m.stabilite + 1, w[13]) - 1) * Math.exp((1 - R) * w[14]))
      : m.stabilite * (1 + Math.exp(w[8]) * (11 - d) * Math.pow(m.stabilite, -w[9]) * (Math.exp((1 - R) * w[10]) - 1) * (g === 2 ? w[15] : 1) * (g === 4 ? w[16] : 1));
    return { stabilite: s, difficulte: d };
  };
  return { decay: 0.5, facteur, retrievabilite: retr, intervalle: (s, dr) => s / facteur * (Math.pow(dr, 1 / decay) - 1), etape };
}

/** FSRS-5 d'origine (ts-fsrs 4.7.1, court terme activé, sans arrondi `toFixed(8)`). */
function moteurFsrs5(w) {
  const decay = -0.5, facteur = 19 / 81, SMIN = 0.01;
  const clamp = (x, a, b) => Math.min(Math.max(x, a), b);
  const retr = (t, s) => Math.pow(1 + (facteur * t) / s, decay);
  const d0 = (g) => clamp(w[4] - Math.exp((g - 1) * w[5]) + 1, 1, 10);
  const etape = (m, delta, g) => {
    verifNote(g);
    if (!m) return { stabilite: Math.max(w[g - 1], 0.1), difficulte: d0(g) };
    const { stabilite: s, difficulte: d } = m;
    const R = retr(delta, s);
    let ns;
    if (g === 1) {
      const f = clamp(w[11] * Math.pow(d, -w[12]) * (Math.pow(s + 1, w[13]) - 1) * Math.exp((1 - R) * w[14]), SMIN, 36500);
      ns = clamp(s / Math.exp(w[17] * w[18]), SMIN, f);
    } else {
      ns = clamp(s * (1 + Math.exp(w[8]) * (11 - d) * Math.pow(s, -w[9]) * (Math.exp((1 - R) * w[10]) - 1) * (g === 2 ? w[15] : 1) * (g === 4 ? w[16] : 1)), SMIN, 36500);
    }
    if (delta === 0) ns = clamp(s * Math.exp(w[17] * (g - 3 + w[18])), SMIN, 36500);
    const suiv = d + (-w[6] * (g - 3) * (10 - d)) / 9;
    const nd = clamp(w[7] * d0(4) + (1 - w[7]) * suiv, 1, 10);
    return { stabilite: ns, difficulte: nd };
  };
  return { decay: 0.5, facteur, retrievabilite: retr, intervalle: (s, dr) => s / facteur * (Math.pow(dr, 1 / decay) - 1), etape };
}

/**
 * Crée un moteur FSRS.
 * @param {number[]} [parametres] 0, 17, 19 ou 21 valeurs
 * @param {{formules?: 'anki'|'version'}} [o]
 * @returns {{version: '4.5'|'5'|'6', formules: string, w: number[], decay: number, facteur: number,
 *   retrievabilite: (t: number, s: number) => number, intervalle: (s: number, retention: number) => number,
 *   etape: (m: {stabilite: number, difficulte: number}|null, delta: number, note: number) => {stabilite: number, difficulte: number},
 *   etatsSuivants: (m: any, retention: number, delta: number) => Record<1|2|3|4, {memoire: any, intervalle: number}>,
 *   memoireDepuisSm2: (facilite: number, intervalle: number, retentionSm2: number) => {stabilite: number, difficulte: number}}}
 */
export function creerFsrs(parametres = [], { formules = 'anki' } = {}) {
  const n = (parametres ?? []).length;
  const version = n === 17 ? '4.5' : n === 19 ? '5' : '6';
  let w, m;
  if (formules === 'anki') { w = parametresAnki(parametres); m = moteurFsrs6(w, F32); }
  else if (formules === 'version') {
    if (![0, 17, 19, 21].includes(n)) throw new Error(`paramètres FSRS invalides : ${n} valeurs (17, 19 ou 21 attendues)`);
    w = n === 0 ? [...PARAMETRES_FSRS6] : Array.from(parametres);
    if (w.some((x) => !Number.isFinite(x))) throw new Error('paramètres FSRS invalides : valeur non finie');
    m = n === 17 ? moteurFsrs45(w) : n === 19 ? moteurFsrs5(w) : moteurFsrs6(w, F64);
  } else throw new Error(`formules FSRS inconnues : ${formules}`);
  const etatsSuivants = (mem, retention, delta) => {
    const out = {};
    for (const g of [1, 2, 3, 4]) {
      const memoire = m.etape(mem, delta, g);
      if (!Number.isFinite(memoire.stabilite) || !Number.isFinite(memoire.difficulte)) throw new Error('état FSRS non fini');
      out[g] = { memoire, intervalle: m.intervalle(memoire.stabilite, retention) };
    }
    return out;
  };
  /** `memory_state_from_sm2` (fsrs-rs 6.6.2) : état mémoire déduit d'un état SM-2 sans historique exploitable. */
  const memoireDepuisSm2 = (facilite, intervalle, retentionSm2) => {
    const r = formules === 'anki' ? F32 : F64;
    const decay = r(-(w[20] ?? 0.5)), facteur = r(r(Math.pow(r(0.9), r(1 / decay))) - 1);
    const s = r(r(r(Math.max(intervalle, S_MIN)) * facteur) / r(r(Math.pow(r(retentionSm2), r(1 / decay))) - 1));
    const d = r(11 - r(r(facilite - 1) / r(r(r(Math.exp(w[8])) * r(Math.pow(s, -w[9]))) * r(Math.expm1(r(r(1 - retentionSm2) * w[10]))))));
    if (!Number.isFinite(s) || !Number.isFinite(d)) throw new Error('état SM-2 inexploitable pour FSRS');
    return { stabilite: s, difficulte: Math.min(Math.max(d, D_MIN), D_MAX) };
  };
  return Object.freeze({ version, formules, w: Object.freeze([...w]), decay: m.decay, facteur: m.facteur, retrievabilite: m.retrievabilite, intervalle: m.intervalle, etape: m.etape, etatsSuivants, memoireDepuisSm2 });
}
