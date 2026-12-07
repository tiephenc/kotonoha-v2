// KOTONOHA 2 · le tableau de l'enquête, en tête du carnet des archives : où en sont les nuits, ce qu'on a trouvé lieu par lieu
// (et ce qui manque encore), les visages qui reviennent dans les notes, et les années que les papiers relient. Tout se calcule à
// partir du carnet (archives.js) : aucun texte de l'histoire ici. Les portraits sont des dessins originaux, au pixel près.
import { GEOMETRIE } from './geometrie.js';
import { PIECE_ID } from './catalogue.js';
import { R } from './decor.js';
import { CACHETTES } from './archives.js';
import { MANQUEE } from './nuits.js';

/** Le lieu de chaque note : sa cachette dans le décor ; la lettre arrive à la maison, le carnet du taxi au club. */
const LIEU_NOTE = (() => {
  const out = { 13: 'salon', 14: 'club' };
  for (const [id, n] of Object.entries(CACHETTES)) for (const [p, g] of Object.entries(GEOMETRIE)) if (g.meubles?.some((m) => m.id === id)) out[n] = p;
  return out;
})();
const SIGNE = { salon: '家', chambre: '寝', jardin: '庭', rue: '町', cinema: '映', bibliotheque: '書', musee: '館', gare: '駅', club: '月', foret: '森', onsen: '湯', port: '港', toit: '屋' };

// ——— les visages : qui ils sont, comment on les dessine ———
const VISAGES = Object.freeze([
  { id: 'haneda', cle: 'Haneda', peau: '#E2B48C', cheveux: '#B8B4AC', coiffure: 'degarni', lunettes: true, habit: '#7A5636', col: '#F2EEE6' },
  { id: 'tsuji', cle: 'Tsuji', peau: '#D9A27A', cheveux: '#2A2420', coiffure: 'court', chapeau: ['#1E2230', '#E8E4DC'], moustache: true, habit: '#24283A', col: '#F2EEE6' },
  { id: 'mori', cle: 'Mori', peau: '#F0C8A8', cheveux: '#14121A', coiffure: 'carre', meche: '#E8467C', casque: true, habit: '#1A1820', col: '#3A3448' },
  { id: 'ishida', cle: 'Ishida', peau: '#E2B48C', cheveux: '#8C8880', coiffure: 'court', chapeau: ['#1E2A4A', '#A3302A'], moustache: true, insigne: true, habit: '#1E2A4A', col: '#F2EEE6' },
  { id: 'sayo', cle: 'Sayo', peau: '#EAC0A0', cheveux: '#C8C4BC', coiffure: 'chignon', lunettes: true, habit: '#7A5A7A', col: '#E8DCE8' },
]);
/** Un portrait de 24 × 24 ; `connu` faux : une silhouette. */
function portrait(g, v, connu) {
  R(g, 0, 0, 24, 24, connu ? '#3A2E28' : '#1A1418');
  for (let y = 0; y < 24; y += 2) R(g, 0, y, 24, 1, connu ? '#42342C' : '#1E181C');
  if (!connu) { R(g, 7, 6, 10, 10, '#0A080A'); R(g, 4, 16, 16, 8, '#0A080A'); R(g, 11, 9, 2, 4, '#3A3036'); R(g, 11, 14, 2, 1, '#3A3036'); return; }
  R(g, 4, 18, 16, 6, v.habit); R(g, 9, 18, 6, 3, v.col); R(g, 10, 16, 4, 3, v.peau);
  if (v.insigne) R(g, 6, 20, 2, 2, '#E9C46A');
  if (v.casque) { R(g, 5, 16, 14, 2, '#2A2A30'); R(g, 4, 15, 3, 3, '#3A3A44'); R(g, 17, 15, 3, 3, '#3A3A44'); }
  R(g, 7, 6, 10, 11, v.peau); R(g, 6, 9, 1, 4, v.peau); R(g, 17, 9, 1, 4, v.peau);
  if (v.coiffure === 'degarni') { R(g, 6, 7, 2, 5, v.cheveux); R(g, 16, 7, 2, 5, v.cheveux); R(g, 8, 5, 8, 1, v.cheveux); }
  if (v.coiffure === 'court') { R(g, 7, 5, 10, 2, v.cheveux); R(g, 6, 6, 2, 4, v.cheveux); R(g, 16, 6, 2, 4, v.cheveux); }
  if (v.coiffure === 'carre') { R(g, 6, 4, 12, 4, v.cheveux); R(g, 5, 6, 2, 10, v.cheveux); R(g, 17, 6, 2, 10, v.cheveux); R(g, 7, 7, 4, 2, v.cheveux); R(g, 16, 6, 1, 8, v.meche); }
  if (v.coiffure === 'chignon') { R(g, 7, 4, 10, 3, v.cheveux); R(g, 9, 1, 6, 4, v.cheveux); R(g, 6, 6, 2, 6, v.cheveux); R(g, 16, 6, 2, 6, v.cheveux); }
  if (v.chapeau) { const [c, b] = v.chapeau; R(g, 6, 3, 12, 4, c); R(g, 5, 7, 14, 1, '#0E1018'); R(g, 6, 6, 12, 1, b); R(g, 11, 4, 2, 2, '#E9C46A'); }
  R(g, 9, 10, 2, 1, '#2A1A14'); R(g, 13, 10, 2, 1, '#2A1A14');
  if (v.lunettes) { R(g, 8, 9, 4, 3, '#C9CDD4'); R(g, 12, 9, 4, 3, '#C9CDD4'); R(g, 9, 10, 2, 1, '#2A1A14'); R(g, 13, 10, 2, 1, '#2A1A14'); }
  R(g, 11, 12, 2, 1, '#B88A6A');
  if (v.moustache) R(g, 9, 14, 6, 1, v.cheveux); else R(g, 10, 14, 4, 1, '#A8605A');
  R(g, 7, 16, 10, 1, '#0000001A');
}

/** Ouvre une note (ou un fragment) du carnet et y amène le regard. */
function montrer(racine, cle) {
  const d = racine.querySelector(`details[data-cle="${cle}"]`); if (!d) return;
  d.open = true; d.scrollIntoView({ block: 'center', behavior: 'smooth' }); d.querySelector('summary')?.focus({ preventScroll: true });
}

/**
 * Le tableau : rend des nœuds DOM à placer en tête du carnet. `racine()` : le panneau où chercher les notes (pour les puces).
 * @param o {{ h: Function, A: any, C: any, ml: Function, racine: () => HTMLElement|null }}
 */
export function tableauEnquete({ h, A, C, ml, racine }) {
  const ouvre = (cle) => () => { const r = racine(); if (r) montrer(r, cle); };
  const puce = (cle, texte, classe = '') => h('button', { type: 'button', class: `arch-puce ${classe}`, on: { click: ouvre(cle) } }, texte);
  const vues = new Set(C.indices.map((_, n) => n).filter((n) => A.a(n)));

  // les nuits : une frise de trois cases
  const nuits = h('ol', { class: 'arch-nuits', 'aria-label': 'Les nuits' }, C.evenements.map((ev, i) => {
    const k = A.choix[i], manquee = k === MANQUEE && !ev.choix[MANQUEE - 1];
    const etat = A.resolu && !k ? 'passee' : !k ? 'avenir' : manquee ? 'manquee' : 'vecue';
    const detail = etat === 'vecue' ? ev.choix[k - 1].libelle : etat === 'manquee' ? 'Vous n’y étiez pas.' : etat === 'passee' ? '—'
      : A.nb >= ev.seuil ? 'Elle peut arriver d’un moment à l’autre.' : `Encore ${ev.seuil - A.nb} note${ev.seuil - A.nb > 1 ? 's' : ''}.`;
    return h('li', { class: `arch-nuit arch-nuit-${etat}` }, h('span', { class: 'arch-nuit-signe', 'aria-hidden': 'true' }, ['燈', '封', '話'][i] ?? '夜'),
      h('span', { class: 'arch-nuit-titre' }, etat === 'avenir' && A.nb < ev.seuil ? `Nuit ${i + 1}` : ev.titre), h('span', { class: 'arch-nuit-detail' }, detail));
  }));

  // le plan : chaque lieu, ses notes trouvées (épinglées) et celles qui manquent (des punaises vides)
  const parLieu = new Map();
  C.indices.forEach((d, n) => { const p = LIEU_NOTE[n] ?? 'salon'; if (!parLieu.has(p)) parLieu.set(p, []); parLieu.get(p).push([d, n]); });
  const plan = h('ul', { class: 'arch-plan', 'aria-label': 'Les lieux et leurs notes' }, [...parLieu].map(([p, notes]) => {
    const trouvees = notes.filter(([, n]) => vues.has(n));
    return h('li', { class: `arch-lieu${trouvees.length === notes.length ? ' arch-lieu-fait' : ''}` },
      h('p', { class: 'arch-lieu-tete' }, h('span', { class: 'arch-lieu-signe', 'aria-hidden': 'true' }, SIGNE[p] ?? '・'), h('span', {}, PIECE_ID[p]?.nom ?? p),
        h('span', { class: 'arch-lieu-compte' }, `${trouvees.length} / ${notes.length}`)),
      h('p', { class: 'arch-lieu-notes' }, notes.map(([d, n]) => (vues.has(n) ? puce(`note-${n}`, d.titre, 'arch-puce-note')
        : h('span', { class: 'arch-punaise', title: d.nuit ? (d.lanterne ? 'À chercher la nuit, lanterne allumée' : 'À chercher la nuit') : 'Encore à trouver' },
          h('span', { 'aria-hidden': 'true' }, d.lanterne ? '灯' : d.nuit ? '夜' : '？'),
          h('span', { class: 'arch-cache' }, d.lanterne ? 'Une note à trouver la nuit, lanterne allumée' : d.nuit ? 'Une note à trouver la nuit' : 'Une note à trouver'))))));
  }));

  // les visages : ceux que les notes citent ; les autres restent dans l'ombre
  const notesTexte = [...vues].map((n) => [n, `${C.indices[n].titre} ${C.indices[n].long}`]);
  const frags = C.fragments.map((f, k) => [k, f]).filter(([, f]) => (f.seuil === 'fin' ? (A.fins & 0x7f) !== 0 : A.nb >= f.seuil));
  const libelles = Object.fromEntries(C.questions.qui[1]);
  const visages = h('ul', { class: 'arch-visages', 'aria-label': 'Les visages de l’enquête' }, VISAGES.map((v) => {
    const cites = notesTexte.filter(([, t]) => t.includes(v.cle)), cf = frags.filter(([, f]) => `${f.titre} ${f.texte}`.includes(v.cle)), connu = cites.length + cf.length > 0;
    const c = h('canvas', { class: 'arch-portrait', width: 24, height: 24, 'aria-hidden': 'true' });
    const g = c.getContext('2d'); if (g) portrait(g, v, connu);
    return h('li', { class: `arch-visage${connu ? '' : ' arch-visage-inconnu'}` }, c,
      h('span', { class: 'arch-visage-nom' }, connu ? ml(libelles[v.id] ?? v.cle) : 'Quelqu’un'),
      connu ? h('span', { class: 'arch-visage-liens' }, cites.map(([n]) => puce(`note-${n}`, C.indices[n].titre)), cf.map(([k, f]) => puce(`frag-${k}`, f.titre.split(' · ')[0], 'arch-puce-frag')))
        : h('span', { class: 'arch-visage-liens' }, 'Pas encore dans vos notes.'));
  }));

  // les années : les fragments posés sur une frise
  const an = (t) => Number((String(t).match(/\b(19\d\d|20\d\d)\b/) ?? [])[1]) || null;
  const annees = [...new Set(frags.map(([, f]) => an(f.titre)).filter(Boolean))].sort();
  const frise = annees.length ? h('ol', { class: 'arch-frise', 'aria-label': 'Les années' }, annees.map((y) => h('li', { class: 'arch-annee' },
    h('span', { class: 'arch-annee-n' }, String(y)),
    h('span', { class: 'arch-annee-liens' }, frags.filter(([, f]) => an(f.titre) === y).map(([k, f]) => puce(`frag-${k}`, f.titre.replace(/ · .*$/, ''), 'arch-puce-frag'))))),
    h('li', { class: 'arch-annee arch-annee-ici' }, h('span', { class: 'arch-annee-n' }, 'Aujourd’hui'), h('span', { class: 'arch-annee-liens' }, `${A.nb} note${A.nb > 1 ? 's' : ''} dans le carnet`))) : null;

  return h('section', { class: 'arch-tableau', 'aria-label': 'Le tableau de l’enquête' },
    h('h3', {}, 'Le tableau'),
    h('div', { class: 'arch-epingles', role: 'img', 'aria-label': `${A.nb} notes sur 15` }, Array.from({ length: 15 }, (_, k) => h('span', { class: k < A.nb ? 'arch-epingle arch-epingle-on' : 'arch-epingle' }))),
    nuits, h('h4', {}, 'Les lieux'), plan, h('h4', {}, 'Les visages'), visages, frise ? [h('h4', {}, 'Les années'), frise] : null);
}
