// KOTONOHA 2 · ouverture animée (logo « soleil 言の葉 », néon des années 70), jouée pendant le vrai chargement.
// - Décision avant le premier rendu (theme-tot.js) : une fois par session d'onglet, sauf si l'apprenant l'a désactivée (Réglages) ;
//   `?ouverture` dans l'adresse la force. Le reste de la page est masqué jusqu'à ce que le rideau noir soit en place.
// - Passable à tout moment : bouton « Passer », Échap, Entrée, Espace, clic ou toucher hors des boutons.
// - Mouvement réduit (système ou Réglages) : le logo apparaît fixe, puis s'efface ; aucun tracé, aucun scintillement.
// - Son : les navigateurs interdisent tout son avant un geste. Au lancement l'ouverture est muette ; « ♪ Avec le son » la rejoue avec
//   la bande sonore synthétisée (ouverture-son.js). « Revoir l'ouverture » dans les Réglages la joue avec le son.
import { NOIR, COULEURS as C, ANNEAUX, SOLEIL, FEUILLE, TIGE, NERVURE, RAIES, LETTRES, FILETS, LIGNE_FILETS } from './ouverture-logo.js';

export const CLE_ACTIVE = 'kotonoha2.ouverture'; // « non » : désactivée sur cet appareil
export const CLE_VUE = 'kotonoha2.ouverture-vue'; // session : déjà jouée dans cet onglet
export const DUREE = 3.6; // secondes, sortie comprise
export const DUREE_REDUITE = 1.7;
const SORTIE = 3.05;

const NS = 'http://www.w3.org/2000/svg';
const s = (nom, attrs = {}, ...enfants) => {
  const e = document.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'd_') e.style.setProperty('--d', `${v}s`); // retard d'animation (CSSOM, permis par la CSP)
    else e.setAttribute(k, String(v));
  }
  e.append(...enfants);
  return e;
};
const ligne = ([x1, y1, x2, y2], attrs) => s('line', { x1, y1, x2, y2, ...attrs });

export const mouvementReduit = () => document.documentElement.dataset.mouvement === 'reduit'
  || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

export function ouvertureActive() { try { return localStorage.getItem(CLE_ACTIVE) !== 'non'; } catch { return true; } }
export function reglerOuverture(on) { try { if (on) localStorage.removeItem(CLE_ACTIVE); else localStorage.setItem(CLE_ACTIVE, 'non'); return true; } catch { return false; } }

function embleme() {
  return s('svg', { class: 'ouv-embleme', viewBox: '-12 -12 284 284', 'aria-hidden': 'true', focusable: 'false' },
    s('defs', {},
      s('filter', { id: 'ouv-neon', x: '-30%', y: '-30%', width: '160%', height: '160%' },
        s('feGaussianBlur', { stdDeviation: 4, result: 'flou' }),
        s('feMerge', {}, s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'SourceGraphic' }))),
      s('clipPath', { id: 'ouv-clip-feuille' }, s('path', { d: FEUILLE }))),
    s('g', { filter: 'url(#ouv-neon)' },
      ...ANNEAUX.map(([r, c], i) => s('circle', { class: 'ouv-anneau', cx: 130, cy: 130, r, stroke: c, d_: 0.3 + 0.11 * i })),
      s('circle', { class: 'ouv-soleil', cx: 130, cy: 130, r: SOLEIL, fill: C.garance, d_: 0 }),
      s('path', { class: 'ouv-tige', d: TIGE, pathLength: 1, d_: 0.85 }),
      s('path', { class: 'ouv-feuille-fond', d: FEUILLE, fill: C.creme, d_: 1.2 }),
      s('path', { class: 'ouv-feuille-trait', d: FEUILLE, pathLength: 1, d_: 0.85 }),
      s('g', { 'clip-path': 'url(#ouv-clip-feuille)' },
        ...RAIES.map((r, i) => ligne(r, { class: 'ouv-raie', pathLength: 1, d_: 1.3 + 0.07 * i })),
        ligne(NERVURE, { class: 'ouv-nervure', pathLength: 1, d_: 1.25 }))));
}

function mot() {
  return s('svg', { class: 'ouv-mot', viewBox: '-20 -20 654 180', 'aria-hidden': 'true', focusable: 'false' },
    s('g', { filter: 'url(#ouv-neon)' },
      ...LETTRES.map((d, i) => s('path', { class: 'ouv-lettre', d, pathLength: 1, d_: 1.45 + 0.1 * i })),
      ...FILETS.map(([a, b]) => ligne([a, LIGNE_FILETS, b, LIGNE_FILETS], { class: 'ouv-filet', d_: 2.2 })),
      s('text', { class: 'ouv-jp', x: 307, y: LIGNE_FILETS + 10, 'text-anchor': 'middle', lang: 'ja', d_: 2.35 }, '言の葉')));
}

let enCours = null;

/** Joue l'ouverture. Résout quand le rideau a disparu. `son` : bande sonore (seulement après un geste de l'apprenant). */
export function jouerOuverture({ son = false } = {}) {
  enCours?.arreter(true);
  const reduit = mouvementReduit();
  const btnSon = h2('button', 'ouv-btn ouv-btn-son', '♪ Avec le son');
  const btnPasser = h2('button', 'ouv-btn ouv-btn-passer', 'Passer');
  const rideau = document.createElement('div');
  rideau.className = `ouv${reduit ? ' ouv-reduite' : ''}`;
  rideau.dataset.ouverture = son ? 'son' : 'muette';
  rideau.style.setProperty('--noir', NOIR);
  const scene = document.createElement('div');
  scene.className = 'ouv-scene';
  scene.append(embleme(), mot());
  const titre = h2('p', 'kds-masque', 'KOTONOHA, 言の葉 : ouverture');
  const actions = document.createElement('div');
  actions.className = 'ouv-actions';
  if (!son) actions.append(btnSon);
  actions.append(btnPasser);
  rideau.append(scene, titre, actions);
  document.body.append(rideau);
  document.documentElement.removeAttribute('data-ouverture'); // le rideau est en place : la page peut se dessiner dessous
  try { sessionStorage.setItem(CLE_VUE, '1'); } catch { /* sans mémoire de session */ }

  let bande = null, fini = false, minuteurs = [];
  let resoudre;
  const promesse = new Promise((r) => { resoudre = r; });
  const nettoyer = () => {
    for (const t of minuteurs) clearTimeout(t);
    document.removeEventListener('keydown', clavier, true);
    const focusDedans = rideau.contains(document.activeElement);
    rideau.remove();
    if (focusDedans) document.getElementById('contenu')?.focus({ preventScroll: true });
    if (enCours === controle) enCours = null;
    resoudre();
  };
  const sortir = () => {
    if (fini) return; fini = true;
    bande?.eteindre();
    rideau.classList.add('ouv-fin');
    minuteurs.push(setTimeout(nettoyer, 520));
  };
  const clavier = (e) => {
    if (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('.ouv-btn'))) { e.preventDefault(); sortir(); }
  };
  const controle = { arreter(immediat) { if (immediat) { fini = true; bande?.couper(); nettoyer(); } else sortir(); }, rideau };
  enCours = controle;

  btnPasser.addEventListener('click', sortir);
  btnSon.addEventListener('click', () => { jouerOuverture({ son: true }); });
  rideau.addEventListener('click', (e) => { if (!e.target.closest('.ouv-btn')) sortir(); });
  document.addEventListener('keydown', clavier, true);

  minuteurs.push(setTimeout(sortir, (reduit ? DUREE_REDUITE - 0.5 : SORTIE) * 1000));
  if (son) import('./ouverture-son.js').then((m) => { if (!fini) bande = m.jouerBande({ reduit }); }).catch(() => { /* sans audio : l'image suffit */ });
  return promesse;
}

function h2(nom, classe, texte) {
  const e = document.createElement(nom);
  e.className = classe;
  if (nom === 'button') e.type = 'button';
  e.textContent = texte;
  return e;
}

/** Ouverture en cours (tests et Réglages). */
export const ouvertureEnCours = () => enCours;

// Lancement automatique : theme-tot.js a posé data-ouverture="attente" avant le premier rendu.
if (typeof document !== 'undefined' && document.documentElement.dataset.ouverture === 'attente') {
  if (document.body) jouerOuverture();
  else document.addEventListener('DOMContentLoaded', () => jouerOuverture(), { once: true });
}
