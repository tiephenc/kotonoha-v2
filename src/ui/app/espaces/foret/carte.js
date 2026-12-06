// KOTONOHA 2 · la forêt, dessin : carte mentale en pixel art (même langage que la maison lofi de Détente : formes faites de
// rangées de « pixels », feuillage en couches, sol en collines, ciel et étoiles la nuit, signe de la saison), avec un zoom.
// Trois distances de lecture (zoom sémantique) :
//   - de loin : les arbres (un par niveau), les fruits (un par leçon terminée) et les fils entre leçons ;
//   - à mi-distance : les panneaux des modules et le type de chaque lien de sens ;
//   - de près : chaque fruit devient une petite fiche (titre, grammaire, mots clés) ; un toucher ouvre la fiche complète.
// Zoom : molette, pincement, boutons « + », « − », « Tout voir », touches + − 0 et flèches ; déplacement en faisant glisser.
// Couleurs : uniquement des jetons (palette active, jour, nuit, saisons) ; tout le texte utile est aussi dans la fiche et la
// synthèse (le dessin des fiches est aria-hidden ; chaque fruit est un lien nommé).
import { h, NB } from '../../dom.js';
import { etiquetteLecon } from '../../routeur.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { TYPES_SENS } from '../../../../core/foret.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, String(v));
  for (const c of enfants.flat()) if (c != null) el.append(c);
  return el;
};

// ——— Géométrie (unités du dessin). P : taille d'un « pixel » ; tout est aligné sur cette grille. ———
const P = 6;
const q = (v) => Math.round(v / P) * P;
const SX = 186, SY = 140, PAR_RANG = 3;          // pas entre leçons : une fiche (CARTE) tient dans chaque case
const CARTE = Object.freeze({ w: 168, h: 116 });
const FRUIT = Object.freeze({ w: 8 * P, h: 6 * P });
const DEPART = 120;                               // du tronc à la première leçon d'une branche
const ECART_MODULE = 84, SOL = 150, CIME = 110, ECART_ARBRES = 140;
/** Échelles (pixels d'écran par unité) où le dessin change de distance de lecture. */
export const DISTANCES = Object.freeze({ moyen: 0.62, pres: 1.15 });
const ZOOM_MAX = 2.6;

/** Petit générateur stable (le dessin d'un arbre ne change pas d'une visite à l'autre). */
const aleas = (graine) => { let x = (graine * 9301 + 49297) % 233280 || 1; return () => (x = (x * 16807) % 2147483647) / 2147483647; };

/** Place les leçons d'un arbre : branches alternées à gauche et à droite, chaque côté empile ses modules. */
function planArbre(arbre) {
  const demi = DEPART + (PAR_RANG - 1) * SX + CARTE.w / 2 + 40;
  const hauteurs = { [-1]: 0, [1]: 0 };
  const blocs = arbre.branches.map((b, i) => {
    const cote = i % 2 ? 1 : -1, rangs = Math.ceil(b.lecons.length / PAR_RANG);
    const bloc = { b, cote, rangs, base: hauteurs[cote] };
    hauteurs[cote] += rangs * SY + ECART_MODULE;
    return bloc;
  });
  const H = Math.max(hauteurs[-1], hauteurs[1]) + SOL + CIME, axe = demi, sol = H - SOL;
  const noeuds = [], branches = [];
  for (const bl of blocs) {
    const y0 = sol - 70 - bl.base;   // rang le plus bas de la branche
    const pts = bl.b.lecons.map((l, k) => {
      const rang = Math.floor(k / PAR_RANG), col = k % PAR_RANG;
      return { l, x: q(axe + bl.cote * (DEPART + col * SX)), y: q(y0 - rang * SY), rang, cote: bl.cote, module: bl.b.nom };
    });
    noeuds.push(...pts);
    branches.push({ ...bl, y0, pts });
  }
  const haut = Math.min(...noeuds.map((n) => n.y)) - 40;
  return { largeur: 2 * demi, H, axe, sol, haut, noeuds, branches };
}

/** Un « nuage » de pixels (feuillage) : rangées horizontales d'une ellipse aux bords irréguliers. */
function nuage(cx, cy, rx, ry, rnd, classe, ombre) {
  const g = [];
  for (let y = -ry; y <= ry; y += P) {
    const t = 1 - (y / ry) ** 2;
    if (t <= 0) continue;
    const w = rx * Math.sqrt(t) * (0.9 + rnd() * 0.2);
    g.push(s('rect', { class: y > ry * 0.45 && ombre ? `${classe} f-ombre` : classe, x: q(cx - w), y: q(cy + y), width: q(2 * w) || P, height: P }));
  }
  return g;
}

/** Arbre d'un niveau : sol, racines, tronc, branches (une par rang), feuillage par module, panneaux, plaque du niveau. */
function arbreSvg(arbre, d, ox) {
  const rnd = aleas(arbre.niveau.charCodeAt(1) * 31 + arbre.branches.length);
  const g = s('g', { class: 'f-arbre', transform: `translate(${ox} 0)` });
  const { axe, sol, haut } = d;
  // Feuillage (derrière tout) : un nuage par module, plus clair au sommet, ponctué de pixels de saison
  for (const br of d.branches) {
    const xs = br.pts.map((p) => p.x), ys = br.pts.map((p) => p.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + CARTE.w / 2 + 18, ry = (Math.max(...ys) - Math.min(...ys)) / 2 + CARTE.h / 2 + 12;
    g.append(...nuage(cx, cy, rx, ry, rnd, 'f-cime', true));
    for (let i = 0; i < Math.round((rx * ry) / 2600); i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
      g.append(s('rect', { class: i % 3 ? 'f-feuille-2' : 'f-fleur', x: q(cx + Math.cos(a) * r * rx * 0.92), y: q(cy + Math.sin(a) * r * ry * 0.88), width: P * (i % 4 ? 1 : 2), height: P }));
    }
  }
  // Racines et tronc (plus large en bas), écorce en pixels plus sombres
  for (const [dx, w] of [[-7, 3], [4, 3], [-11, 2], [9, 2]]) g.append(s('rect', { class: 'f-tronc', x: axe + dx * P, y: sol - P, width: w * P, height: 2 * P }));
  for (let y = sol; y > haut; y -= P) {
    const t = (sol - y) / Math.max(1, sol - haut), demiL = Math.max(2, Math.round(4.5 - t * 2.5));
    g.append(s('rect', { class: 'f-tronc', x: axe - demiL * P, y: y - P, width: 2 * demiL * P, height: P }));
    if ((Math.round(y / P) % 5) === 0) g.append(s('rect', { class: 'f-ecorce', x: axe + ((Math.round(y / P) % 2) ? -P : 0), y: y - P, width: P, height: P }));
  }
  // Branches : une par rang de leçons, en escalier de pixels depuis le tronc ; une brindille vers chaque fruit
  for (const br of d.branches) {
    const rangs = new Map();
    for (const p of br.pts) { if (!rangs.has(p.rang)) rangs.set(p.rang, []); rangs.get(p.rang).push(p); }
    for (const pts of rangs.values()) {
      const yb = pts[0].y + FRUIT.h / 2 + 3 * P, fin = pts[pts.length - 1].x + br.cote * 3 * P;
      const de = Math.min(axe, fin), a = Math.max(axe, fin), pas = 4 * P;
      for (let x = de; x < a; x += pas) {
        const t = Math.abs(x - axe) / Math.max(1, a - de), dy = q(t * 2 * P);
        g.append(s('rect', { class: 'f-branche', x, y: yb + 2 * P - dy, width: Math.min(pas, a - x), height: 2 * P }));
      }
      for (const p of pts) g.append(s('rect', { class: 'f-branche', x: p.x - P / 2, y: p.y + FRUIT.h / 2, width: P, height: 3 * P }));
    }
    // Panneau du module, au-dessus de son rang le plus haut, contre le tronc (mi-distance et de près) : il occupe l'écart
    // laissé entre deux modules, loin du sol et des fiches dessinées.
    const nom = br.b.nom || 'Module', larg = q(Math.min(380, 30 + `${nom} · ${br.b.lecons.length}/${br.b.total}`.length * 9.4));
    const haut = Math.min(...br.pts.map((p) => p.y));
    const px = br.cote < 0 ? axe - 3 * P - larg : axe + 3 * P, py = q(haut - CARTE.h / 2 - 8 * P);
    g.append(s('g', { class: 'f-panneau', 'aria-hidden': 'true' },
      s('rect', { class: 'f-panneau-pied', x: br.cote < 0 ? px + larg - 2 * P : px + P, y: py + 5 * P, width: P, height: 2 * P }),
      s('rect', { class: 'f-panneau-fond', x: px, y: py, width: larg, height: 5 * P }),
      s('text', { class: 'f-panneau-t', x: px + larg / 2, y: py + 2.5 * P, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, `${nom} · ${br.b.lecons.length}/${br.b.total}`)));
  }
  // Plaque du niveau, au pied de l'arbre (lisible de loin)
  const faites = arbre.branches.reduce((n, b) => n + b.lecons.length, 0);
  const texte = `${arbre.niveau} · ${faites} / ${arbre.total}`, lp = q(texte.length * 26 + 48);
  g.append(s('rect', { class: 'f-plaque', x: axe - lp / 2, y: sol + 7 * P, width: lp, height: 13 * P }),
    s('text', { class: 'f-niveau', x: axe, y: sol + 13.5 * P, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, texte));
  return g;
}

/** Sol commun (collines en pixels, touffes d'herbe), ciel (étoiles la nuit) et signes de la saison. */
function decor(largeur, H, sol) {
  const rnd = aleas(7), g = s('g', { class: 'f-decor', 'aria-hidden': 'true' });
  g.append(s('rect', { class: 'f-ciel', x: -400, y: -400, width: largeur + 800, height: H + 800 }));
  for (let i = 0; i < 90; i++) g.append(s('rect', { class: 'f-etoile', x: q(rnd() * largeur), y: q(rnd() * (sol * 0.7)), width: P, height: P }));
  for (let i = 0; i < 70; i++) g.append(s('rect', { class: 'f-saison', x: q(rnd() * largeur), y: q(rnd() * sol), width: P, height: P }));
  // Deux collines superposées, en marches de pixels
  for (const [classe, amp, dec, haut] of [['f-sol-2', 4, 0, 10], ['f-sol', 3, 1.7, 7]]) {
    for (let x = -120; x < largeur + 120; x += 2 * P) {
      const y = sol + q(Math.sin(x / 260 + dec) * amp * P) - haut * P + 14 * P;
      g.append(s('rect', { class: classe, x, y, width: 2 * P, height: H - y + 200 }));
    }
  }
  for (let i = 0; i < 60; i++) { const x = q(rnd() * largeur); g.append(s('rect', { class: 'f-herbe', x, y: sol + 4 * P + q(rnd() * 4 * P), width: P, height: 2 * P })); }
  return g;
}

/** Coupe un texte en lignes de `max` caractères au plus (`n` lignes, la dernière abrégée). */
function lignes(t, max, n) {
  const mots = String(t).split(/\s+/), out = [];
  let l = '';
  for (const m of mots) {
    if ((l ? `${l} ${m}` : m).length > max && l) { out.push(l); l = m; } else l = l ? `${l} ${m}` : m;
  }
  if (l) out.push(l);
  if (out.length > n) { out.length = n; out[n - 1] = `${out[n - 1].slice(0, max - 1)}…`; }
  return out.map((x) => (x.length > max ? `${x.slice(0, max - 1)}…` : x));
}

/** Fiche d'une leçon dessinée à la place du fruit, de près (aria-hidden : le même contenu est dans la fiche complète). */
function carteLecon(p) {
  const l = p.l, x0 = p.x - CARTE.w / 2, y0 = p.y - CARTE.h / 2;
  const g = s('g', { class: 'f-carte', 'aria-hidden': 'true' },
    s('rect', { class: 'f-carte-ombre', x: x0 + P, y: y0 + P, width: CARTE.w, height: CARTE.h }),
    s('rect', { class: 'f-carte-fond', x: x0, y: y0, width: CARTE.w, height: CARTE.h }),
    s('rect', { class: 'f-carte-bandeau', x: x0, y: y0, width: CARTE.w, height: 4 * P }),
    s('text', { class: 'f-carte-num', x: x0 + 8, y: y0 + 2 * P, 'dominant-baseline': 'central' }, `Leçon ${etiquetteLecon(l.numero)}`));
  let y = y0 + 4 * P + 15;
  for (const t of lignes(l.titre ?? '', 22, 2)) { g.append(s('text', { class: 'f-carte-titre', x: x0 + 8, y }, t)); y += 15; }
  y += 3;
  for (const gr of (l.grammaire ?? []).slice(0, 3)) {
    const m = sansFurigana(gr.motif ?? '');
    g.append(s('text', { class: 'f-carte-gram', x: x0 + 8, y, lang: 'ja' }, m.length > 13 ? `${m.slice(0, 12)}…` : m)); y += 15;
  }
  const mots = (l.vocabulaire ?? []).slice(0, 3).map((v) => v.mot).join('、');
  if (mots && y < y0 + CARTE.h - 6) g.append(s('text', { class: 'f-carte-mots', x: x0 + 8, y: Math.min(y, y0 + CARTE.h - 8), lang: 'ja' }, mots.length > 13 ? `${mots.slice(0, 12)}…` : mots));
  return g;
}

/** Fruit d'une leçon (de loin et à mi-distance) : pixels en forme de lanterne, feuilles = points de grammaire. */
function fruit(p) {
  const et = etiquetteLecon(p.l.numero), x0 = p.x - FRUIT.w / 2, y0 = p.y - FRUIT.h / 2;
  const n = Math.max(1, Math.min(4, (p.l.grammaire ?? []).length));
  const feuilles = Array.from({ length: n }, (_, i) => {
    const fx = x0 - 2 * P + (i % 2 ? FRUIT.w + 2 * P : 0), fy = y0 - P + Math.floor(i / 2) * 3 * P;
    return s('rect', { class: i % 2 ? 'f-feuille f-feuille-2' : 'f-feuille', x: fx, y: fy, width: 2 * P, height: P });
  });
  return s('g', { class: 'f-fruit-g', 'aria-hidden': 'true' }, ...feuilles,
    s('rect', { class: 'f-fruit', x: x0 + P, y: y0, width: FRUIT.w - 2 * P, height: FRUIT.h }),
    s('rect', { class: 'f-fruit', x: x0, y: y0 + P, width: FRUIT.w, height: FRUIT.h - 2 * P }),
    s('rect', { class: 'f-fruit-cap', x: x0 + 3 * P, y: y0 - P, width: 2 * P, height: P }),
    s('text', { class: et.length > 3 ? 'f-num f-num-long' : 'f-num', x: p.x, y: p.y + 1, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, et));
}

const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.mouvement === 'reduit';

/**
 * Carte de la forêt, avec son zoom.
 * @param {{arbres: any[], liens: any[], sens: any[], terminees: any[]}} f forêt (core/foret.js)
 * @param {{choisir: (n: number, deplacer: boolean) => void}} o
 * @returns {{element: HTMLElement, svg: SVGSVGElement, centrer: (n: number, anime?: boolean) => void, fin: () => void}}
 */
export function carteForet(f, { choisir }) {
  const plans = f.arbres.map(planArbre);
  const H = Math.max(...plans.map((d) => d.H)), pos = new Map(), groupes = [];
  let ox = 0;
  plans.forEach((d, i) => {
    const dy = H - d.H;
    const g = arbreSvg(f.arbres[i], d, ox);
    g.setAttribute('transform', `translate(${ox} ${dy})`);
    groupes.push(g);
    for (const p of d.noeuds) pos.set(p.l.numero, { ...p, x: p.x + ox, y: p.y + dy });
    ox += d.largeur + ECART_ARBRES;
  });
  const largeur = ox - ECART_ARBRES, sol = H - SOL;
  const pl = (n, mot, pluriel = `${mot}s`) => `${n}${NB}${n > 1 ? pluriel : mot}`;
  const svg = s('svg', { class: 'f-svg', role: 'group', 'aria-labelledby': 'foret-svg-t', 'data-zoom': 'loin' },
    s('title', { id: 'foret-svg-t' }, `Forêt des leçons terminées : ${pl(f.terminees.length, 'fruit')} ; ${pl(f.sens.length, 'lien')} de sens ou d’usage ; ${pl(f.liens.length, 'fil')} entre leçons qui partagent des kanji ou des mots.`),
    decor(largeur, H, sol), ...groupes);

  // Fils : pointillés (kanji et mots communs) au-dessus, pleins (sens et usage) arqués en dessous, avec leur type à mi-distance
  const fils = s('g', { class: 'f-fils', 'aria-hidden': 'true' }), etiquettes = s('g', { class: 'f-etiquettes', 'aria-hidden': 'true' });
  const courbe = (a, b, signe, k) => {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + signe * (30 + Math.hypot(b.x - a.x, b.y - a.y) * k);
    return { d: `M ${a.x} ${a.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x} ${b.y}`, x: mx, y: (a.y + b.y) / 4 + my / 2 };
  };
  for (const x of f.liens) {
    const a = pos.get(x.a), b = pos.get(x.b);
    if (a && b) fils.append(s('path', { class: 'f-lien', 'data-a': x.a, 'data-b': x.b, d: courbe(a, b, -1, 0.16).d }));
  }
  for (const x of f.sens) {
    const a = pos.get(x.a), b = pos.get(x.b);
    if (!a || !b) continue;
    const c = courbe(a, b, 1, 0.1), t = TYPES_SENS[x.type] ?? x.type, lt = q(t.length * 7.6 + 18);
    fils.append(s('path', { class: `f-sens f-sens-${x.type}`, 'data-a': x.a, 'data-b': x.b, d: c.d }));
    etiquettes.append(s('g', { class: 'f-etiquette', 'data-a': x.a, 'data-b': x.b },
      s('rect', { x: c.x - lt / 2, y: c.y - 2 * P, width: lt, height: 4 * P }),
      s('text', { x: c.x, y: c.y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, t)));
  }
  svg.append(fils, etiquettes);

  // Leçons : fruit de loin, fiche de près ; chacune est un lien nommé
  const lecons = s('g', { class: 'f-rameaux' });
  for (const p of pos.values()) {
    // Nom du lien : <title> (et non aria-label), car de près la fiche dessinée montre plus de texte que le nom.
    const a = s('a', { class: 'f-noeud', href: `#/foret/${p.l.numero}`, 'data-n': p.l.numero },
      s('title', {}, `Leçon ${etiquetteLecon(p.l.numero)} · ${p.l.titre}, ${p.l.niveau}`),
      s('rect', { class: 'f-zone', x: p.x - CARTE.w / 2, y: p.y - CARTE.h / 2, width: CARTE.w, height: CARTE.h }),
      fruit(p), carteLecon(p));
    a.addEventListener('click', (e) => { e.preventDefault(); if (glisse) return; choisir(p.l.numero, true); });
    a.addEventListener('focus', () => voir(p));
    lecons.append(a);
  }
  svg.append(lecons);

  // ——— Zoom et déplacement ———
  const cadre = h('div', { class: 'f-cadre', tabindex: '0', 'aria-label': 'Carte de la forêt : touches plus et moins pour zoomer, 0 pour tout voir, flèches pour se déplacer', 'aria-describedby': 'f-aide' });
  cadre.append(svg);
  const bouton = (texte, nom, action) => { const b = h('button', { type: 'button', class: 'btn btn-secondaire f-zoom-b', ...(nom === texte ? {} : { 'aria-label': nom }), title: nom }, texte); b.addEventListener('click', action); return b; };
  const etat = h('span', { class: 'f-zoom-etat', 'aria-live': 'polite' });
  const outils = h('div', { class: 'f-outils', role: 'toolbar', 'aria-label': 'Zoom de la carte' },
    bouton('+', 'Zoom avant', () => zoomer(1.5)), bouton('−', 'Zoom arrière', () => zoomer(1 / 1.5)), bouton('Tout voir', 'Tout voir', () => toutVoir(true)), etat);
  const aide = h('p', { class: 'aide-courte f-aide', id: 'f-aide' }, 'Molette, pincement ou boutons pour zoomer ; faites glisser pour vous déplacer. De près, chaque leçon montre sa grammaire et ses mots.');
  const element = h('div', { class: 'f-carte-zone' }, outils, cadre, aide);

  const MONDE = { x: -60, y: 0, w: largeur + 120, h: H + 40 };
  // Le cadre prend la forme de la forêt (entre 380 px et 68 % de l'écran) : de loin, peu de ciel vide.
  cadre.style.setProperty('--f-ratio', (MONDE.w / MONDE.h).toFixed(3));
  let vue = { cx: MONDE.x + MONDE.w / 2, cy: MONDE.y + MONDE.h / 2, s: 0.3 }, taille = { w: 0, h: 0 }, glisse = false, anim = 0;
  const echelleMin = () => (taille.w ? Math.min(taille.w / MONDE.w, taille.h / MONDE.h) * 0.92 : 0.1);
  const borner = (v) => {
    const sc = Math.max(echelleMin(), Math.min(ZOOM_MAX, v.s)), w = taille.w / sc, hh = taille.h / sc;
    const cx = w >= MONDE.w ? MONDE.x + MONDE.w / 2 : Math.max(MONDE.x + w / 2, Math.min(MONDE.x + MONDE.w - w / 2, v.cx));
    const cy = hh >= MONDE.h ? MONDE.y + MONDE.h / 2 : Math.max(MONDE.y + hh / 2, Math.min(MONDE.y + MONDE.h - hh / 2, v.cy));
    return { cx, cy, s: sc };
  };
  const appliquer = () => {
    if (!taille.w) return;
    vue = borner(vue);
    const w = taille.w / vue.s, hh = taille.h / vue.s;
    svg.setAttribute('viewBox', `${(vue.cx - w / 2).toFixed(1)} ${(vue.cy - hh / 2).toFixed(1)} ${w.toFixed(1)} ${hh.toFixed(1)}`);
    const z = vue.s >= DISTANCES.pres ? 'pres' : vue.s >= DISTANCES.moyen ? 'moyen' : 'loin';
    if (svg.dataset.zoom !== z) { svg.dataset.zoom = z; etat.textContent = { loin: 'Vue d’ensemble', moyen: 'Modules et liens', pres: 'Détail des leçons' }[z]; }
  };
  const aller = (cible, anime) => {
    cancelAnimationFrame(anim);
    const fin = borner(cible);
    if (!anime || reduit() || !taille.w) { vue = fin; appliquer(); return; }
    const debut = { ...vue }, t0 = performance.now(), D = 320;
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / D), e = 1 - (1 - k) ** 3;
      vue = { cx: debut.cx + (fin.cx - debut.cx) * e, cy: debut.cy + (fin.cy - debut.cy) * e, s: debut.s * (fin.s / debut.s) ** e };
      appliquer();
      if (k < 1) anim = requestAnimationFrame(pas);
    };
    anim = requestAnimationFrame(pas);
  };
  const zoomer = (k, px = taille.w / 2, py = taille.h / 2, anime = true) => {
    const wx = vue.cx + (px - taille.w / 2) / vue.s, wy = vue.cy + (py - taille.h / 2) / vue.s, sc = vue.s * k;
    aller({ s: sc, cx: wx - (px - taille.w / 2) / sc, cy: wy - (py - taille.h / 2) / sc }, anime);
  };
  const toutVoir = (anime) => aller({ cx: MONDE.x + MONDE.w / 2, cy: MONDE.y + MONDE.h / 2, s: 0 }, anime);
  /** Amène une leçon au centre, de près (sa fiche dessinée est lisible). */
  const centrer = (n, anime = true) => { const p = pos.get(n); if (p) aller({ cx: p.x, cy: p.y, s: Math.max(vue.s, DISTANCES.pres * 1.12) }, anime); };
  /** Leçon atteinte au clavier : la garder dans le champ. */
  const voir = (p) => {
    if (!taille.w) return;
    const w = taille.w / vue.s, hh = taille.h / vue.s;
    if (Math.abs(p.x - vue.cx) > w / 2 - 40 || Math.abs(p.y - vue.cy) > hh / 2 - 40) aller({ ...vue, cx: p.x, cy: p.y }, true);
  };

  // Molette (zoom autour du pointeur), glisser (un doigt ou la souris), pincer (deux doigts)
  const local = (e) => { const r = cadre.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cadre.addEventListener('wheel', (e) => { e.preventDefault(); const [x, y] = local(e); zoomer(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016)), x, y, false); }, { passive: false });
  // Un glisser qui part d'une leçon déplace la carte : pas de glisser-déposer natif du lien (il annulerait le pointeur).
  cadre.addEventListener('dragstart', (e) => e.preventDefault());
  const pointeurs = new Map();
  let depart = null;
  cadre.addEventListener('pointerdown', (e) => {
    pointeurs.set(e.pointerId, local(e));
    glisse = false;
    depart = { vue: { ...vue }, pts: new Map(pointeurs) };
  });
  cadre.addEventListener('pointermove', (e) => {
    if (!pointeurs.has(e.pointerId) || !depart) return;
    pointeurs.set(e.pointerId, local(e));
    const ids = [...pointeurs.keys()];
    if (ids.length === 1) {
      const [x0, y0] = depart.pts.get(ids[0]) ?? local(e), [x, y] = pointeurs.get(ids[0]);
      if (!glisse && Math.hypot(x - x0, y - y0) < 6) return;
      if (!glisse) { glisse = true; try { cadre.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } }
      cancelAnimationFrame(anim);
      vue = { ...depart.vue, cx: depart.vue.cx - (x - x0) / depart.vue.s, cy: depart.vue.cy - (y - y0) / depart.vue.s };
      appliquer();
    } else if (ids.length === 2 && depart.pts.size === 2) {
      const [a0, b0] = ids.map((i) => depart.pts.get(i)), [a, b] = ids.map((i) => pointeurs.get(i));
      if (!a0 || !b0) return;
      glisse = true;
      const k = Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, Math.hypot(b0[0] - a0[0], b0[1] - a0[1]));
      const m0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], sc = depart.vue.s * k;
      const wx = depart.vue.cx + (m0[0] - taille.w / 2) / depart.vue.s, wy = depart.vue.cy + (m0[1] - taille.h / 2) / depart.vue.s;
      vue = { s: sc, cx: wx - (m[0] - taille.w / 2) / sc, cy: wy - (m[1] - taille.h / 2) / sc };
      appliquer();
    }
  });
  const relacher = (e) => {
    pointeurs.delete(e.pointerId);
    depart = pointeurs.size ? { vue: { ...vue }, pts: new Map(pointeurs) } : null;
    if (glisse) setTimeout(() => { glisse = false; }, 0); // le clic qui suit un glissement ne choisit rien
  };
  cadre.addEventListener('pointerup', relacher);
  cadre.addEventListener('pointercancel', relacher);
  cadre.addEventListener('keydown', (e) => {
    const pas = 120 / vue.s, act = { '+': () => zoomer(1.4), '=': () => zoomer(1.4), '-': () => zoomer(1 / 1.4), '0': () => toutVoir(true),
      ArrowLeft: () => aller({ ...vue, cx: vue.cx - pas }, true), ArrowRight: () => aller({ ...vue, cx: vue.cx + pas }, true),
      ArrowUp: () => aller({ ...vue, cy: vue.cy - pas }, true), ArrowDown: () => aller({ ...vue, cy: vue.cy + pas }, true) }[e.key];
    if (act && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); act(); }
  });

  /** Vue de départ : toute la forêt ; sur un cadre étroit (téléphone), où elle ne serait qu'un trait, toute sa hauteur,
   *  centrée sur le premier arbre (« Tout voir » montre toujours l'ensemble). */
  const vueDepart = () => {
    const tout = Math.min(taille.w / MONDE.w, taille.h / MONDE.h);
    if (MONDE.h * tout >= taille.h * 0.6) { toutVoir(false); return; }
    aller({ cx: plans[0].axe, cy: MONDE.y + MONDE.h / 2, s: (taille.h / MONDE.h) * 0.96 }, false);
  };
  // Taille du cadre : la première mesure cadre toute la forêt (ou la leçon demandée), les suivantes gardent le centre
  let premier = true, aCentrer = null;
  const mesurer = () => {
    const r = cadre.getBoundingClientRect();
    if (!r.width || !r.height) return;
    taille = { w: r.width, h: r.height };
    if (premier) { premier = false; vueDepart(); if (aCentrer) centrer(aCentrer, false); } else appliquer();
  };
  const obs = typeof ResizeObserver === 'function' ? new ResizeObserver(mesurer) : null;
  obs?.observe(cadre);
  return {
    element, svg,
    centrer: (n, anime = true) => { if (premier) aCentrer = n; else centrer(n, anime); },
    fin: () => { obs?.disconnect(); cancelAnimationFrame(anim); },
  };
}
