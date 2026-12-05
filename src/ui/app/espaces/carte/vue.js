// KOTONOHA 2 · carte du parcours (#/carte et #/carte/12), reprise de la V1 (app/carte.js). Vue d'ensemble : niveaux, modules,
// leçons colorées par avancement (l'état se lit aussi par un signe et par le texte, jamais par la couleur seule). Vue d'une leçon :
// avant / après (prérequis), grammaire, kanji, kanji partagés. Une version texte complète accompagne la carte. Rien n'est verrouillé.
import { h, jaFurigana } from '../../dom.js';
import { lien } from '../../composants-app.js';
import { etatLecon, groupesParModule, LIBELLES_ETAT } from '../../../../core/parcours.js';
import { relationsLecon } from '../../../../core/carte-parcours.js';
import { NIVEAUX_OUVERTS, etiquetteLecon, hashPour } from '../../routeur.js';
import { enteteVue } from '../../art/ornements.js';

const NB = ' ';
const SIGNE = { 'non-commencee': '○', 'en-cours': '◐', terminee: '●' };
const titreLecon = (l) => `Leçon ${etiquetteLecon(l.numero)} · ${l.titre}`;

function legende() {
  return h('ul', { class: 'carte-legende', 'aria-label': 'Légende' }, ...Object.keys(SIGNE).map((e) => h('li', {}, h('span', { class: `carte-signe etat-${e}`, 'aria-hidden': 'true' }, SIGNE[e]), ` ${LIBELLES_ETAT[e][0].toUpperCase()}${LIBELLES_ETAT[e].slice(1)}`)));
}

function ensemble(ctx) {
  const prefs = ctx.prefs();
  const niveaux = NIVEAUX_OUVERTS.map((n) => ({ n, modules: groupesParModule(ctx.cat, ctx.modules ?? [], n) })).filter((x) => x.modules.length);
  const total = niveaux.reduce((s, x) => s + x.modules.reduce((t, m) => t + m.lecons.length, 0), 0);
  const carte = h('div', { class: 'carte-niveaux' }, ...niveaux.map(({ n, modules }) => h('section', { class: 'carte-niveau', 'aria-labelledby': `carte-n-${n}` },
    h('h2', { id: `carte-n-${n}` }, `Niveau ${n}`),
    h('ol', { class: 'carte-modules' }, ...modules.map((m, i) => h('li', { class: 'carte-module' },
      h('h3', {}, m.nom),
      h('ul', { class: 'carte-lecons' }, ...m.lecons.map((l) => {
        const e = etatLecon(l, prefs).etat;
        return h('li', {}, h('a', { class: `carte-noeud etat-${e}`, href: hashPour('carte', l.numero), 'aria-label': `${titreLecon(l)} : ${LIBELLES_ETAT[e]}` },
          h('span', { class: 'carte-signe', 'aria-hidden': 'true' }, SIGNE[e]), h('span', { 'aria-hidden': 'true' }, etiquetteLecon(l.numero))));
      }))))))));
  const texte = h('details', { class: 'carte-texte' }, h('summary', {}, 'Version texte de la carte'),
    ...niveaux.map(({ n, modules }) => h('section', {}, h('h3', {}, `Niveau ${n}`),
      h('ul', {}, ...modules.map((m) => h('li', {}, h('strong', {}, m.nom), ` (${m.lecons.length}${NB}leçons)`,
        h('ul', {}, ...m.lecons.map((l) => h('li', {}, lien(hashPour('carte', l.numero), titreLecon(l)), ` : ${LIBELLES_ETAT[etatLecon(l, prefs).etat]}`)))))))));
  return h('div', {}, h('p', { class: 'chapeau' }, `${niveaux.length} niveau${niveaux.length > 1 ? 'x' : ''}, ${total}${NB}leçons. Le signe indique l’avancement (non commencée, en cours, terminée). Touchez une leçon pour voir ce qui la précède, la suit et la relie aux autres. Rien n’est verrouillé : le fil du parcours guide, il n’interdit pas.`),
    legende(), carte, texte);
}

function focus(ctx, numero) {
  const lecons = ctx.cat.lecons().filter((l) => NIVEAUX_OUVERTS.includes(l.niveau));
  const l = lecons.find((x) => x.numero === numero), rel = relationsLecon(numero, lecons);
  if (!l || !rel) return h('div', {}, h('p', {}, `La leçon ${numero} n’existe pas dans cette version.`), lien('#/carte', 'Retour à la carte'));
  const e = etatLecon(l, ctx.prefs()).etat;
  const voisine = (v, sens) => (v ? h('li', {}, `${sens}${NB}: `, lien(hashPour('carte', v.numero), titreLecon(v))) : h('li', {}, `${sens}${NB}: aucune (${sens === 'Avant' ? 'début' : 'fin'} du niveau ${l.niveau}).`));
  return h('div', { class: 'carte-focus' },
    h('p', { class: 'fil' }, lien('#/carte', '← Carte du parcours')),
    h('p', { class: 'etiquette' }, `${l.niveau} · ${LIBELLES_ETAT[e]}`),
    h('div', { class: 'barre-actions' }, lien(hashPour('lecon', l.numero), `Ouvrir la leçon ${etiquetteLecon(l.numero)}`, 'btn btn-principal')),
    h('section', { 'aria-labelledby': 'cf-liens' }, h('h2', { id: 'cf-liens' }, 'Prérequis et suite'),
      h('p', { class: 'aide-courte' }, 'Le parcours conseille cet ordre ; aucune leçon n’est bloquée.'),
      h('ul', {}, voisine(rel.avant, 'Avant'), voisine(rel.apres, 'Après'))),
    h('section', { 'aria-labelledby': 'cf-gram' }, h('h2', { id: 'cf-gram' }, 'Grammaire'),
      l.grammaire.length ? h('ul', {}, ...l.grammaire.map((g) => h('li', {}, jaFurigana(g.motif), g.sens ? ` : ${g.sens}` : ''))) : h('p', {}, 'Aucun point de grammaire dans cette leçon.')),
    h('section', { 'aria-labelledby': 'cf-kanji' }, h('h2', { id: 'cf-kanji' }, 'Kanji'),
      l.kanji.length ? h('ul', { class: 'carte-kanji' }, ...l.kanji.map((k) => h('li', {}, h('span', { lang: 'ja', class: 'carte-k' }, k.caractere), ` ${k.sens ?? ''}`))) : h('p', {}, 'Aucun kanji présenté dans cette leçon.')),
    h('section', { 'aria-labelledby': 'cf-part' }, h('h2', { id: 'cf-part' }, 'Kanji partagés avec d’autres leçons'),
      rel.partages.length ? h('ul', {}, ...rel.partages.map((p) => h('li', {}, lien(hashPour('carte', p.lecon.numero), titreLecon(p.lecon)), ' : ', h('span', { lang: 'ja' }, p.kanji.join('')))))
        : h('p', {}, 'Aucun kanji de cette leçon n’est repris dans une autre.')));
}

export function vue(ctx, r) {
  const n = /^\d+$/.test(r?.args?.[0] ?? '') ? Number(r.args[0]) : null;
  const titre = n ? `Carte de la leçon ${etiquetteLecon(n)}` : 'Carte du parcours';
  const element = h('div', { class: 'vue vue-carte' }, enteteVue('図', h('h1', { tabindex: '-1' }, titre)), n ? focus(ctx, n) : ensemble(ctx));
  return { titre, element, maj() {} };
}
