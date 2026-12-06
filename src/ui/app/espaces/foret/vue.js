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
import { carteForet } from './carte.js';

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
  const chapeau = h('p', { class: 'chapeau' }, 'Ce que vous avez déjà appris, et seulement cela : chaque leçon terminée fait pousser un fruit sur l’arbre de son niveau. Les fils pleins relient les leçons proches par le sens ou l’usage ; les pointillés, celles qui partagent des kanji ou des mots. Rien ne fane, même après une pause.');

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
  const carte = carteForet(f, { choisir });
  cadre.append(carte.element);
  if (choisi) carte.centrer(choisi, false);
  const surligner = () => {
    const svg = cadre.querySelector('svg');
    if (!svg) return;
    if (choisi) svg.dataset.sel = String(choisi); else delete svg.dataset.sel;
    for (const a of svg.querySelectorAll('.f-noeud')) { if (Number(a.dataset.n) === choisi) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    const relies = new Set(choisi ? [...liensDe(choisi, f.liens), ...liensSensDe(choisi, f.sens)].map((x) => x.autre) : []);
    for (const a of svg.querySelectorAll('.f-noeud')) a.classList.toggle('relie', relies.has(Number(a.dataset.n)));
    for (const p of svg.querySelectorAll('.f-lien, .f-sens, .f-etiquette')) p.classList.toggle('actif', !!choisi && (Number(p.dataset.a) === choisi || Number(p.dataset.b) === choisi));
  };
  const remplirFiche = () => {
    const l = choisi ? parNumero.get(choisi) : null;
    if (!l) {
      fiche.replaceChildren(h('h2', { id: 'foret-fiche-t' }, 'Touchez un rameau'),
        h('p', {}, 'Chaque fruit est une leçon terminée ; ses feuilles, ses points de grammaire. Zoomez pour lire le nom des modules et la nature des liens, puis le résumé de chaque leçon. Touchez-en une pour revoir ce qu’elle contient, voir à quoi elle est reliée, et vous tester.'),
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
    surligner(); remplirFiche(); carte.centrer(n);
    if (deplacer) { const t = fiche.querySelector('#foret-fiche-t'); if (t) { if (etroit.matches) fiche.scrollIntoView({ block: 'start' }); t.focus({ preventScroll: !etroit.matches }); } }
  }
  surligner(); remplirFiche();

  const element = h('div', { class: 'vue vue-foret' }, enteteVue('森', h('h1', { tabindex: '-1' }, titre)), chapeau, formes, bilan,
    h('div', { class: 'foret-corps' }, cadre, fiche));
  return { titre, element, maj() {}, fin() { carte.fin(); } };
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
