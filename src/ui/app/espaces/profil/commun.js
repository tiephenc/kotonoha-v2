// KOTONOHA 2 · aides communes aux cinq espaces de suivi (Profil, Progrès, Maîtrise, Calendrier, Carnet) : en-tête et
// sous-navigation, formats de dates en français, graphiques SVG à l'encre, états de chargement et d'erreur, carte de conflit.
import { h } from '../../dom.js';
import { DAY } from './calculs.js';

export const ESPACES_PERSO = Object.freeze([
  ['profil', 'Profil'], ['progres', 'Progrès'], ['maitrise', 'Maîtrise'], ['calendrier', 'Calendrier'], ['carnet', 'Carnet'],
]);
const NS = 'http://www.w3.org/2000/svg';

/** Élément SVG (les enfants textuels et les nœuds sont ajoutés tels quels). */
export function svg(tag, attrs = {}, ...enfants) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== false && v != null) el.setAttribute(k, String(v));
  for (const c of enfants.flat()) if (c != null && c !== false) el.append(c);
  return el;
}

/** En-tête d'un espace : titre unique (h1) et chapeau. @param {string} cle espace courant @param {{titre: string, kanji?: string, chapeau?: string}} o */
export function entete(cle, { titre, kanji, chapeau }) {
  void cle; // la sous-navigation entre les espaces du Profil est celle de la coquille
  return h('header', { class: 'esp-entete' },
    h('div', { class: 'esp-titre' }, kanji && h('span', { class: 'esp-kanji', lang: 'ja', 'aria-hidden': 'true' }, kanji), h('h1', { tabindex: '-1' }, titre)),
    chapeau && h('p', { class: 'chapeau esp-chapeau' }, chapeau));
}

/** Remplace le contenu d'un nœud en ignorant les valeurs vides (null, false) : replaceChildren écrirait « null ». */
export function remplir(el, ...enfants) { el.replaceChildren(...enfants.flat(Infinity).filter((x) => x != null && x !== false)); return el; }

/** Zone de statut annoncée (chargement). */
export const chargement = (texte) => h('p', { role: 'status', class: 'chargement esp-chargement' }, h('span', { class: 'chargement-trait', 'aria-hidden': 'true' }), texte);
/** Message d'erreur sobre avec relance ; les données ne sont jamais touchées par une lecture. */
export function erreur(texte, relancer) {
  return h('div', { class: 'esp-erreur', role: 'alert' }, h('p', {}, texte), relancer && h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: relancer } }, 'Réessayer'));
}

// ───────────────────────────── dates en français ─────────────────────────────

const fmt = (opts) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...opts });
const F = { complet: fmt({ weekday: 'long', day: 'numeric', month: 'long' }), long: fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), court: fmt({ day: 'numeric', month: 'short' }), mois: fmt({ month: 'long', year: 'numeric' }), moisSeul: fmt({ month: 'long' }), jourSemaine: fmt({ weekday: 'long' }), abr: fmt({ weekday: 'short' }) };
/** Jour civil (numéro) en toutes lettres : « samedi 5 décembre ». */
export const jourComplet = (n) => F.complet.format(new Date(n * DAY));
export const jourLong = (n) => F.long.format(new Date(n * DAY));
export const jourCourt = (n) => F.court.format(new Date(n * DAY));
export const moisAnnee = (annee, mois) => F.mois.format(new Date(Date.UTC(annee, mois, 1)));
export const nomJour = (n) => F.jourSemaine.format(new Date(n * DAY));
export const jourAbrege = (n) => F.abr.format(new Date(n * DAY));
/** Date locale d'un instant (document, séance) : « 29 novembre 2026 ». */
export const dateInstant = (t) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(t));
export const heureInstant = (t) => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(t));
export const MOIS_KANJI = Object.freeze(['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'].map((x) => `${x}月`));

/** Durée en minutes : « 35 min », « 1 h 05 ». */
export function duree(minutes) {
  const m = Math.round(minutes);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}
export const pluriel = (n, un, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

// ───────────────────────────── graphiques à l'encre ─────────────────────────────

/**
 * Diagramme en barres par semaine, à l'encre : barres pleines, repères fins, aucun texte dans le dessin (le texte vit dans le HTML,
 * lisible à toute taille). `points` : valeurs 0 à 100 d'une seconde série tracée en ligne (taux de réussite), null si sans objet.
 * La même information est donnée en tableau sous « Voir les valeurs ».
 * @param {{id: string, titre: string, valeurs: number[], etiquettes: string[], unite: string, points?: (number|null)[], resume: string, libellePoints?: string}} o
 */
export function graphiqueSemaines({ id, titre, valeurs, etiquettes, unite, points, resume, libellePoints = 'Taux', colonne = 'Semaine du', axeFin = 'cette semaine' }) {
  const W = 360, H = 140, n = valeurs.length, max = Math.max(1, ...valeurs), pas = W / n, l = pas * 0.62;
  const barres = valeurs.map((v, i) => svg('rect', { x: (i * pas + (pas - l) / 2).toFixed(1), y: (H - (v / max) * (H - 6)).toFixed(1), width: l.toFixed(1), height: ((v / max) * (H - 6)).toFixed(1), class: 'gr-barre', rx: 1 }));
  const reperes = [0.25, 0.5, 0.75].map((f) => svg('line', { x1: 0, x2: W, y1: (H - f * (H - 6)).toFixed(1), y2: (H - f * (H - 6)).toFixed(1), class: 'gr-repere' }));
  let courbe = null;
  if (points?.some((p) => p !== null)) {
    const xs = points.map((p, i) => (p === null ? null : [i * pas + pas / 2, H - (p / 100) * (H - 6)]));
    const segs = []; let cur = [];
    for (const p of xs) { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } }
    if (cur.length) segs.push(cur);
    courbe = svg('g', { class: 'gr-courbe' }, segs.map((s) => svg('polyline', { points: s.map((p) => p.map((x) => x.toFixed(1)).join(',')).join(' '), fill: 'none' })),
      xs.filter(Boolean).map((p) => svg('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 3 })));
  }
  const dessin = svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', class: 'gr-svg', role: 'img', 'aria-labelledby': `${id}-t ${id}-r`, focusable: 'false' },
    svg('title', { id: `${id}-t` }, titre), svg('desc', { id: `${id}-r` }, resume), reperes, barres, courbe);
  const tableau = h('table', { class: 'gr-table' }, h('caption', {}, titre),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, colonne), h('th', { scope: 'col' }, unite), points && h('th', { scope: 'col' }, libellePoints))),
    h('tbody', {}, valeurs.map((v, i) => h('tr', {}, h('th', { scope: 'row' }, etiquettes[i]), h('td', {}, String(v)), points && h('td', {}, points[i] === null ? '—' : `${points[i]} %`)))));
  return h('figure', { class: 'graphique' },
    h('div', { class: 'gr-cadre' }, h('span', { class: 'gr-max', 'aria-hidden': 'true' }, `${max} ${unite}`), dessin),
    h('div', { class: 'gr-axe', 'aria-hidden': 'true' }, h('span', {}, etiquettes[0]), h('span', {}, axeFin)),
    h('figcaption', {}, resume), h('details', { class: 'gr-valeurs' }, h('summary', {}, 'Voir les valeurs'), tableau));
}

// ───────────────────────────── conflits ─────────────────────────────

/**
 * Carte de conflit d'un document : les deux versions (ou plus) côte à côte, un choix explicite. Rien n'est jamais écrasé en silence.
 * @param {{doc: any, titre: string, decrire: (data: any) => Node, fusion?: (a: any, b: any) => any, choisir: (data: any) => Promise<void>}} o
 */
export function carteConflit({ doc, titre, decrire, fusion, choisir }) {
  const versions = [{ t: doc.t, data: doc.data }, ...doc.conflits.map((c) => ({ t: c.t, data: c.data }))];
  const boutons = [];
  const lancer = async (b, data) => { boutons.forEach((x) => { x.disabled = true; }); try { await choisir(data); } finally { boutons.forEach((x) => { x.disabled = false; }); } };
  const lettre = (i) => String.fromCharCode(65 + i);
  const cartes = versions.map((v, i) => {
    const b = h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => lancer(b, v.data) } }, `Garder la version ${lettre(i)}`);
    boutons.push(b);
    return h('li', { class: 'conflit-version' }, h('h4', {}, `Version ${lettre(i)}`, h('span', { class: 'conflit-date' }, ` · modifiée le ${dateInstant(v.t)} à ${heureInstant(v.t)}`)), decrire(v.data), b);
  });
  let fus = null;
  if (fusion && versions.length === 2) { fus = h('button', { type: 'button', class: 'btn btn-principal', on: { click: () => lancer(fus, fusion(versions[0].data, versions[1].data)) } }, 'Garder les deux (fusionner)'); boutons.push(fus); }
  return h('section', { class: 'conflit', 'aria-label': `Conflit : ${titre}` },
    h('h3', {}, `Deux versions de « ${titre || 'sans titre'} »`),
    h('p', {}, 'Cet élément a été modifié sur deux appareils sans connexion. Aucune version n’est perdue : choisissez celle à garder, ou gardez les deux.'),
    h('ul', { class: 'conflit-liste' }, cartes), fus);
}

/** Téléchargement d'un contenu texte sous un nom de fichier (aucun réseau). */
export function telecharger(nom, contenu, type) {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = h('a', { href: url, download: nom, hidden: true });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
