// KOTONOHA 2 · six grands espaces et leurs rubriques (reprise de la navigation de la V1 : Aujourd'hui, Apprendre, Pratiquer,
// Voyager, Détente, Profil). Domaine pur : aucune lecture du DOM. Chaque vue du routeur appartient à un seul onglet et, le plus
// souvent, à une rubrique ; la coquille allume l'onglet et la rubrique courants.

/** @typedef {{vue: string, titre: string, hash: string}} Rubrique */
/** @type {ReadonlyArray<{id: string, k: string, titre: string, hash: string, rubriques: ReadonlyArray<Rubrique>}>} */
export const ONGLETS = Object.freeze([
  { id: 'aujourdhui', k: '今', titre: 'Aujourd’hui', hash: '#/', rubriques: [
    { vue: 'accueil', titre: 'Séance du jour', hash: '#/' },
    { vue: 'defi', titre: 'Défi du jour', hash: '#/defi' },
    { vue: 'focus', titre: 'Focus', hash: '#/focus' },
  ] },
  { id: 'apprendre', k: '学', titre: 'Apprendre', hash: '#/parcours', rubriques: [
    { vue: 'parcours', titre: 'Parcours', hash: '#/parcours' },
    // Les fiches de révision sont au cœur de l'apprentissage : à côté du parcours de grammaire, pas parmi les exercices.
    { vue: 'fiches', titre: 'Fiches', hash: '#/fiches' },
    { vue: 'kana', titre: 'Kana', hash: '#/kana' },
    { vue: 'vocab', titre: 'Vocabulaire', hash: '#/vocab' },
    { vue: 'kanji', titre: 'Kanji', hash: '#/kanji' },
    { vue: 'lire', titre: 'Lire', hash: '#/lire' },
    { vue: 'foret', titre: 'La forêt', hash: '#/foret' },
  ] },
  { id: 'pratiquer', k: '練', titre: 'Pratiquer', hash: '#/revision', rubriques: [
    { vue: 'revision', titre: 'Révisions', hash: '#/revision' },
    { vue: 'ecoute', titre: 'Écoute', hash: '#/ecoute' },
    { vue: 'atelier', titre: 'Atelier', hash: '#/atelier' },
    { vue: 'examens', titre: 'Examens', hash: '#/examens' },
    { vue: 'erreurs', titre: 'Carnet d’erreurs', hash: '#/erreurs' },
  ] },
  { id: 'voyager', k: '旅', titre: 'Voyager', hash: '#/voyage', rubriques: [
    { vue: 'voyage', titre: 'Voyage', hash: '#/voyage' },
    { vue: 'kamon', titre: 'Kamon', hash: '#/kamon' },
    { vue: 'culture', titre: 'Culture', hash: '#/culture' },
    { vue: 'histoire', titre: 'Histoire', hash: '#/histoire' },
  ] },
  { id: 'detente', k: '憩', titre: 'Détente', hash: '#/maison', rubriques: [
    { vue: 'maison', titre: 'La maison', hash: '#/maison' },
    { vue: 'jeux', titre: 'Jeux', hash: '#/maison/salon/jouer' },
    { vue: 'pause', titre: 'Pause', hash: '#/pause' },
  ] },
  { id: 'profil', k: '私', titre: 'Profil', hash: '#/profil', rubriques: [
    { vue: 'profil', titre: 'Profil', hash: '#/profil' },
    { vue: 'progres', titre: 'Progrès', hash: '#/progres' },
    { vue: 'maitrise', titre: 'Maîtrise', hash: '#/maitrise' },
    { vue: 'calendrier', titre: 'Calendrier', hash: '#/calendrier' },
    { vue: 'carnet', titre: 'Carnet', hash: '#/carnet' },
    { vue: 'reglages', titre: 'Réglages', hash: '#/reglages' },
    { vue: 'apropos', titre: 'À propos', hash: '#/apropos' },
  ] },
].map((o) => Object.freeze({ ...o, rubriques: Object.freeze(o.rubriques.map((r) => Object.freeze(r))) })));

/** Vues rattachées à une rubrique voisine (elles n'ont pas d'entrée propre). */
const PARENT = Object.freeze({ lecon: 'parcours', carte: 'parcours', examen: 'examens', positionnement: 'accueil', compte: 'profil', effacement: 'reglages', anki: 'fiches' });

/** Rubrique (vue) à marquer comme courante, ou null. @param {{vue: string}} r */
export function rubriqueDe(r) {
  if (!r || r.vue === 'introuvable') return null;
  return PARENT[r.vue] ?? r.vue;
}

/** Onglet courant, ou null. @param {{vue: string}} r */
export function ongletDe(r) {
  const v = rubriqueDe(r);
  if (!v) return null;
  return ONGLETS.find((o) => o.rubriques.some((x) => x.vue === v))?.id ?? null;
}

/** Onglet par identifiant. @param {string} id */
export const onglet = (id) => ONGLETS.find((o) => o.id === id) ?? null;
