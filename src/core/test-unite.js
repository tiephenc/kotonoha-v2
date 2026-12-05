// KOTONOHA 2 · test de fin d'unité (V1 `renderSection(n, 'test')` : 12 questions tirées de toute l'unité, seuil de 70 %).
// Domaine pur : compose le test à partir des items EXISTANTS de la leçon (quiz, phrases à ordonner, lecture et écoute, rappel du
// vocabulaire et des kanji), jamais de contenu nouveau. Composition de la V1 : 4 grammaire, 2 phrases à ordonner, 3 vocabulaire,
// 1 kanji, 2 compréhension. Une famille qui manque cède sa place aux autres : le test compte `n` questions tant que l'unité en a assez.

export const NB_QUESTIONS_TEST = 12;
export const SEUIL_TEST = 70;
/** Temps indicatif par question, en minutes (aucune coupure : le chrono est un repère, pas une limite). */
export const MINUTES_PAR_QUESTION = 1.25;
export const FAMILLES = Object.freeze({ grammaire: 'Grammaire', phrases: 'Phrases à reconstituer', vocabulaire: 'Vocabulaire', kanji: 'Kanji', comprehension: 'Lecture et écoute' });
const QUOTAS = Object.freeze([['grammaire', 4], ['phrases', 2], ['vocabulaire', 3], ['kanji', 1], ['comprehension', 2]]);

/** Famille d'un item (champ `source` des pools de core/exercices.js et core/lexique.js). Les unités de méthode n'ont pas de test d'unité. */
export function familleDe(it) {
  switch (it.source) {
    case 'quiz': return 'grammaire';
    case 'ordonner': return 'phrases';
    case 'vocabulaire': return 'vocabulaire';
    case 'kanji': return 'kanji';
    case 'lecture': case 'ecoute': return 'comprehension';
    default: return null;
  }
}

/** Générateur pseudo-aléatoire déterministe (mulberry32) amorcé par une graine quelconque. */
export function aleatoire(graine) {
  let h = 1779033703 ^ String(graine).length;
  for (const c of String(graine)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = (h ^ (h >>> 16)) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const brasser = (liste, rnd) => { const a = [...liste]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/**
 * @param {any[]} pool items de la leçon (quiz, ordonner, lecture, écoute, vocabulaire, kanji) @param {{n?: number, graine?: any}} o
 * @returns {{items: any[], parFamille: Record<string, number>}} items dans un ordre mêlé ; chaque item apparaît une fois
 */
export function composerTest(pool, { n = NB_QUESTIONS_TEST, graine = 0 } = {}) {
  const rnd = aleatoire(graine), vus = new Set();
  const parFam = new Map(QUOTAS.map(([f]) => [f, []]));
  for (const it of pool) { const f = familleDe(it); if (f && !vus.has(it.id)) { vus.add(it.id); parFam.get(f).push(it); } }
  for (const [f, l] of parFam) parFam.set(f, brasser(l, rnd));
  const choisis = [];
  for (const [f, quota] of QUOTAS) choisis.push(...parFam.get(f).splice(0, Math.min(quota, n - choisis.length)));
  // Une famille trop courte cède sa place : on complète tour à tour avec le reste des familles.
  while (choisis.length < n) {
    let ajoute = false;
    for (const [f] of QUOTAS) { const l = parFam.get(f); if (l.length && choisis.length < n) { choisis.push(l.shift()); ajoute = true; } }
    if (!ajoute) break;
  }
  const items = brasser(choisis, rnd);
  const parFamille = {}; for (const it of items) { const f = familleDe(it); parFamille[f] = (parFamille[f] ?? 0) + 1; }
  return { items, parFamille };
}

/** Temps indicatif, en minutes entières (au moins 1). */
export const minutesIndicatives = (nb) => Math.max(1, Math.round(nb * MINUTES_PAR_QUESTION));
/** Pourcentage entier de réussite. */
export const pourcentage = (justes, total) => (total > 0 ? Math.round((justes / total) * 100) : 0);

/**
 * Bilan d'une série : score et tableau par famille. `detail` : [{id, juste}] du résumé de session.
 * @returns {{justes: number, total: number, pct: number, atteint: boolean, parFamille: {famille: string, nom: string, justes: number, total: number}[]}}
 */
export function bilanTest(items, detail) {
  const famDe = new Map(items.map((q) => [q.id, familleDe(q)]));
  const acc = new Map();
  for (const d of detail) {
    const f = famDe.get(d.id); if (!f) continue;
    const e = acc.get(f) ?? { famille: f, nom: FAMILLES[f], justes: 0, total: 0 };
    e.total++; if (d.juste) e.justes++; acc.set(f, e);
  }
  const justes = detail.filter((d) => d.juste).length, total = detail.length, pct = pourcentage(justes, total);
  const ordre = QUOTAS.map(([f]) => f);
  return { justes, total, pct, atteint: total > 0 && pct >= SEUIL_TEST, parFamille: [...acc.values()].sort((a, b) => ordre.indexOf(a.famille) - ordre.indexOf(b.famille)) };
}

/** Test « noté » seulement si chaque question a un niveau vérifié par deux repères ; sinon entraînement non noté (règle V2). */
export const estNote = (items) => items.length > 0 && items.every((q) => q.statut === 'verifie');
