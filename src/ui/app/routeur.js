// KOTONOHA 2.0 · routage par `location.hash` (PH-4, PREM-1). Domaine pur : aucune lecture du DOM.
// Vues : accueil, parcours (N5 à N1), leçon (unités 1 à 210 du corpus V1 ; 211 à 222 du parcours N5, 223 à 234 du N1 ; bilans de module N5 235 à 237, N1 238 à 240), examen d’entraînement par niveau (#/examen/<niveau>), révisions, fiches Anki, positionnement, compte, réglages, focus. Tout le reste est « introuvable » : pas de lien mort.

export const NIVEAU_PREM1 = 'N4';
export const NB_LECONS_PREM1 = 55;
/** Niveaux ouverts dans le parcours, dans l'ordre d'étude (corpus V1 : N4 unités 1-55, N3 56-129, N2 130-210 ; produits pour la V2 : N5 211-222, N1 223-234). */
export const NIVEAUX_OUVERTS = Object.freeze(['N5', 'N4', 'N3', 'N2', 'N1']);
export const NB_UNITES = 210;
/** Parcours rédigés pour KOTONOHA 2.0 : numéros internes, affichés « N5-1 » à « N5-12 » et « N1-1 » à « N1-12 ». */
export const UNITES_SUPPLEMENTS = Object.freeze([Object.freeze(['N5', 211, 222]), Object.freeze(['N1', 223, 234])]);
/** Bilans de module de ces parcours, numérotés après toutes leurs leçons (aucune leçon renumérotée) : affichés « N5-B1 » à « N5-B3 », « N1-B1 » à « N1-B3 ». */
export const BILANS_SUPPLEMENTS = Object.freeze([Object.freeze(['N5', 235, 237]), Object.freeze(['N1', 238, 240])]);
export const DERNIERE_UNITE = 240;
/** Numéro de leçon tel qu'il s'affiche. @param {number} n */
export function etiquetteLecon(n) {
  const s = UNITES_SUPPLEMENTS.find(([, de, a]) => n >= de && n <= a);
  if (s) return `${s[0]}-${n - s[1] + 1}`;
  const b = BILANS_SUPPLEMENTS.find(([, de, a]) => n >= de && n <= a);
  return b ? `${b[0]}-B${n - b[1] + 1}` : String(n);
}
/** Numéro de module tel qu'il s'affiche : global pour la V1 (comme dans la V1), propre au niveau pour N5 et N1. @param {number} m @param {any[][]} modules */
export function etiquetteModule(m, modules) {
  const niv = modules?.[m]?.[3];
  if (!UNITES_SUPPLEMENTS.some(([n]) => n === niv)) return String(m + 1);
  return `${niv}-${m - modules.findIndex((x) => x[3] === niv) + 1}`;
}

/** Espaces chargés à la demande (src/ui/app/espaces/registre.js) ; adresse `#/<espace>[/<segment>…]`. */
export const ESPACES = Object.freeze(['carte', 'foret', 'defi', 'fiches', 'vocab', 'kanji', 'lire', 'ecoute', 'atelier', 'progres', 'maitrise', 'calendrier', 'carnet', 'voyage', 'kamon', 'culture', 'histoire', 'maison', 'jeux', 'profil', 'apropos', 'quetes']);
/** Adresses de la V1 sans équivalent direct, ramenées à l'espace de la V2 qui les remplace. */
export const ADRESSES_V1 = Object.freeze({ aujourdhui: '#/', entrainer: '#/revision', labo: '#/ecoute', ecrire: '#/kanji', lecture: '#/lire', redaction: '#/atelier', conversation: '#/atelier',
  paquets: '#/anki', chemin: '#/parcours', 'detente-jeux': '#/jeux', detente: '#/maison', soutenir: '#/apropos/soutenir', mentions: '#/apropos/mentions', export: '#/reglages' });
/** Segment d'adresse d'un espace : jeton court, jamais de texte libre. */
export const SEGMENT = /^[a-z0-9][a-z0-9_-]{0,47}$/;

/** @param {string} hash @returns {{vue: 'accueil'|'parcours'|'lecon'|'revision'|'erreurs'|'anki'|'positionnement'|'compte'|'reglages'|'focus'|'pause'|'effacement'|'kana'|'examen'|'introuvable', numero?: number, niveau?: string, groupe?: string}} */
export function analyser(hash) {
  const h = String(hash ?? '').replace(/^#\/?/, '').replace(/\/+$/, '');
  if (h === '') return { vue: 'accueil' };
  // Anciennes adresses de la V1 (`#labo`, `#redaction`…) : l'espace équivalent de la V2, jamais une page introuvable.
  if (Object.hasOwn(ADRESSES_V1, h)) return analyser(ADRESSES_V1[h]);
  const p = h.split('/');
  if (p.length === 1 && p[0] === 'parcours') return { vue: 'parcours' };
  if (p.length === 2 && p[0] === 'parcours' && NIVEAUX_OUVERTS.includes(p[1])) return { vue: 'parcours', niveau: p[1] };
  if (p.length === 2 && p[0] === 'examen' && NIVEAUX_OUVERTS.includes(p[1])) return { vue: 'examen', niveau: p[1] };
  if (p.length === 1 && p[0] === 'reglages') return { vue: 'reglages' };
  if (p.length === 1 && p[0] === 'kana') return { vue: 'kana' };
  if (p.length === 2 && p[0] === 'kana' && /^(g\d{2}|longueurs)$/.test(p[1])) return { vue: 'kana', groupe: p[1] };
  // Écriture interactive des kana : `#/kana/ecrire` (liste) et `#/kana/ecrire/g01` (un groupe).
  if (p.length === 2 && p[0] === 'kana' && p[1] === 'ecrire') return { vue: 'kana', mode: 'ecrire' };
  if (p.length === 3 && p[0] === 'kana' && p[1] === 'ecrire' && /^g\d{2}$/.test(p[2])) return { vue: 'kana', mode: 'ecrire', groupe: p[2] };
  if (p.length === 1 && (p[0] === 'revision' || p[0] === 'erreurs' || p[0] === 'anki' || p[0] === 'positionnement' || p[0] === 'compte' || p[0] === 'focus' || p[0] === 'pause' || p[0] === 'effacement')) return { vue: p[0] };
  // Espaces (Vocabulaire, Lire, Atelier, Voyage, Détente, Profil…) : premier segment connu, puis au plus trois segments courts.
  if (ESPACES.includes(p[0]) && p.length <= 4 && p.slice(1).every((x) => SEGMENT.test(x))) return { vue: p[0], args: p.slice(1) };
  if (p.length === 1 && p[0] === 'examens') return { vue: 'examens' };
  if (p.length === 2 && p[0] === 'lecon' && /^[1-9]\d{0,2}$/.test(p[1])) {
    const numero = Number(p[1]);
    if (numero <= DERNIERE_UNITE) return { vue: 'lecon', numero };
  }
  return { vue: 'introuvable' };
}

/** Adresse de l'écriture des kana : sans argument la liste, sinon un groupe (`g01`). */
export const hashEcriture = (groupe) => (groupe ? `#/kana/ecrire/${groupe}` : '#/kana/ecrire');

/** Adresse (hash) d'une vue. @param {string} vue @param {number|string} [numero] (pour `kana` : identifiant du groupe) */
export function hashPour(vue, numero) {
  switch (vue) {
    case 'accueil': return '#/';
    // un niveau nommé est toujours explicite : « #/parcours » seul ouvre le niveau en cours de l'apprenant
    case 'parcours': return numero ? `#/parcours/${numero}` : '#/parcours';
    case 'reglages': return '#/reglages';
    case 'examen': if (!NIVEAUX_OUVERTS.includes(numero)) throw new RangeError(`niveau d’examen inconnu : ${numero}`); return `#/examen/${numero}`;
    case 'kana': return numero ? `#/kana/${numero}` : '#/kana';
    case 'revision': return '#/revision';
    case 'erreurs': return '#/erreurs';
    case 'anki': return '#/anki';
    case 'positionnement': return '#/positionnement';
    case 'compte': return '#/compte';
    case 'focus': return '#/focus';
    case 'pause': return '#/pause';
    case 'effacement': return '#/effacement';
    case 'lecon': return `#/lecon/${numero}`;
    case 'examens': return '#/examens';
    default:
      if (!ESPACES.includes(vue)) throw new RangeError(`vue inconnue : ${vue}`);
      if (numero === undefined || numero === null || numero === '') return `#/${vue}`;
      if (!SEGMENT.test(String(numero))) throw new RangeError(`segment invalide : ${numero}`);
      return `#/${vue}/${numero}`;
  }
}

/** Entrée de navigation principale à marquer comme courante. */
export const entreeCourante = (r) => (r.vue === 'lecon' || r.vue === 'examen' ? 'parcours' : r.vue === 'introuvable' ? null : r.vue === 'positionnement' ? 'accueil' : r.vue === 'compte' || r.vue === 'effacement' ? 'reglages' : r.vue === 'pause' ? 'focus' : r.vue === 'anki' || r.vue === 'erreurs' ? 'revision' : r.vue);
/** Vues qui ne dépendent pas du catalogue des leçons : elles s'affichent même s'il charge ou échoue. */
// `anki` : affichée sans attendre le catalogue, qui est chargé en arrière-plan pour les correspondances avec les leçons.
// Espaces : chacun déclare dans le registre s'il a besoin du catalogue ; la coquille le charge alors à la demande.
export const SANS_CATALOGUE = Object.freeze([...ESPACES, 'examens', 'anki', 'reglages', 'revision', 'positionnement', 'compte', 'focus', 'pause', 'effacement', 'kana', 'introuvable']);
