// KOTONOHA 2 · le tableau de l'enquête, en tête du carnet des archives : le chapitre en cours, les rendez-vous qu'on pressent (et
// ceux qu'on a vécus), les pistes ouvertes, les lieux où l'on a trouvé quelque chose, les visages déjà croisés dans les notes, et
// les années que les papiers relient. Rien n'y annonce ce qu'on n'a pas encore découvert : ni lieu, ni nombre, ni titre à venir.
// Tout se calcule à partir du carnet (archives.js). Les portraits sont des dessins originaux, au pixel près.
import { PIECE_ID } from './catalogue.js';
import { R } from './decor.js';

const SIGNE = { salon: '家', chambre: '寝', jardin: '庭', toit: '屋', rue: '町', cinema: '映', bibliotheque: '書', musee: '館', gare: '駅', club: '月', foret: '森', onsen: '湯', port: '港', escale: '旅' };
const CHIFFRE = ['一', '二', '三', '四', '五'];

// ——— les visages : comment on les dessine (qui ils sont reste dans le carnet) ———
const TRAITS = Object.freeze({
  kono: { peau: '#D9A27A', cheveux: '#D8D4CC', coiffure: 'degarni', habit: '#5A5448', col: '#8C8478', brulures: true },
  hana: { peau: '#F0C8A8', cheveux: '#1A1418', coiffure: 'enfant', ruban: '#E8A0B8', habit: '#F2EEE6', col: '#2C4A7E' },
  sayo: { peau: '#EAC0A0', cheveux: '#C8C4BC', coiffure: 'chignon', lunettes: true, habit: '#7A5A7A', col: '#E8DCE8' },
  shinichi: { peau: '#C8906A', cheveux: '#2A2420', coiffure: 'court', bandeau: true, habit: '#2C3A4A', col: '#E8E4DC' },
  kuroki: { peau: '#E2B48C', cheveux: '#2A2420', coiffure: 'court', lunettes: true, beret: true, habit: '#4A3A2A', col: '#D8CFBC' },
  ishida: { peau: '#E2B48C', cheveux: '#8C8880', coiffure: 'court', chapeau: ['#1E2A4A', '#A3302A'], moustache: true, insigne: true, habit: '#1E2A4A', col: '#F2EEE6' },
  haneda: { peau: '#E2B48C', cheveux: '#B8B4AC', coiffure: 'degarni', lunettes: true, habit: '#7A5636', col: '#F2EEE6' },
  moine: { peau: '#E2B48C', cheveux: null, coiffure: 'rase', habit: '#3A3036', col: '#8C6A3A' },
  tsuji: { peau: '#D9A27A', cheveux: '#5A5650', coiffure: 'court', chapeau: ['#1E2230', '#E8E4DC'], moustache: true, habit: '#24283A', col: '#F2EEE6' },
  mori: { peau: '#F0C8A8', cheveux: '#14121A', coiffure: 'carre', meche: '#E8467C', casque: true, habit: '#1A1820', col: '#3A3448' },
});
/** Un portrait de 24 × 24. */
function portrait(g, v) {
  R(g, 0, 0, 24, 24, '#3A2E28');
  for (let y = 0; y < 24; y += 2) R(g, 0, y, 24, 1, '#42342C');
  R(g, 4, 18, 16, 6, v.habit); R(g, 9, 18, 6, 3, v.col); R(g, 10, 16, 4, 3, v.peau);
  if (v.insigne) R(g, 6, 20, 2, 2, '#E9C46A');
  if (v.casque) { R(g, 5, 16, 14, 2, '#2A2A30'); R(g, 4, 15, 3, 3, '#3A3A44'); R(g, 17, 15, 3, 3, '#3A3A44'); }
  const enfant = v.coiffure === 'enfant';
  if (enfant) { R(g, 8, 8, 8, 9, v.peau); R(g, 7, 10, 1, 4, v.peau); R(g, 16, 10, 1, 4, v.peau); }
  else { R(g, 7, 6, 10, 11, v.peau); R(g, 6, 9, 1, 4, v.peau); R(g, 17, 9, 1, 4, v.peau); }
  if (v.coiffure === 'degarni') { R(g, 6, 7, 2, 5, v.cheveux); R(g, 16, 7, 2, 5, v.cheveux); R(g, 8, 5, 8, 1, v.cheveux); }
  if (v.coiffure === 'court') { R(g, 7, 5, 10, 2, v.cheveux); R(g, 6, 6, 2, 4, v.cheveux); R(g, 16, 6, 2, 4, v.cheveux); }
  if (v.coiffure === 'rase') R(g, 7, 5, 10, 1, '#C8A080');
  if (v.coiffure === 'carre') { R(g, 6, 4, 12, 4, v.cheveux); R(g, 5, 6, 2, 10, v.cheveux); R(g, 17, 6, 2, 10, v.cheveux); R(g, 7, 7, 4, 2, v.cheveux); R(g, 16, 6, 1, 8, v.meche); }
  if (v.coiffure === 'chignon') { R(g, 7, 4, 10, 3, v.cheveux); R(g, 9, 1, 6, 4, v.cheveux); R(g, 6, 6, 2, 6, v.cheveux); R(g, 16, 6, 2, 6, v.cheveux); }
  if (enfant) { R(g, 7, 6, 10, 3, v.cheveux); R(g, 7, 9, 2, 5, v.cheveux); R(g, 15, 9, 2, 5, v.cheveux); R(g, 15, 5, 3, 2, v.ruban); }
  if (v.chapeau) { const [c, b] = v.chapeau; R(g, 6, 3, 12, 4, c); R(g, 5, 7, 14, 1, '#0E1018'); R(g, 6, 6, 12, 1, b); R(g, 11, 4, 2, 2, '#E9C46A'); }
  if (v.beret) { R(g, 6, 3, 12, 3, '#2A2226'); R(g, 11, 2, 2, 1, '#2A2226'); }
  if (v.bandeau) { R(g, 6, 6, 12, 2, '#F2EEE6'); R(g, 17, 7, 2, 3, '#F2EEE6'); }
  const yeux = enfant ? 11 : 10;
  R(g, 9, yeux, 2, 1, '#2A1A14'); R(g, 13, yeux, 2, 1, '#2A1A14');
  if (v.lunettes) { R(g, 8, 9, 4, 3, '#C9CDD4'); R(g, 12, 9, 4, 3, '#C9CDD4'); R(g, 9, 10, 2, 1, '#2A1A14'); R(g, 13, 10, 2, 1, '#2A1A14'); }
  R(g, 11, yeux + 2, 2, 1, '#B88A6A');
  if (v.moustache) R(g, 9, 14, 6, 1, v.cheveux); else R(g, 10, enfant ? 15 : 14, 4, 1, '#A8605A');
  if (v.brulures) { R(g, 4, 22, 4, 2, '#C87A6A'); R(g, 16, 22, 4, 2, '#C87A6A'); }
}

/** Ouvre une note du carnet et y amène le regard. */
function montrer(racine, cle) {
  const d = racine.querySelector(`details[data-cle="${cle}"]`); if (!d) return;
  d.open = true; d.scrollIntoView({ block: 'center', behavior: 'smooth' }); d.querySelector('summary')?.focus({ preventScroll: true });
}

/**
 * Le tableau : rend des nœuds DOM à placer en tête du carnet. `racine()` : le panneau où chercher les notes (pour les puces) ;
 * `rdv` : les rendez-vous ouverts (archives.js).
 * @param o {{ h: Function, A: any, C: any, ml: Function, racine: () => HTMLElement|null, rdv: number[] }}
 */
export function tableauEnquete({ h, A, C, ml, racine, rdv = [] }) {
  const ouvre = (cle) => () => { const r = racine(); if (r) montrer(r, cle); };
  const puce = (cle, texte) => h('button', { type: 'button', class: 'arch-puce', on: { click: ouvre(cle) } }, texte);
  const vues = C.indices.map((d, n) => [d, n]).filter(([, n]) => A.a(n));
  const chap = C.chapitres[A.ch];

  // les rendez-vous : ceux qu'on pressent (avec leur rappel), ceux qu'on a vécus
  const cases = [
    ...(A.resolu ? [] : rdv.map((i) => h('li', { class: 'arch-nuit arch-nuit-avenir', 'data-rdv': String(i) }, h('span', { class: 'arch-nuit-signe', 'aria-hidden': 'true' }, '予'),
      h('span', { class: 'arch-nuit-titre' }, 'Un pressentiment'), h('span', { class: 'arch-nuit-detail' }, ml(C.evenements[i].rappel))))),
    ...A.ev.map((k, i) => (k ? h('li', { class: 'arch-nuit arch-nuit-vecue' }, h('span', { class: 'arch-nuit-signe', 'aria-hidden': 'true' }, '夜'),
      h('span', { class: 'arch-nuit-titre' }, C.evenements[i].titre), h('span', { class: 'arch-nuit-detail' }, C.evenements[i].choix[k - 1].libelle)) : null)).filter(Boolean),
  ];
  const nuits = cases.length ? h('ol', { class: 'arch-nuits', 'aria-label': 'Les rendez-vous' }, cases) : null;

  // les pistes : ce que les dernières notes laissent en suspens (le chapitre en cours, et le précédent s'il en reste peu)
  const recentes = vues.filter(([d]) => d.ch === A.ch);
  const pistes = (recentes.length >= 2 ? recentes : vues.filter(([d]) => d.ch >= A.ch - 1)).filter(([d]) => d.piste).slice(-6);
  const listePistes = pistes.length && !A.resolu ? h('ul', { class: 'arch-pistes' }, pistes.map(([d, n]) => h('li', {}, ml(d.piste), ' ', puce(`note-${n}`, d.titre)))) : null;

  // les lieux : seulement ceux où l'on a trouvé quelque chose
  const parLieu = new Map();
  for (const [d, n] of vues) { if (d.ev || !d.lieu) continue; if (!parLieu.has(d.lieu)) parLieu.set(d.lieu, []); parLieu.get(d.lieu).push([d, n]); }
  const plan = parLieu.size ? h('ul', { class: 'arch-plan', 'aria-label': 'Les lieux de vos trouvailles' }, [...parLieu].map(([p, notes]) => h('li', { class: 'arch-lieu' },
    h('p', { class: 'arch-lieu-tete' }, h('span', { class: 'arch-lieu-signe', 'aria-hidden': 'true' }, SIGNE[p] ?? '・'), h('span', {}, PIECE_ID[p]?.nom ?? p)),
    h('p', { class: 'arch-lieu-notes' }, notes.map(([d, n]) => puce(`note-${n}`, d.titre)))))) : null;

  // les visages : seulement ceux que les notes ont déjà nommés
  const textes = vues.map(([d, n]) => [n, `${d.titre} ${d.long}`]);
  const connus = (C.visages ?? []).map((v) => [v, textes.filter(([, t]) => v.cles.some((c) => t.includes(c)))]).filter(([, l]) => l.length);
  const visages = connus.length ? h('ul', { class: 'arch-visages', 'aria-label': 'Les visages de l’enquête' }, connus.map(([v, l]) => {
    const c = h('canvas', { class: 'arch-portrait', width: 24, height: 24, 'aria-hidden': 'true' });
    const g = c.getContext('2d'); if (g && TRAITS[v.id]) portrait(g, TRAITS[v.id]);
    return h('li', { class: 'arch-visage' }, c, h('span', { class: 'arch-visage-nom' }, ml(v.nom)),
      h('span', { class: 'arch-visage-liens' }, l.slice(-4).map(([n]) => puce(`note-${n}`, C.indices[n].titre))));
  })) : null;

  // les années : les notes datées posées sur une frise
  const annees = [...new Set(vues.map(([d]) => d.annee).filter(Boolean))].sort();
  const frise = annees.length ? h('ol', { class: 'arch-frise', 'aria-label': 'Les années' }, annees.map((y) => h('li', { class: 'arch-annee' },
    h('span', { class: 'arch-annee-n' }, String(y)),
    h('span', { class: 'arch-annee-liens' }, vues.filter(([d]) => d.annee === y).map(([d, n]) => puce(`note-${n}`, d.titre)))))) : null;

  return h('section', { class: 'arch-tableau', 'aria-label': 'Le tableau de l’enquête' },
    h('h3', {}, A.resolu ? 'Le tableau · enquête close' : `Chapitre ${CHIFFRE[A.ch] ?? A.ch + 1} · ${chap.titre}`),
    A.resolu ? null : h('p', { class: 'arch-chapitre' }, ml(chap.texte)),
    h('p', { class: 'arch-compte' }, `${vues.length} note${vues.length > 1 ? 's' : ''} dans le carnet.`),
    nuits ? [h('h4', {}, 'Rendez-vous'), nuits] : null,
    listePistes ? [h('h4', {}, 'Pistes'), listePistes] : null,
    plan ? [h('h4', {}, 'Les lieux'), plan] : null,
    visages ? [h('h4', {}, 'Les visages'), visages] : null,
    frise ? [h('h4', {}, 'Les années'), frise] : null);
}
