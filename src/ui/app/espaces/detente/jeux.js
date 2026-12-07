// KOTONOHA 2 · jeux de détente (#/jeux, #/jeux/<jeu>) : huit expériences sans japonais, sans score, sans chrono ni pression.
// L'accueil est un jardin (chaque expérience est un lieu), pas une grille de cartes. Les scènes s'arrêtent dans `fin()` et quand
// l'onglet est masqué ; aucun son ne démarre sans geste ; mouvement réduit respecté (voir jeu-base.js).
import { h, fr, NB } from '../../dom.js';
import { hashPour } from '../../routeur.js';
import { creerSon, mouvementReduit } from './jeu-base.js';
import { monterEtang, monterPinceau, monterRicochets } from './jeux-canvas.js';
import { monterScenePause, monterRizieres, monterSouffle, monterMusique } from './jeux-autres.js';

const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs = {}, ...kids) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v)); for (const c of kids) if (c) el.append(c); return el; };

export const JEUX = Object.freeze([
  { id: 'etang', nom: 'Étang aux koi', genre: 'Contemplation', texte: 'Nourrissez les carpes, faites des ronds dans l’eau, regardez-les venir.', son: true, monter: monterEtang },
  { id: 'sable', nom: 'Jardin de sable', genre: 'Contemplation', texte: 'Ratissez des sillons, lissez, recommencez.', monter: (z, a) => monterScenePause('sable', z, a) },
  { id: 'musique', nom: 'Atelier musical', genre: 'Création', texte: 'Une boucle de koto et de tambour doux : toutes les notes s’accordent.', monter: monterMusique },
  { id: 'pinceau', nom: 'Pinceau', genre: 'Dessin', texte: 'Encre, lavis et sceau : peignez librement, gardez l’image si vous voulez.', son: true, monter: monterPinceau },
  { id: 'ricochets', nom: 'Ricochets', genre: 'Adresse douce', texte: 'Lancez des galets sur le lac, pour le plaisir des rides.', son: true, monter: monterRicochets },
  { id: 'rizieres', nom: 'Rizières', genre: 'Logique légère', texte: 'Tournez les canaux pour amener l’eau à chaque parcelle.', monter: monterRizieres },
  { id: 'lucioles', nom: 'Lucioles', genre: 'Exploration', texte: 'Posez la lanterne, restez immobile : les lucioles s’approchent.', monter: (z, a) => monterScenePause('lucioles', z, a) },
  { id: 'souffle', nom: 'Souffle', genre: 'Détente', texte: 'Un cercle qui grandit et diminue, au rythme que vous choisissez.', monter: monterSouffle },
]);

/** Petite illustration de chaque lieu du jardin (décor). */
function icone(id) {
  const svg = sv('svg', { viewBox: '0 0 80 60', class: 'jx-icone', 'aria-hidden': 'true', focusable: 'false' });
  const add = (...e) => svg.append(...e);
  if (id === 'etang') add(sv('ellipse', { cx: 40, cy: 32, rx: 30, ry: 18, class: 'i-eau' }), sv('ellipse', { cx: 30, cy: 30, rx: 7, ry: 3.5, class: 'i-koi1' }), sv('ellipse', { cx: 50, cy: 38, rx: 7, ry: 3.5, class: 'i-koi2' }), sv('circle', { cx: 56, cy: 26, r: 5, class: 'i-feuille' }));
  else if (id === 'sable') { for (let i = 0; i < 5; i++) add(sv('path', { d: `M8 ${14 + i * 8} q16 -6 32 0 t32 0`, class: 'i-sillon' })); add(sv('ellipse', { cx: 56, cy: 40, rx: 9, ry: 6, class: 'i-pierre' })); }
  else if (id === 'musique') add(sv('path', { d: 'M24 46 q0 -26 16 -26 q16 0 16 26 z', class: 'i-cloche' }), sv('circle', { cx: 40, cy: 50, r: 3, class: 'i-battant' }), sv('line', { x1: 40, y1: 8, x2: 40, y2: 20, class: 'i-fil' }));
  else if (id === 'pinceau') add(sv('rect', { x: 10, y: 38, width: 60, height: 14, rx: 3, class: 'i-pierre-encre' }), sv('path', { d: 'M24 36 L58 8', class: 'i-manche' }), sv('path', { d: 'M20 40 l6 -8 l6 4 z', class: 'i-poils' }));
  else if (id === 'ricochets') add(sv('path', { d: 'M4 40 h72', class: 'i-ligne' }), sv('ellipse', { cx: 40, cy: 40, rx: 14, ry: 3, class: 'i-ride' }), sv('ellipse', { cx: 40, cy: 40, rx: 24, ry: 5, class: 'i-ride' }), sv('ellipse', { cx: 14, cy: 34, rx: 6, ry: 3.4, class: 'i-galet' }));
  else if (id === 'rizieres') for (let i = 0; i < 4; i++) add(sv('rect', { x: 8 + i * 3, y: 12 + i * 12, width: 64 - i * 6, height: 8, class: 'i-eau' }));
  else if (id === 'lucioles') { add(sv('rect', { x: 36, y: 30, width: 8, height: 14, rx: 2, class: 'i-lanterne' })); for (const [x, y] of [[14, 14], [60, 10], [66, 38], [22, 44], [50, 18]]) add(sv('circle', { cx: x, cy: y, r: 2.4, class: 'i-luciole' })); }
  else add(sv('circle', { cx: 40, cy: 30, r: 20, class: 'i-enso' }), sv('circle', { cx: 40, cy: 30, r: 9, class: 'i-souffle' }));
  return svg;
}

function accueil(ctx) {
  const lieux = JEUX.map((j, i) => h('a', { class: `jx-lieu jx-lieu-${j.id}`, href: hashPour('jeux', j.id), dataset: { jeu: j.id, rang: String(i + 1) } },
    icone(j.id), h('span', { class: 'jx-lieu-texte' }, h('strong', { class: 'jx-lieu-nom' }, j.nom), h('span', { class: 'jx-lieu-genre' }, j.genre), h('span', { class: 'jx-lieu-desc' }, j.texte))));
  const retour = ctx.retourEtude?.();
  return h('div', { class: 'vue vue-jeux vue-jeux-accueil' },
    h('header', { class: 'jx-tete' },
      h('h1', { tabindex: '-1' }, 'Jeux pour passer le temps'),
      h('p', { class: 'sd-chapeau' }, 'Pas de japonais, rien à réussir, rien à perdre, pas de chronomètre. Jouez le temps que vous voulez et partez quand vous voulez. Aucun son ne démarre sans votre geste.')),
    h('nav', { class: 'jx-jardin', 'aria-label': 'Les huit expériences du jardin' }, h('div', { class: 'jx-chemin', 'aria-hidden': 'true' }), ...lieux),
    h('p', { class: 'jx-liens' }, h('a', { class: 'lnk', href: `${hashPour('maison', 'salon')}/jouer` }, 'Les jeux de la maison : enquête, quiz, poissons rouges'), retour ? h('a', { class: 'lnk', href: retour }, 'Reprendre l’étude') : null),
    h('details', { class: 'jx-pourquoi' }, h('summary', {}, 'Pourquoi ces pauses, et ce qu’elles ne promettent pas'),
      h('p', {}, 'Une méta-analyse de 22 études (Albulescu et al., 2022) associe les micro-pauses de moins de dix minutes à un peu plus de vitalité et un peu moins de fatigue ressenties ; l’effet sur la performance n’y est pas significatif en général. Ces jeux ne promettent donc rien d’autre qu’un moment agréable.')));
}

function pageJeu(ctx, jeu) {
  const son = creerSon();
  const annonce = h('p', { class: 'kds-masque', role: 'status', 'aria-live': 'polite' });
  const zone = h('div', { class: 'jx-zone' });
  const api = { reduit: mouvementReduit, son, annoncer: (t) => { annonce.textContent = fr(t); } };
  const bSon = jeu.son ? h('button', { type: 'button', class: 'btn btn-secondaire jx-son', 'aria-pressed': 'false', on: { click: () => { const on = !son.actif(); son.activer(on); bSon.setAttribute('aria-pressed', String(on)); bSon.textContent = on ? 'Son activé' : 'Son coupé'; } } }, 'Son coupé') : null;
  const retour = ctx.retourEtude?.();
  const element = h('div', { class: `vue vue-jeux vue-jeu vue-jeu-${jeu.id}`, dataset: { jeu: jeu.id } },
    h('header', { class: 'jx-barre' },
      h('a', { class: 'lnk jx-quitter', href: hashPour('jeux') }, '← Retour au jardin'),
      h('h1', { tabindex: '-1' }, jeu.nom),
      h('div', { class: 'jx-barre-droite' }, bSon, retour ? h('a', { class: 'lnk', href: retour }, 'Reprendre l’étude') : null)),
    h('div', { class: 'jx-cadre' }, zone), annonce,
    h('p', { class: 'jx-pied' }, 'Quittez quand vous voulez : touche Échap ou « Retour au jardin ». Rien n’est compté ni conservé.'));
  const instance = jeu.monter(zone, api);
  const surEchap = (e) => { if (e.key === 'Escape' && !e.defaultPrevented) location.hash = hashPour('jeux'); };
  document.addEventListener('keydown', surEchap);
  return { titre: jeu.nom, element, fin() { document.removeEventListener('keydown', surEchap); instance?.detruire?.(); son.detruire(); } };
}

export function vue(ctx, r) {
  const id = r?.args?.[0];
  const jeu = id ? JEUX.find((j) => j.id === id) : null;
  if (jeu) return pageJeu(ctx, jeu);
  const e = accueil(ctx);
  if (id) e.prepend(h('p', { class: 'jx-inconnu', role: 'status' }, `Ce jeu n’existe pas${NB}: voici le jardin.`));
  return { titre: 'Jeux', element: e, fin() {} };
}
