// KOTONOHA 2 · la forêt (#/foret, #/foret/12, #/foret/synthese) : carte mentale des leçons terminées, et d'elles seules.
// Deux formes : la forêt (un arbre par niveau, une branche par module, un rameau par leçon, des fils entre leçons qui partagent
// des kanji ou des mots) et la synthèse (la même chose en liste, lisible au lecteur d'écran). Toucher un rameau ouvre la fiche
// de la leçon : ce qui a été appris, les leçons reliées et pourquoi, et une série pour se tester. Calcul : core/foret.js.
import { h, NB, jaFurigana } from '../../dom.js';
import { lien } from '../../composants-app.js';
import { foretDe, liensDe, liensSensDe, bilanForet, TYPES_SENS } from '../../../../core/foret.js';
import { poolComplet } from '../../../../core/exercices.js';
import { sectionExercices } from '../../vue-exercices.js';
import { NIVEAUX_OUVERTS, etiquetteLecon } from '../../routeur.js';
import { enteteVue } from '../../art/ornements.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, String(v));
  for (const c of enfants.flat()) if (c != null) el.append(c);
  return el;
};
const pl = (n, mot, pluriel = `${mot}s`) => `${n}${NB}${n > 1 ? pluriel : mot}`;
const titreLecon = (l) => `Leçon ${etiquetteLecon(l.numero)} · ${l.titre}`;
const hashLecon = (n) => `#/foret/${n}`;

// ——— Géométrie d'un arbre (coordonnées locales). Deux gabarits : large (quatre rameaux par rang) et étroit (deux par rang,
// pour que chaque rameau reste assez grand à toucher sur téléphone). Les rangs impairs sont décalés : rien ne se chevauche.
const GABARITS = Object.freeze({
  large: Object.freeze({ LARGEUR: 520, PAR_RANG: 4, PAS_X: 52, DEBUT: 80 }),
  etroit: Object.freeze({ LARGEUR: 300, PAR_RANG: 2, PAS_X: 50, DEBUT: 58 }),
});
const PAS_RANG = 60, SOL = 74, CIME = 56, MARGE = 34;
let G = GABARITS.large, LARGEUR = G.LARGEUR, AXE = LARGEUR / 2;
const gabarit = (g) => { G = g; LARGEUR = g.LARGEUR; AXE = LARGEUR / 2; };

function dessinArbre(arbre) {
  const hauteurs = arbre.branches.map((b) => 58 + (Math.ceil(b.lecons.length / G.PAR_RANG) - 1) * PAS_RANG);
  const H = SOL + hauteurs.reduce((a, b) => a + b, 0) + CIME;
  const noeuds = [], branches = [];
  let y = H - SOL - 18;
  arbre.branches.forEach((b, i) => {
    const cote = i % 2 ? 1 : -1, pts = [];
    b.lecons.forEach((l, k) => {
      const rang = Math.floor(k / G.PAR_RANG), col = k % G.PAR_RANG, decale = rang % 2 ? G.PAS_X / 2 : 0;
      pts.push({ l, x: AXE + cote * (G.DEBUT + decale + col * G.PAS_X), y: y - 14 - col * 8 - rang * PAS_RANG, rang });
    });
    branches.push({ b, cote, y, pts });
    noeuds.push(...pts);
    y -= hauteurs[i];
  });
  return { H, noeuds, branches, haut: y + 20 };
}

function arbreSvg(arbre, d, ox, oy) {
  const g = s('g', { class: 'f-arbre', transform: `translate(${ox} ${oy})` });
  // Sol et tronc
  g.append(s('path', { class: 'f-sol', d: `M 30 ${d.H - SOL + 26} Q ${AXE} ${d.H - SOL - 4} ${LARGEUR - 30} ${d.H - SOL + 26} Z` }),
    s('path', { class: 'f-tronc', d: `M ${AXE - 9} ${d.H - SOL + 18} C ${AXE - 5} ${d.H - SOL - 40}, ${AXE - 3} ${d.haut + 40}, ${AXE} ${d.haut} C ${AXE + 3} ${d.haut + 40}, ${AXE + 5} ${d.H - SOL - 40}, ${AXE + 9} ${d.H - SOL + 18} Z` }));
  // Feuillage doux derrière chaque branche, puis la branche (un trait par rang de rameaux)
  for (const br of d.branches) {
    const xs = br.pts.map((p) => p.x), ys = br.pts.map((p) => p.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    g.append(s('ellipse', { class: 'f-cime', cx, cy, rx: (Math.max(...xs) - Math.min(...xs)) / 2 + 46, ry: (Math.max(...ys) - Math.min(...ys)) / 2 + 34 }));
  }
  for (const br of d.branches) {
    const rangs = new Map();
    for (const p of br.pts) { if (!rangs.has(p.rang)) rangs.set(p.rang, []); rangs.get(p.rang).push(p); }
    for (const [rang, pts] of rangs) {
      const fin = pts[pts.length - 1], y0 = br.y - rang * PAS_RANG;
      g.append(s('path', { class: 'f-branche', d: `M ${AXE} ${y0} Q ${AXE + br.cote * 40} ${y0 - 6} ${fin.x + br.cote * 16} ${fin.y - 4}` }));
    }
  }
  // Étiquette du niveau, sous l'arbre
  const faites = arbre.branches.reduce((a, b) => a + b.lecons.length, 0);
  g.append(s('text', { class: 'f-niveau', x: AXE, y: d.H - 22, 'text-anchor': 'middle' }, `${arbre.niveau} · ${faites} / ${arbre.total}`));
  return g;
}

function feuilles(p) {
  const n = Math.max(1, Math.min(4, (p.l.grammaire ?? []).length));
  return Array.from({ length: n }, (_, i) => {
    const a = (-150 + i * (120 / Math.max(1, n - 1 || 1))) * Math.PI / 180;
    const x = p.x + Math.cos(a) * 27, y = p.y + Math.sin(a) * 27;
    return s('ellipse', { class: i % 2 ? 'f-feuille f-feuille-2' : 'f-feuille', cx: x.toFixed(1), cy: y.toFixed(1), rx: 9, ry: 4.5, transform: `rotate(${((a * 180) / Math.PI + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})` });
  });
}

/** La forêt entière : arbres en grille (trois par rang sur grand écran, un sur téléphone), fils, rameaux cliquables. */
function foretSvg(f, colonnes, choisir) {
  gabarit(colonnes === 1 && matchMedia('(max-width: 760px)').matches ? GABARITS.etroit : GABARITS.large);
  const dessins = f.arbres.map(dessinArbre), ECART = 40;
  const lignes = [];
  for (let i = 0; i < dessins.length; i += colonnes) lignes.push(dessins.slice(i, i + colonnes));
  const larg = Math.min(colonnes, dessins.length) * LARGEUR + (Math.min(colonnes, dessins.length) - 1) * ECART;
  const pos = new Map(), groupes = [];
  let oy = 0;
  lignes.forEach((ligne, r) => {
    const haut = Math.max(...ligne.map((d) => d.H));
    ligne.forEach((d, c) => {
      const i = r * colonnes + c, ox = c * (LARGEUR + ECART) + (larg - ligne.length * LARGEUR - (ligne.length - 1) * ECART) / 2, dy = oy + haut - d.H;
      groupes.push(arbreSvg(f.arbres[i], d, ox, dy));
      for (const p of d.noeuds) pos.set(p.l.numero, { ...p, x: p.x + ox, y: p.y + dy });
    });
    oy += haut + ECART;
  });
  const H = oy - ECART;
  const svg = s('svg', { class: 'f-svg', viewBox: `${-MARGE} ${-MARGE / 2} ${larg + 2 * MARGE} ${H + MARGE}`, role: 'group', 'aria-labelledby': 'foret-svg-t' },
    s('title', { id: 'foret-svg-t' }, `Forêt des leçons terminées : ${pl(f.terminees.length, 'rameau')} ; ${pl(f.sens.length, 'lien')} de sens ou d’usage ; ${pl(f.liens.length, 'fil')} entre leçons qui partagent des kanji ou des mots.`));
  svg.append(...groupes);
  // Fils entre leçons reliées
  const fils = s('g', { class: 'f-fils', 'aria-hidden': 'true' });
  for (const x of f.liens) {
    const a = pos.get(x.a), b = pos.get(x.b);
    if (!a || !b) continue;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 30 - Math.hypot(b.x - a.x, b.y - a.y) * 0.18;
    fils.append(s('path', { class: 'f-lien', 'data-a': x.a, 'data-b': x.b, d: `M ${a.x} ${a.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x} ${b.y}` }));
  }
  // Liens de sens et d’usage (table relue) : fils pleins, arqués sous les fils de kanji et de mots
  for (const x of f.sens) {
    const a = pos.get(x.a), b = pos.get(x.b);
    if (!a || !b) continue;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 24 + Math.hypot(b.x - a.x, b.y - a.y) * 0.12;
    fils.append(s('path', { class: `f-sens f-sens-${x.type}`, 'data-a': x.a, 'data-b': x.b, d: `M ${a.x} ${a.y} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x} ${b.y}` }));
  }
  svg.append(fils);
  // Rameaux : feuilles (une par point de grammaire, quatre au plus) et nœud cliquable
  const rameaux = s('g', { class: 'f-rameaux' });
  for (const p of pos.values()) {
    const et = etiquetteLecon(p.l.numero);
    const a = s('a', { class: 'f-noeud', href: hashLecon(p.l.numero), 'data-n': p.l.numero, 'aria-label': `${titreLecon(p.l)}, ${p.l.niveau}` },
      s('g', { 'aria-hidden': 'true' }, ...feuilles(p),
        s('circle', { class: 'f-zone', cx: p.x, cy: p.y, r: 24 }),
        s('circle', { class: 'f-fruit', cx: p.x, cy: p.y, r: 19 }),
        s('text', { class: et.length > 3 ? 'f-num f-num-long' : 'f-num', x: p.x, y: p.y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, et)));
    a.addEventListener('click', (e) => { e.preventDefault(); choisir(p.l.numero, true); });
    rameaux.append(a);
  }
  svg.append(rameaux);
  return svg;
}

/** Raison d'un lien, en clair. */
function raison(x) {
  const parts = [];
  if (x.kanji.length) parts.push([`${pl(x.kanji.length, 'kanji', 'kanji')} en commun${NB}: `, h('span', { lang: 'ja' }, x.kanji.slice(0, 6).join('・'))]);
  if (x.mots.length) parts.push([`${pl(x.mots.length, 'mot')} en commun${NB}: `, h('span', { lang: 'ja' }, x.mots.slice(0, 4).join('、'))]);
  return parts.flatMap((p, i) => (i ? [' ; ', ...p] : p));
}

/** Liens de sens d'une leçon : type, leçon reliée (lien) et raison. `aller` : choisir la leçon sans quitter la forêt. */
function listeSens(ls, parNumero, aller = null) {
  return h('ul', { class: 'foret-liens foret-liens-sens' }, ...ls.map((x) => {
    const a = lien(hashLecon(x.autre), titreLecon(parNumero.get(x.autre)));
    if (aller) a.addEventListener('click', (e) => { e.preventDefault(); aller(x.autre); });
    return h('li', {}, h('span', { class: `foret-type foret-type-${x.type}` }, TYPES_SENS[x.type] ?? x.type), ' ', a, h('br'), h('span', { class: 'foret-raison' }, x.raison));
  }));
}

/** Contenu appris d'une leçon (grammaire, mots clés, kanji), partagé par la fiche et la synthèse. */
function appris(l, niveauTitre = 'h3') {
  const voc = (l.vocabulaire ?? []).slice(0, 8);
  return [
    h(niveauTitre, {}, 'Grammaire'),
    l.grammaire.length ? h('ul', { class: 'foret-gram' }, ...l.grammaire.map((g) => h('li', {}, jaFurigana(g.motif), g.sens ? ` : ${g.sens}` : ''))) : h('p', { class: 'aide-courte' }, 'Pas de point de grammaire dans cette leçon.'),
    voc.length ? [h(niveauTitre, {}, 'Mots clés'), h('ul', { class: 'foret-mots' }, ...voc.map((v) => h('li', {}, h('span', { lang: 'ja', class: 'foret-mot' }, v.mot),
      v.lecture && v.lecture !== v.mot ? h('span', { lang: 'ja', class: 'foret-lecture' }, ` ${v.lecture}`) : null, v.sens ? ` · ${v.sens}` : '')))] : null,
    l.kanji.length ? [h(niveauTitre, {}, 'Kanji'), h('ul', { class: 'foret-kanji' }, ...l.kanji.map((k) => h('li', {}, h('span', { lang: 'ja', class: 'foret-k' }, k.caractere), k.sens ? ` ${k.sens}` : '')))] : null,
  ];
}

function vueAvec(ctx, r, table) {
  const arg = r?.args?.[0] ?? '';
  const synthese = arg === 'synthese';
  const choisi0 = /^\d+$/.test(arg) ? Number(arg) : null;
  const lecons = ctx.cat.lecons().filter((l) => NIVEAUX_OUVERTS.includes(l.niveau));
  const f = foretDe(lecons, ctx.prefs(), NIVEAUX_OUVERTS, ctx.modules ?? [], table);
  const parNumero = new Map(f.terminees.map((l) => [l.numero, l]));
  const b = bilanForet(f.terminees);
  const titre = 'La forêt';

  const formes = h('nav', { class: 'foret-formes', 'aria-label': 'Forme de la carte' },
    h('a', { href: '#/foret', class: 'btn btn-secondaire', ...(synthese ? {} : { 'aria-current': 'page' }) }, '森 Forêt'),
    h('a', { href: '#/foret/synthese', class: 'btn btn-secondaire', ...(synthese ? { 'aria-current': 'page' } : {}) }, '覧 Synthèse'));
  const bilan = h('ul', { class: 'foret-bilan', 'aria-label': 'Ce que vous avez appris' },
    ...[[b.lecons, 'leçon terminée', 'leçons terminées'], [b.grammaire, 'point de grammaire', 'points de grammaire'], [b.mots, 'mot', 'mots'], [b.kanji, 'kanji', 'kanji']]
      .map(([n, un, plusieurs]) => h('li', {}, h('b', {}, String(n)), ` ${n > 1 ? plusieurs : un}`)));
  const chapeau = h('p', { class: 'chapeau' }, 'Ce que vous avez déjà appris, et seulement cela : chaque leçon terminée fait pousser un rameau sur l’arbre de son niveau. Les fils pleins relient les leçons proches par le sens ou l’usage ; les pointillés, celles qui partagent des kanji ou des mots. Rien ne fane, même après une pause.');

  if (!f.terminees.length) {
    const pousse = s('svg', { class: 'f-pousse', viewBox: '0 0 120 90', 'aria-hidden': 'true' },
      s('path', { class: 'f-sol', d: 'M 10 80 Q 60 62 110 80 Z' }), s('path', { class: 'f-branche', d: 'M 60 74 C 60 60, 58 50, 60 38' }),
      s('ellipse', { class: 'f-feuille', cx: 49, cy: 42, rx: 12, ry: 6, transform: 'rotate(-30 49 42)' }), s('ellipse', { class: 'f-feuille f-feuille-2', cx: 71, cy: 36, rx: 12, ry: 6, transform: 'rotate(25 71 36)' }));
    const element = h('div', { class: 'vue vue-foret' }, enteteVue('森', h('h1', { tabindex: '-1' }, titre)), chapeau,
      h('section', { class: 'carte foret-vide' }, pousse, h('p', {}, 'Votre forêt n’a pas encore d’arbre. Terminez une première leçon : elle y plantera son rameau.'),
        lien('#/parcours', 'Aller au parcours', 'btn btn-principal')));
    return { titre, element, maj() {} };
  }

  if (synthese) {
    const corps = h('div', { class: 'foret-synthese' }, ...f.arbres.map((a) => h('section', { class: 'foret-niveau', 'aria-labelledby': `fs-${a.niveau}` },
      h('h2', { id: `fs-${a.niveau}` }, `Niveau ${a.niveau}`, h('span', { class: 'foret-compte' }, ` · ${a.branches.reduce((t, x) => t + x.lecons.length, 0)} sur ${a.total}`)),
      ...a.branches.map((br) => h('div', { class: 'foret-module' }, h('h3', {}, br.nom, h('span', { class: 'foret-compte' }, ` · ${br.lecons.length} sur ${br.total}`)),
        ...br.lecons.map((l) => {
          const ls = liensDe(l.numero, f.liens), sens = liensSensDe(l.numero, f.sens);
          return h('details', { class: 'foret-lecon' }, h('summary', {}, h('span', { class: 'foret-lecon-t' }, titreLecon(l)), h('span', { class: 'aide-courte' }, ` · ${pl(l.grammaire.length, 'point')} de grammaire`)),
            h('div', { class: 'foret-lecon-corps' }, ...appris(l, 'h4').flat(),
              sens.length ? [h('h4', {}, 'Liens de sens et d’usage'), listeSens(sens, parNumero)] : null,
              ls.length ? [h('h4', {}, 'Kanji et mots en commun'), h('ul', {}, ...ls.map((x) => h('li', {}, lien(hashLecon(x.autre), titreLecon(parNumero.get(x.autre))), ' · ', ...raison(x))))] : null,
              h('p', {}, lien(hashLecon(l.numero), 'Voir dans la forêt et se tester'))));
        }))))));
    const element = h('div', { class: 'vue vue-foret' }, enteteVue('森', h('h1', { tabindex: '-1' }, titre)), chapeau, formes, bilan, corps);
    return { titre, element, maj() {} };
  }

  // Forme « forêt » : dessin et fiche de la leçon choisie
  const fiche = h('section', { class: 'carte foret-fiche', id: 'foret-fiche', 'aria-live': 'polite', 'aria-labelledby': 'foret-fiche-t' });
  const cadre = h('div', { class: 'foret-dessin' });
  const etroit = matchMedia('(max-width: 760px)');
  let choisi = choisi0 && parNumero.has(choisi0) ? choisi0 : null;

  const dessiner = () => {
    const svg = foretSvg(f, etroit.matches ? 1 : Math.min(3, f.arbres.length), choisir);
    cadre.replaceChildren(svg);
    surligner();
  };
  const surligner = () => {
    const svg = cadre.querySelector('svg');
    if (!svg) return;
    if (choisi) svg.dataset.sel = String(choisi); else delete svg.dataset.sel;
    for (const a of svg.querySelectorAll('.f-noeud')) { if (Number(a.dataset.n) === choisi) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    const relies = new Set(choisi ? [...liensDe(choisi, f.liens), ...liensSensDe(choisi, f.sens)].map((x) => x.autre) : []);
    for (const a of svg.querySelectorAll('.f-noeud')) a.classList.toggle('relie', relies.has(Number(a.dataset.n)));
    for (const p of svg.querySelectorAll('.f-lien, .f-sens')) p.classList.toggle('actif', !!choisi && (Number(p.dataset.a) === choisi || Number(p.dataset.b) === choisi));
  };
  const remplirFiche = () => {
    const l = choisi ? parNumero.get(choisi) : null;
    if (!l) {
      fiche.replaceChildren(h('h2', { id: 'foret-fiche-t' }, 'Touchez un rameau'),
        h('p', {}, 'Chaque rond est une leçon terminée ; ses feuilles, ses points de grammaire. Touchez-en un pour revoir ce qu’il contient, voir à quoi il est relié, et vous tester.'),
        h('p', { class: 'aide-courte' }, `Fils pleins : liens de sens et d’usage, rédigés et relus. Pointillés : au plus trois leçons par leçon qui partagent des kanji ou des mots. La `, lien('#/foret/synthese', 'synthèse'), ' présente la même forêt en liste.'));
      return;
    }
    const ls = liensDe(l.numero, f.liens), sens = liensSensDe(l.numero, f.sens);
    const tester = h('div', { class: 'foret-test' });
    const bTester = h('button', { type: 'button', class: 'btn btn-principal' }, 'Me tester sur cette leçon');
    bTester.addEventListener('click', () => {
      const pool = ctx.itemsExercices ? ctx.itemsExercices(l) : poolComplet(l);
      tester.replaceChildren(h('h3', {}, 'Me tester'), sectionExercices(ctx, l, pool, { prefixe: `foret-${l.numero}` }).element);
      bTester.remove();
    });
    fiche.replaceChildren(
      h('p', { class: 'etiquette' }, `${l.niveau} · ${f.arbres.find((a) => a.niveau === l.niveau)?.branches.find((x) => x.module === l.module)?.nom ?? ''}`),
      h('h2', { id: 'foret-fiche-t', tabindex: '-1' }, titreLecon(l)),
      ...appris(l).flat().filter(Boolean),
      ...(sens.length ? [h('h3', {}, 'Liens de sens et d’usage'), listeSens(sens, parNumero, (n) => choisir(n, true))] : []),
      h('h3', {}, 'Kanji et mots en commun'),
      ls.length ? h('ul', { class: 'foret-liens' }, ...ls.map((x) => {
        const autre = parNumero.get(x.autre);
        const a = lien(hashLecon(x.autre), titreLecon(autre));
        a.addEventListener('click', (e) => { e.preventDefault(); choisir(x.autre, true); });
        return h('li', {}, a, h('br'), h('span', { class: 'aide-courte' }, ...raison(x)));
      })) : h('p', { class: 'aide-courte' }, 'Aucune autre leçon terminée ne partage encore ses kanji ou ses mots.'),
      h('div', { class: 'barre-actions' }, bTester, lien(`#/lecon/${l.numero}`, `Relire la leçon ${etiquetteLecon(l.numero)}`, 'btn btn-secondaire')),
      tester);
  };
  function choisir(n, deplacer) {
    choisi = n;
    try { history.replaceState(null, '', hashLecon(n)); } catch { /* adresse inchangée */ }
    surligner(); remplirFiche();
    if (deplacer) { const t = fiche.querySelector('#foret-fiche-t'); if (t) { if (etroit.matches) fiche.scrollIntoView({ block: 'start' }); t.focus({ preventScroll: !etroit.matches }); } }
  }
  const surChangement = () => dessiner();
  etroit.addEventListener('change', surChangement);
  dessiner(); remplirFiche();

  const element = h('div', { class: 'vue vue-foret' }, enteteVue('森', h('h1', { tabindex: '-1' }, titre)), chapeau, formes, bilan,
    h('div', { class: 'foret-corps' }, cadre, fiche));
  return { titre, element, maj() {}, fin() { etroit.removeEventListener('change', surChangement); } };
}

// ——— Table des liens de sens et d’usage : chargée une fois ; la forêt s’affiche aussitôt, puis se redessine avec les liens ———
const ADRESSE_LIENS = new URL('../../../../../donnees/liens-lecons/liens.json', import.meta.url).href;
let TABLE = null, chargement = null;
const chargerTable = () => (chargement ??= fetch(ADRESSE_LIENS).then((r) => (r.ok ? r.json() : { liens: [] }))
  .then((j) => { TABLE = Array.isArray(j?.liens) ? j.liens : []; }, () => { TABLE = []; }));

export function vue(ctx, r) {
  if (TABLE) return vueAvec(ctx, r, TABLE);
  let courant = vueAvec(ctx, r, []);
  const element = courant.element;
  chargerTable().then(() => {
    if (!element.isConnected || !TABLE.length) return;
    // La leçon choisie entre-temps est dans l’adresse (history.replaceState) : on la garde.
    const args = location.hash.replace(/^#\/?/, '').split('/').slice(1);
    const suivant = vueAvec(ctx, { ...r, args }, TABLE);
    courant.fin?.();
    courant = suivant;
    element.replaceChildren(...suivant.element.childNodes);
  });
  return { titre: courant.titre, element, maj() {}, fin() { courant.fin?.(); } };
}
