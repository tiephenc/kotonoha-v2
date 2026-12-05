// KOTONOHA 2 · ludification « visible, sans punition » (demande de l'utilisateur, décembre 2026) : points d'effort (XP) et
// niveaux, trois quêtes du jour, série de jours d'étude, trophées de maîtrise. Domaine pur : tout est recalculé depuis les mesures
// du journal (réponses et sections étudiées sur KOTONOHA 2) ; rien n'est enregistré, sauf les trophées obtenus (préférences).
//
// Principes :
// - l'XP et les niveaux ne font que monter. Ils mesurent l'effort, jamais la maîtrise (règle 00 §8.1 : le nombre de réponses ou une
//   série ne sont pas des indicateurs de progression) ; une réponse fausse rapporte autant qu'une juste ;
// - la série ne punit pas : les jours de repos ne comptent pas, un jour manqué isolé est pardonné, le record et le total de
//   jours d'étude ne baissent jamais ;
// - les trophées récompensent une maîtrise réelle (leçons terminées et vérifiées, mots et kanji consolidés, fiches mûres) et, une
//   fois obtenus, restent acquis même si une carte est oubliée ensuite.

const NB = ' ';

/** Points d'effort. */
export const XP = Object.freeze({ reponse: 10, section: 20, quete: 30, journee: 50 });

/** Les trois quêtes d'un jour : deux fixes, une troisième qui tourne selon le jour. Objectifs fixes : l'XP passée ne change jamais. */
const QUETES_FIXES = Object.freeze([
  Object.freeze({ cle: 'reponses', titre: 'Répondre à 20 questions', but: 20, de: (a) => a.reponses }),
  Object.freeze({ cle: 'minutes', titre: 'Étudier 15 minutes', but: 15, de: (a) => a.minutes }),
]);
const QUETES_TOURNANTES = Object.freeze([
  Object.freeze({ cle: 'section', titre: 'Étudier une section de leçon', but: 1, de: (a) => a.sections }),
  Object.freeze({ cle: 'justes', titre: 'Réussir 15 réponses', but: 15, de: (a) => a.justes }),
  Object.freeze({ cle: 'revisions', titre: 'Revoir 10 questions déjà vues', but: 10, de: (a) => a.revisions }),
]);
const mod = (a, n) => ((a % n) + n) % n;
/** Quêtes d'un jour civil, avec leur avancement. @param {number} jour @param {{reponses: number, minutes: number, sections: number, justes: number, revisions: number}} a */
export function quetesDuJour(jour, a) {
  return [...QUETES_FIXES, QUETES_TOURNANTES[mod(jour, QUETES_TOURNANTES.length)]].map((q) => {
    const fait = Math.min(q.but, Math.max(0, q.de(a) || 0));
    return { cle: q.cle, titre: q.titre, but: q.but, fait, finie: fait >= q.but };
  });
}

/**
 * Activité par jour civil, en un passage sur les mesures du journal.
 * @param {{sessions: {jour: number, active: number}[], reponses: {jour: number, ok: boolean, revision: boolean}[]}} m mesures (profil/calculs)
 * @param {Map<number, number>} sections sections étudiées par jour (cadre-logique sectionsParJour)
 * @returns {Map<number, {reponses: number, justes: number, revisions: number, minutes: number, sections: number}>}
 */
export function activiteParJour(m, sections = new Map()) {
  const parJour = new Map();
  const de = (j) => { let x = parJour.get(j); if (!x) { x = { reponses: 0, justes: 0, revisions: 0, ms: 0, minutes: 0, sections: 0 }; parJour.set(j, x); } return x; };
  for (const r of m.reponses) { const x = de(r.jour); x.reponses++; if (r.ok) x.justes++; if (r.revision) x.revisions++; }
  for (const s of m.sessions) de(s.jour).ms += s.active;
  for (const [j, n] of sections) de(j).sections += n;
  for (const x of parJour.values()) { x.minutes = Math.round(x.ms / 60000); delete x.ms; }
  return parJour;
}

/** XP gagnée un jour : réponses, sections, quêtes finies, et un bonus quand les trois quêtes sont finies. */
export function xpDuJour(jour, a) {
  const q = quetesDuJour(jour, a), finies = q.filter((x) => x.finie).length;
  return a.reponses * XP.reponse + a.sections * XP.section + finies * XP.quete + (finies === q.length ? XP.journee : 0);
}

/** Seuil pour passer du niveau n au niveau n + 1 : 100, 150, 200… (un niveau de plus demande un peu plus d'effort). */
export const seuilNiveau = (n) => 100 + 50 * (n - 1);
/** Titres des paliers (kanji décoratif, nom). */
export const PALIERS = Object.freeze([
  Object.freeze({ des: 1, k: '若葉', titre: 'Jeune pousse' }),
  Object.freeze({ des: 5, k: '見習', titre: 'Apprenti' }),
  Object.freeze({ des: 10, k: '学徒', titre: 'Étudiant' }),
  Object.freeze({ des: 20, k: '書生', titre: 'Lettré' }),
  Object.freeze({ des: 35, k: '師範', titre: 'Maître d’étude' }),
  Object.freeze({ des: 50, k: '達人', titre: 'Virtuose' }),
]);
/** Niveau atteint pour une XP totale. */
export function niveauDe(xp) {
  let n = 1, reste = Math.max(0, Math.floor(xp));
  while (reste >= seuilNiveau(n)) { reste -= seuilNiveau(n); n++; }
  const palier = PALIERS.filter((p) => p.des <= n).at(-1);
  return { niveau: n, xp: Math.max(0, Math.floor(xp)), dans: reste, pour: seuilNiveau(n), k: palier.k, titre: palier.titre };
}

/**
 * Série de jours d'étude, sans punition. On remonte depuis aujourd'hui : les jours de repos sont sautés (ni comptés, ni
 * cassants), un jour manqué isolé est pardonné ; deux jours manqués de suite terminent la série. Aujourd'hui sans étude ne casse
 * rien : la série d'hier continue tant que la journée est ouverte.
 * @param {Set<number>} actifs jours d'étude @param {number} aujourdhui @param {(j: number) => boolean} [repos]
 * @returns {{actuelle: number, record: number, total: number, aujourdhui: boolean, pardonne: boolean}}
 */
export function serieDe(actifs, aujourdhui, repos = () => false) {
  const total = [...actifs].filter((j) => j <= aujourdhui).length;
  // Séries successives, de la plus ancienne à aujourd'hui.
  const jours = [...actifs].filter((j) => j <= aujourdhui).sort((a, b) => a - b);
  let record = 0, courante = 0, precedent = null;
  const manques = (a, b) => { let n = 0; for (let j = a + 1; j < b; j++) if (!repos(j)) n++; return n; };
  for (const j of jours) {
    courante = precedent !== null && manques(precedent, j) <= 1 ? courante + 1 : 1;
    record = Math.max(record, courante); precedent = j;
  }
  // La série est-elle encore ouverte aujourd'hui ? (depuis le dernier jour d'étude, au plus un jour manqué, aujourd'hui exclu)
  const ouverte = precedent !== null && (precedent === aujourdhui || manques(precedent, aujourdhui) <= 1);
  const pardonne = ouverte && precedent !== null && precedent < aujourdhui && manques(precedent, aujourdhui) === 1;
  return { actuelle: ouverte ? courante : 0, record, total, aujourdhui: actifs.has(aujourdhui), pardonne };
}

/**
 * Bilan de jeu complet.
 * @param {ReturnType<typeof activiteParJour>} parJour @param {number} aujourdhui @param {(j: number) => boolean} [repos]
 */
export function bilanJeu(parJour, aujourdhui, repos) {
  let xp = 0;
  for (const [j, a] of parJour) if (j <= aujourdhui) xp += xpDuJour(j, a);
  const vide = { reponses: 0, justes: 0, revisions: 0, minutes: 0, sections: 0 };
  const auj = parJour.get(aujourdhui) ?? vide;
  const actifs = new Set([...parJour].filter(([, a]) => a.reponses > 0 || a.minutes > 0 || a.sections > 0).map(([j]) => j));
  return { niveau: niveauDe(xp), xpAujourdhui: xpDuJour(aujourdhui, auj), activite: auj, quetes: quetesDuJour(aujourdhui, auj), serie: serieDe(actifs, aujourdhui, repos) };
}

// ——— Trophées de maîtrise ———
/**
 * Mesures de maîtrise attendues : { lecons, leconsVerifiees, niveaux (niveaux entièrement terminés), mots, kanji, fichesMures }.
 * `null` pour une mesure non encore calculée : le trophée correspondant n'est ni obtenu ni affiché « verrouillé » à tort.
 */
export const TROPHEES = Object.freeze([
  ['lecon-1', '一', 'Première leçon', 'Terminer une leçon du parcours.', 'lecons', 1],
  ['lecon-10', '十', 'Dix leçons', 'Terminer dix leçons.', 'lecons', 10],
  ['lecon-50', '五十', 'Cinquante leçons', 'Terminer cinquante leçons.', 'lecons', 50],
  ['verif-1', '証', 'Leçon acquise', 'Réussir au moins 80 % des exercices d’une leçon (cinq questions au moins).', 'leconsVerifiees', 1],
  ['verif-10', '証', 'Dix leçons acquises', 'Dix leçons vérifiées par leurs exercices.', 'leconsVerifiees', 10],
  ['niveau-1', '級', 'Un niveau entier', 'Terminer toutes les leçons d’un niveau.', 'niveaux', 1],
  ['mots-50', '語', 'Cinquante mots', 'Consolider cinquante mots du vocabulaire.', 'mots', 50],
  ['mots-250', '語', 'Deux cent cinquante mots', 'Consolider 250 mots.', 'mots', 250],
  ['mots-1000', '辞', 'Mille mots', 'Consolider mille mots.', 'mots', 1000],
  ['kanji-25', '字', 'Vingt-cinq kanji', 'Consolider vingt-cinq kanji.', 'kanji', 25],
  ['kanji-100', '字', 'Cent kanji', 'Consolider cent kanji.', 'kanji', 100],
  ['fiches-100', '札', 'Cent fiches mûres', 'Cent fiches revues à plus de 21 jours d’intervalle.', 'fichesMures', 100],
  ['fiches-500', '札', 'Cinq cents fiches mûres', 'Cinq cents fiches mûres.', 'fichesMures', 500],
].map(([id, k, titre, desc, mesure, but]) => Object.freeze({ id, k, titre, desc, mesure, but })));

/**
 * État des trophées. Un trophée déjà obtenu (préférence `jeu.trophee.<id>`) le reste.
 * @param {Record<string, number|null>} M mesures de maîtrise @param {Set<string>} obtenus
 * @returns {{id: string, k: string, titre: string, desc: string, but: number, valeur: number|null, obtenu: boolean, nouveau: boolean}[]}
 */
export function etatTrophees(M, obtenus) {
  return TROPHEES.map((t) => {
    const v = M[t.mesure] ?? null, atteint = v !== null && v >= t.but, deja = obtenus.has(t.id);
    return { ...t, valeur: v, obtenu: deja || atteint, nouveau: atteint && !deja };
  });
}
export const CLE_TROPHEE = (id) => `jeu.trophee.${id}`;

/** « 12 XP », « 1 250 XP ». */
export const texteXp = (n) => `${new Intl.NumberFormat('fr-FR').format(n)}${NB}XP`;
