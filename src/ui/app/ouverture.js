// KOTONOHA 2 · ouverture animée « La feuille et le soleil levant » (néon des années 70), jouée pendant le vrai chargement (6,4 s) :
//  0,15 s l'horizon se trace ; 0,3 → 2,0 s une feuille rayée tombe en tourbillonnant et touche l'eau noire ;
//  2,0 s  les ondes s'ouvrent sur l'eau (couleurs du logo) ; 2,3 → 3,8 s le soleil rayé se lève derrière, les rayons tournent,
//         la feuille monte se placer dans le soleil ; 3,3 s les reflets s'étirent sous l'horizon ;
//  3,9 s  KOTONOHA tombe lettre par lettre (lettrage à ombres décalées) ; 4,8 s éclat, filets et 言の葉 ; scintillement ; 5,85 s effacement.
// - Décision avant le premier rendu (theme-tot.js) : une fois par session d'onglet, sauf si désactivée (Réglages) ; `?ouverture` la force.
// - Porte « Toucher pour commencer » quand le son est actif : les navigateurs n'autorisent le son qu'après un geste. L'image
//   et la musique partent ensemble au toucher (clic, Entrée, Espace) ; Échap ou « Passer » ferment sans jouer.
// - Passable : bouton « Passer », Échap, clic ou toucher hors des boutons.
// - Mouvement réduit (système ou Réglages) : logo fixe, fondu, 1,7 s.
// - Son (ouverture-son.js) : lancé par le geste de la porte ; si le navigateur le refuse quand même, l'image continue et le
//   bouton « ♪ Activer le son » le relance, calé sur l'image en cours. Désactivable dans les Réglages (pas de porte alors).
// Tout est construit par le DOM et animé par l'API Web Animations : aucun style en ligne, conforme à la politique de sécurité.
import { NOIR, COULEURS as C, FEUILLE, TIGE, NERVURE, RAIES, LETTRES } from './ouverture-logo.js';

export const CLE_ACTIVE = 'kotonoha2.ouverture'; // « non » : désactivée sur cet appareil
export const CLE_SON = 'kotonoha2.ouverture-son'; // « non » : sans le son
export const CLE_VUE = 'kotonoha2.ouverture-vue'; // session : déjà jouée dans cet onglet
export const DUREE = 6.4; // secondes, effacement compris
export const DUREE_REDUITE = 1.7;
const SORTIE = 5.85;
const ECART = 26; // espace ajouté entre les lettres du lettrage empilé

const NS = 'http://www.w3.org/2000/svg';
const s = (nom, attrs = {}, ...enfants) => {
  const e = document.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  e.append(...enfants);
  return e;
};

export const mouvementReduit = () => document.documentElement.dataset.mouvement === 'reduit'
  || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const lire = (cle) => { try { return localStorage.getItem(cle); } catch { return null; } };
const ecrire = (cle, on) => { try { if (on) localStorage.removeItem(cle); else localStorage.setItem(cle, 'non'); return true; } catch { return false; } };
export const ouvertureActive = () => lire(CLE_ACTIVE) !== 'non';
export const reglerOuverture = (on) => ecrire(CLE_ACTIVE, on);
export const sonActif = () => lire(CLE_SON) !== 'non';
export const reglerSon = (on) => ecrire(CLE_SON, on);

/** Mise en page selon l'orientation : repère 1600 × 900 (paysage) ou 900 × 1600 (portrait). */
export function mise(paysage) {
  const W = paysage ? 1600 : 900, H = paysage ? 900 : 1600;
  const cx = W / 2, hz = paysage ? 470 : 820, R = paysage ? 230 : 300;
  const largeurMot = 614 + 7 * ECART, echMot = Math.min(1.2, (W * 0.86) / largeurMot);
  return { W, H, cx, hz, R, echMot, xMot: cx - (largeurMot * echMot) / 2, yMot: paysage ? 610 : 1040, yJp: paysage ? 800 : 1230, echFeuille: R / 230 };
}

function feuille() {
  return s('g', {},
    s('path', { d: TIGE, stroke: C.creme, 'stroke-width': 9, 'stroke-linecap': 'round' }),
    s('path', { d: FEUILLE, fill: C.creme, stroke: C.creme, 'stroke-width': 5, 'stroke-linejoin': 'round' }),
    s('g', { 'clip-path': 'url(#ouv-cf)' },
      ...RAIES.map(([a, b, c, d]) => s('line', { x1: a, y1: b, x2: c, y2: d, stroke: NOIR, 'stroke-width': 5, 'stroke-linecap': 'round' })),
      s('line', { x1: NERVURE[0], y1: NERVURE[1], x2: NERVURE[2], y2: NERVURE[3], stroke: C.garance, 'stroke-width': 6, 'stroke-linecap': 'round' })));
}

/** Construit la scène (SVG) et la liste de ses animations, sans les démarrer. */
export function scene(paysage) {
  const m = mise(paysage), { W, H, cx, hz, R } = m;
  const anims = [];
  const an = (el, images, debut, duree, easing = 'cubic-bezier(.2,.7,.2,1)') => { anims.push([el, images, { delay: debut * 1000, duration: duree * 1000, fill: 'both', easing }]); return el; };
  const centre = (el, origine = 'center') => { el.style.transformBox = 'fill-box'; el.style.transformOrigin = origine; return el; };

  const COUL5 = [C.creme, C.or, C.ambre, C.vermillon, C.garance];
  const rayons = s('g', {});
  for (let i = 0; i < 24; i++) {
    const a = (i * 15) * Math.PI / 180, b = (i * 15 + 7.5) * Math.PI / 180, L = Math.max(W, H) * 1.2;
    rayons.append(s('path', { d: `M${cx} ${hz}L${cx + L * Math.cos(a)} ${hz - L * Math.sin(a)}L${cx + L * Math.cos(b)} ${hz - L * Math.sin(b)}Z`, fill: i % 2 ? C.ambre : C.vermillon, opacity: 0.15 }));
  }
  rayons.style.transformOrigin = `${cx}px ${hz}px`;
  an(rayons, [{ opacity: 0, transform: 'rotate(-8deg)' }, { opacity: 1, offset: 0.2 }, { opacity: 1, transform: 'rotate(10deg)' }], 2.6, 3.8, 'linear');

  const soleil = s('circle', { cx, cy: hz, r: R, fill: 'url(#ouv-gs)' });
  an(soleil, [{ transform: `translateY(${R * 1.35}px)` }, { transform: 'translateY(0)' }], 2.3, 1.5, 'cubic-bezier(.15,.8,.25,1)');

  const horizon = centre(s('line', { x1: W * 0.06, y1: hz, x2: W * 0.94, y2: hz, stroke: C.creme, 'stroke-width': 4 }));
  an(horizon, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 0.15, 0.8);

  // ondes : ellipses aplaties (l'eau vue en perspective), couleurs du logo, qui s'ouvrent puis cèdent la place aux reflets
  const yo = hz + 22;
  const ondes = COUL5.slice().reverse().map((c, i) => an(centre(s('ellipse', { cx, cy: yo, rx: R * (0.45 + 0.2 * i), ry: R * (0.45 + 0.2 * i) * 0.13, fill: 'none', stroke: c, 'stroke-width': 4 })),
    [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.45 }, { opacity: 0.9, transform: 'scale(1)', offset: 0.7 }, { opacity: 0, transform: 'scale(1.02)' }], 2.0 + 0.12 * i, 1.7));
  const vagues = [0, 0.4].map((t) => an(centre(s('ellipse', { cx, cy: yo, rx: R * 0.6, ry: R * 0.08, fill: 'none', stroke: C.creme, 'stroke-width': 2 })),
    [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 0.9, transform: 'scale(.4)', offset: 0.05 }, { opacity: 0, transform: 'scale(3)' }], 2.0 + t, 1.8, 'ease-out'));
  const reflets = COUL5.map((c, i) => an(centre(s('rect', { x: W * 0.08, y: hz + 16 + i * 16, width: W * 0.84, height: 8, fill: c })),
    [{ transform: 'scaleX(0)', opacity: 0 }, { transform: 'scaleX(1)', opacity: 1 }], 3.3 + 0.08 * i, 0.6, 'cubic-bezier(.5,0,.2,1)'));

  // feuille : chute en tourbillon jusqu'à l'eau (2,0 s), flotte, puis monte se placer dans le soleil (3,8 s)
  const ef = m.echFeuille, fx = cx, fy = hz - R * 0.42, atterrit = (yo - 8 - fy) / ef;
  const f = centre(feuille());
  const total = 3.8, o = (t) => t / total, u = (x, y) => `translate(${x / ef}px, ${y / ef}px)`;
  an(f, [
    { offset: 0, transform: `${u(W * 0.16, -H * 0.72)} rotate(-70deg) scale(1.3)`, opacity: 0 },
    { offset: o(0.45), transform: `${u(-W * 0.1, -H * 0.52)} rotate(30deg) scale(1.25)`, opacity: 1 },
    { offset: o(0.95), transform: `${u(W * 0.07, -H * 0.32)} rotate(-25deg) scale(1.15)` },
    { offset: o(1.5), transform: `${u(-W * 0.03, -H * 0.12)} rotate(14deg) scale(1.05)` },
    { offset: o(2.0), transform: `translate(0px, ${atterrit}px) rotate(-6deg) scale(.95)`, easing: 'ease-in-out' },
    { offset: o(2.5), transform: `translate(0px, ${atterrit - 6}px) rotate(3deg) scale(.95)`, easing: 'cubic-bezier(.4,0,.2,1)' },
    { offset: 1, transform: 'translate(0px, 0px) rotate(0deg) scale(1)' },
  ], 0.3, total - 0.3, 'linear');
  const groupeFeuille = s('g', { transform: `translate(${fx} ${fy}) scale(${ef}) translate(-130 -130)` }, f);

  // KOTONOHA : lettres empilées (ombre noire, garance, ambre, crème) qui tombent et rebondissent
  const mot = s('g', { transform: `translate(${m.xMot} ${m.yMot}) scale(${m.echMot})` },
    ...LETTRES.map((d, i) => s('g', { transform: `translate(${i * ECART} 0)` }, an(s('g', { class: 'ouv-lettre' },
      ...[[NOIR, 34, 0], [C.garance, 22, 9], [C.ambre, 20, 5], [C.creme, 15, 0]].map(([c, w, dec]) => s('path', { d, fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: `translate(${dec} ${dec})` }))),
    [{ opacity: 0, transform: 'translateY(-170px)' }, { opacity: 1, offset: 0.3 }, { transform: 'translateY(0)' }], 3.9 + 0.1 * i, 0.6, 'cubic-bezier(.3,1.6,.5,1)'))));

  const eclat = an(s('rect', { x: 0, y: 0, width: W, height: H, fill: C.flash, opacity: 0 }), [{ opacity: 0 }, { opacity: 0.3, offset: 0.3 }, { opacity: 0 }], 4.75, 0.5, 'ease-out');
  const filets = [[-330, -62], [62, 330]].map(([a, b]) => an(centre(s('line', { x1: cx + a, y1: m.yJp, x2: cx + b, y2: m.yJp, stroke: C.creme, 'stroke-width': 4, 'stroke-linecap': 'round' })),
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 4.85, 0.5));
  const jp = an(s('text', { class: 'ouv-jp', x: cx, y: m.yJp + 13, 'text-anchor': 'middle', lang: 'ja' }, '言の葉'),
    [{ opacity: 0 }, { opacity: 0.6, offset: 0.4 }, { opacity: 0.25, offset: 0.55 }, { opacity: 1 }], 5.0, 0.5, 'ease-out');

  const scn = s('g', {},
    s('defs', {},
      s('filter', { id: 'ouv-neon', filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H },
        s('feGaussianBlur', { stdDeviation: 4, result: 'flou' }),
        s('feMerge', {}, s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'flou' }), s('feMergeNode', { in: 'SourceGraphic' }))),
      s('linearGradient', { id: 'ouv-gs', x1: 0, y1: 0, x2: 0, y2: 1 },
        ...[[0, C.or], [0.4, C.ambre], [0.7, C.vermillon], [1, C.garance]].map(([of, c]) => s('stop', { offset: of, 'stop-color': c }))),
      s('clipPath', { id: 'ouv-ciel' }, s('rect', { x: 0, y: 0, width: W, height: hz })),
      s('clipPath', { id: 'ouv-eau' }, s('rect', { x: 0, y: hz, width: W, height: H - hz })),
      s('clipPath', { id: 'ouv-cf' }, s('path', { d: FEUILLE })),
      s('mask', { id: 'ouv-stries' }, s('rect', { x: 0, y: 0, width: W, height: H, fill: '#fff' }),
        // stries du soleil, de plus en plus épaisses vers l'horizon (fixes : le soleil monte derrière elles)
        ...[[0.36, 0.022], [0.26, 0.034], [0.16, 0.046], [0.07, 0.058]].map(([k, h]) => s('rect', { x: 0, y: hz - R * k, width: W, height: R * h, fill: '#000' })))),
    s('g', { 'clip-path': 'url(#ouv-ciel)' }, rayons, s('g', { mask: 'url(#ouv-stries)' }, soleil)),
    s('g', { 'clip-path': 'url(#ouv-eau)' }, ...reflets, ...ondes, ...vagues),
    s('g', { filter: 'url(#ouv-neon)' }, horizon),
    groupeFeuille, mot, eclat, ...filets, jp);
  const svg = s('svg', { class: 'ouv-svg', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid meet', 'aria-hidden': 'true', focusable: 'false' }, scn);
  // scintillement cathodique de la scène entière pendant la tenue
  anims.push([scn, [{ opacity: 1 }, { opacity: 0.82, offset: 0.15 }, { opacity: 1, offset: 0.25 }, { opacity: 0.9, offset: 0.55 }, { opacity: 1, offset: 0.65 }, { opacity: 1 }], { delay: 5200, duration: 600, fill: 'none', easing: 'steps(1)' }]);
  return { svg, anims };
}

let enCours = null;
const paysage = () => (window.innerWidth || 1) >= (window.innerHeight || 1);

/** Joue l'ouverture. `son` : avec la musique ; `geste` : appelée depuis un geste (Réglages), donc sans porte. */
export function jouerOuverture({ son = sonActif(), geste = false } = {}) {
  enCours?.arreter(true);
  const reduit = mouvementReduit();
  const rideau = document.createElement('div');
  rideau.className = `ouv${reduit ? ' ouv-reduite' : ''}`;
  rideau.dataset.ouverture = 'muette';
  const { svg, anims } = scene(paysage());
  const btnSon = bouton('ouv-btn ouv-btn-son', '♪ Activer le son');
  const btnPasser = bouton('ouv-btn ouv-btn-passer', 'Passer');
  const actions = document.createElement('div');
  actions.className = 'ouv-actions';
  actions.append(btnSon, btnPasser);
  const porte = son && !geste;
  const btnCommencer = bouton('ouv-commencer', '');
  btnCommencer.append(Object.assign(document.createElement('span'), { className: 'ouv-commencer-tactile', textContent: 'Toucher pour commencer' }),
    Object.assign(document.createElement('span'), { className: 'ouv-commencer-souris', textContent: 'Cliquer pour commencer' }));
  const titre = document.createElement('p');
  titre.className = 'kds-masque';
  titre.textContent = 'KOTONOHA, 言の葉 : ouverture';
  rideau.append(svg, titre, actions);
  if (porte) { rideau.classList.add('ouv-porte'); rideau.dataset.ouverture = 'porte'; btnSon.hidden = true; rideau.append(btnCommencer); }
  document.body.append(rideau);
  document.documentElement.removeAttribute('data-ouverture'); // le rideau est en place : la page peut se dessiner dessous
  try { sessionStorage.setItem(CLE_VUE, '1'); } catch { /* sans mémoire de session */ }

  let debut = performance.now(), lance = false;
  const ecoule = () => (performance.now() - debut) / 1000;
  const animations = [];
  let bande = null, fini = false;
  const minuteurs = [];
  let resoudre;
  const promesse = new Promise((r) => { resoudre = r; });

  const majSon = () => {
    const joue = bande?.joue();
    rideau.dataset.ouverture = joue ? 'son' : 'muette';
    btnSon.textContent = joue ? 'Couper le son' : '♪ Activer le son';
    btnSon.setAttribute('aria-pressed', joue ? 'true' : 'false');
  };
  let bandeP = null; // une seule bande, même si la porte et le bouton se croisent
  const preparerSon = () => (bandeP ??= import('./ouverture-son.js').then((m) => { bande = m.creerBande({ reduit }); }));
  const lancerSon = async (geste) => {
    try {
      if (!bande) await preparerSon(); // déjà prête après la porte : resume() part dans le geste lui-même (iOS)
      if (fini) { bande.couper(); return; }
      if (await bande.demarrer(ecoule(), geste)) majSon();
    } catch { /* sans audio : l'image suffit */ }
  };
  const nettoyer = () => {
    for (const t of minuteurs) clearTimeout(t);
    document.removeEventListener('keydown', clavier, true);
    const focusDedans = rideau.contains(document.activeElement);
    for (const a of animations) a.cancel();
    rideau.remove();
    bande?.couper();
    if (focusDedans) document.getElementById('contenu')?.focus({ preventScroll: true });
    if (enCours === controle) enCours = null;
    resoudre();
  };
  const sortir = () => {
    if (fini) return; fini = true;
    bande?.eteindre();
    rideau.classList.add('ouv-fin');
    minuteurs.push(setTimeout(nettoyer, 560));
  };
  const clavier = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); sortir(); }
    else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('.ouv-btn')) { e.preventDefault(); if (lance) sortir(); else lancer(); }
  };
  const lancer = () => {
    if (lance || fini) return; lance = true;
    rideau.classList.remove('ouv-porte'); btnCommencer.remove(); btnSon.hidden = false;
    rideau.dataset.ouverture = 'muette';
    debut = performance.now();
    if (!reduit) for (const [el, images, opts] of anims) animations.push(el.animate(images, opts));
    minuteurs.push(setTimeout(sortir, (reduit ? DUREE_REDUITE - 0.55 : SORTIE) * 1000));
    if (son) lancerSon(porte);
  };
  const controle = { arreter(immediat) { if (immediat) { fini = true; nettoyer(); } else sortir(); }, rideau };
  enCours = controle;

  btnPasser.addEventListener('click', sortir);
  btnSon.addEventListener('click', () => {
    if (bande?.joue()) { bande.eteindre(); reglerSon(false); majSon(); }
    else { reglerSon(true); lancerSon(true); }
  });
  rideau.addEventListener('click', (e) => { if (e.target.closest('.ouv-btn')) return; if (lance) sortir(); else lancer(); });
  document.addEventListener('keydown', clavier, true);

  if (porte) { preparerSon().catch(() => {}); btnCommencer.focus({ preventScroll: true }); }
  else lancer();
  return promesse;
}

function bouton(classe, texte) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = classe; b.textContent = texte;
  return b;
}

/** Ouverture en cours (tests et Réglages). */
export const ouvertureEnCours = () => enCours;

// Lancement automatique : theme-tot.js a posé data-ouverture="attente" avant le premier rendu.
if (typeof document !== 'undefined' && document.documentElement.dataset.ouverture === 'attente') {
  if (document.body) jouerOuverture();
  else document.addEventListener('DOMContentLoaded', () => jouerOuverture(), { once: true });
}
