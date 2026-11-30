// KOTONOHA 2 · jeux de détente : rizières, souffle, atelier musical, et sable / lucioles (réutilisés de ui/pause-jeux.js).
// Chaque `monter(zone, api)` rend { detruire }. Aucun score, aucun compteur, aucune pénalité.
import { h, fr, NB } from '../../dom.js';
import { monterJeu, TEXTES_JEUX } from '../../../pause-jeux.js';
import { HAUTEUR } from '../../../../core/pause-jeux.js';
import { creerBoucle, hasard } from './jeu-base.js';
import { TAILLES_RIZIERES, genererRizieres, masque, eauAtteinte, resolu, pivoter, aider, decrireCanaux, nbCanaux, N, E, S, O, MOTIFS_SOUFFLE, etatSouffle } from './jeux-logique.js';
import { creerMoteur, exemple, normaliser, basculer, nomNote, midiDuDegre, PISTES, PAS, pistesVides } from './musique.js';

const NS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs = {}, ...kids) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v)); for (const c of kids) if (c) el.append(c); return el; };
const bouton = (texte, classe, run) => h('button', { type: 'button', class: `btn ${classe}`, on: { click: run } }, texte);

// ============================================================================================ sable et lucioles (ui/pause-jeux.js)
export function monterScenePause(type, zone, api) {
  const T = TEXTES_JEUX[type];
  const id = `jx-desc-${type}`;
  const canvas = h('canvas', { class: 'jx-toile jx-toile-pj', tabindex: '0', role: 'img', 'aria-label': T.description, 'aria-describedby': id, width: '640', height: String(Math.round(640 * HAUTEUR)) });
  zone.append(canvas, h('p', { id, class: 'jx-consigne' }, T.consigne));
  const jeu = monterJeu(type, canvas, { reduit: api.reduit });
  jeu.afficher();
  if (T.effacer) zone.append(h('div', { class: 'jx-outils' }, bouton(T.effacer, 'btn-secondaire', () => { jeu.effacer(); api.annoncer('Fait.'); })));
  return { detruire() { jeu.masquer(); jeu.detruire(); } };
}

// ============================================================================================ rizières
function tuile(base, estSource, estParcelle) {
  const bras = [[N, 50, 0, 50, 50], [E, 100, 50, 50, 50], [S, 50, 100, 50, 50], [O, 0, 50, 50, 50]].filter(([b]) => base & b);
  const lit = sv('g', { class: 'jx-lit' }), eau = sv('g', { class: 'jx-eau' });
  for (const [, x1, y1, x2, y2] of bras) { lit.append(sv('line', { x1, y1, x2, y2, 'stroke-width': 30 })); eau.append(sv('line', { x1, y1, x2, y2, 'stroke-width': 16 })); }
  lit.append(sv('circle', { cx: 50, cy: 50, r: 17 })); eau.append(sv('circle', { cx: 50, cy: 50, r: 9 }));
  const deco = sv('g', { class: 'jx-deco' });
  if (estParcelle) for (const dx of [-7, 0, 7]) deco.append(sv('path', { d: `M${50 + dx} 58 q${dx * 0.4} -16 ${dx * 0.8} -22`, class: 'jx-pousse' }));
  if (estSource) deco.append(sv('circle', { cx: 50, cy: 50, r: 12, class: 'jx-source' }));
  return sv('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false' }, sv('rect', { x: 0, y: 0, width: 100, height: 100, class: 'jx-parcelle-fond' }), sv('g', { class: 'jx-tourne' }, lit, eau), deco);
}

export function monterRizieres(zone, api) {
  let taille = 5, grille = genererRizieres(taille), tours = [], fini = false;
  const plateau = h('div', { class: 'jx-rizieres', role: 'group', 'aria-label': 'Rizière : tournez les canaux pour amener l’eau à chaque parcelle' });
  const statut = h('p', { class: 'jx-statut', role: 'status', 'aria-live': 'polite' }, 'L’eau jaillit de la source. Tournez les canaux pour qu’elle rejoigne toutes les parcelles, sans hâte.');
  const consigne = h('p', { class: 'jx-consigne' }, 'Touchez ou activez une case pour la tourner d’un quart de tour. Aucun chrono, aucun compteur ; « Un coup de pouce » corrige un canal.');

  function nom(i) {
    const n = grille.n, eau = eauAtteinte(grille).has(i);
    return `Ligne ${Math.floor(i / n) + 1}, colonne ${(i % n) + 1}, ${decrireCanaux(masque(grille, i))}, ${eau ? 'irriguée' : 'sèche'}${i === grille.source ? ', source' : nbCanaux(grille.base[i]) === 1 ? ', parcelle de riz' : ''}`;
  }
  function majEtat() {
    const eau = eauAtteinte(grille);
    [...plateau.children].forEach((b, i) => {
      b.classList.toggle('jx-mouillee', eau.has(i)); b.setAttribute('aria-label', fr(nom(i)));
      b.querySelector('.jx-tourne').style.setProperty('--tours', String(tours[i]));
    });
    const ok = resolu(grille);
    if (ok && !fini) statut.textContent = fr('Toutes les parcelles sont irriguées. Un nouveau champ vous attend si vous le souhaitez.');
    fini = ok;
  }
  function construire() {
    tours = grille.rot.slice();
    plateau.dataset.taille = String(grille.n); plateau.classList.add('jx-plateau');
    plateau.replaceChildren(...grille.base.map((m, i) => {
      const b = h('button', { type: 'button', class: 'jx-case', dataset: { i: String(i) }, on: { click: () => tourne(i) } }, tuile(m, i === grille.source, i !== grille.source && nbCanaux(m) === 1));
      return b;
    }));
    // le dessin de base est celui du masque d'origine ; la rotation initiale est appliquée par --tours
    fini = false; majEtat();
  }
  function tourne(i) { grille = pivoter(grille, i); tours[i] += 1; majEtat(); const b = plateau.children[i]; b?.focus(); }
  function nouveau(n) { taille = n; grille = genererRizieres(n); statut.textContent = fr('Nouveau champ. Prenez votre temps.'); construire(); majTailles(); }
  const tailles = h('div', { class: 'jx-tailles', role: 'group', 'aria-label': 'Taille du champ' });
  function majTailles() { tailles.replaceChildren(...TAILLES_RIZIERES.map((n) => h('button', { type: 'button', class: 'btn btn-secondaire', 'aria-pressed': String(n === taille), on: { click: () => nouveau(n) } }, `${n}${NB}×${NB}${n}`))); }
  const aide = bouton('Un coup de pouce', 'btn-secondaire', () => { const r = aider(grille); if (!r) { statut.textContent = 'Tout est déjà en place.'; return; } const i = r.case; tours[i] += (4 - (grille.rot[i] % 4)) % 4; grille = r.grille; statut.textContent = fr(`Un canal est remis en place : ligne ${Math.floor(i / grille.n) + 1}, colonne ${(i % grille.n) + 1}.`); majEtat(); });
  zone.append(consigne, plateau, h('div', { class: 'jx-outils' }, tailles, aide, bouton('Nouveau champ', 'btn-secondaire', () => nouveau(taille))), statut);
  construire(); majTailles();
  return { detruire() { /* rien de vivant : pas de boucle ni de son */ }, _etat: () => ({ resolu: resolu(grille) }) };
}

// ============================================================================================ souffle
export function monterSouffle(zone, api) {
  let motif = '4-4', ecoule = 0, enCours = false, annoncePhase = false, derniere = -1;
  const rayonMin = 42, rayonMax = 118;
  const cercle = sv('circle', { class: 'jx-halo', cx: 150, cy: 150, r: rayonMin });
  const coeur = sv('circle', { class: 'jx-coeur', cx: 150, cy: 150, r: rayonMin * 0.7 });
  const anneau = sv('circle', { class: 'jx-anneau', cx: 150, cy: 150, r: rayonMax + 12 });
  const dessin = sv('svg', { class: 'jx-souffle-svg', viewBox: '0 0 300 300', 'aria-hidden': 'true', focusable: 'false' }, anneau, cercle, coeur);
  const mot = h('p', { class: 'jx-souffle-mot' }, 'Prêt'), reste = h('p', { class: 'jx-souffle-reste', 'aria-hidden': 'true' }, '');
  const vive = h('p', { class: 'kds-masque', role: 'status', 'aria-live': 'polite' });
  const scene = h('div', { class: 'jx-souffle' }, dessin, h('div', { class: 'jx-souffle-texte' }, mot, reste));
  const consigne = h('p', { class: 'jx-consigne' }, 'Suivez le cercle : il grandit quand vous inspirez, diminue quand vous expirez. Ce n’est pas un exercice médical, seulement un moment pour ralentir.');
  const reduit = () => api.reduit();

  function rendre() {
    const e = etatSouffle(motif, ecoule);
    const echelle = reduit() ? (e.echelle > 0.66 ? 1 : e.echelle > 0.33 ? 0.5 : 0) : e.echelle;
    cercle.setAttribute('r', String(rayonMin + (rayonMax - rayonMin) * echelle)); coeur.setAttribute('r', String((rayonMin + (rayonMax - rayonMin) * echelle) * 0.7));
    mot.textContent = e.libelle; reste.textContent = String(e.restant);
    if (e.phase !== derniere) { derniere = e.phase; if (annoncePhase && enCours) vive.textContent = e.libelle; }
  }
  const boucle = creerBoucle((dt) => { ecoule += dt; rendre(); });
  // En mouvement réduit : pas de transition continue, une mise à jour par seconde suffit.
  let minuteur = 0;
  const demarrer = () => { enCours = true; if (reduit()) { minuteur = setInterval(() => { ecoule += 1000; rendre(); }, 1000); } else boucle.demarrer(); bCommencer.textContent = 'Faire une pause'; bCommencer.setAttribute('aria-pressed', 'true'); rendre(); };
  const arreter = () => { enCours = false; boucle.arreter(); clearInterval(minuteur); minuteur = 0; bCommencer.textContent = 'Reprendre'; bCommencer.setAttribute('aria-pressed', 'false'); };
  const bCommencer = h('button', { type: 'button', class: 'btn btn-principal', 'aria-pressed': 'false', on: { click: () => { if (enCours) arreter(); else demarrer(); } } }, 'Commencer');
  const motifs = h('div', { class: 'jx-tailles', role: 'group', 'aria-label': 'Rythme de respiration' });
  function majMotifs() { motifs.replaceChildren(...Object.entries(MOTIFS_SOUFFLE).map(([id, m]) => h('button', { type: 'button', class: 'btn btn-secondaire', 'aria-pressed': String(id === motif), on: { click: () => { motif = id; ecoule = 0; derniere = -1; majMotifs(); if (enCours) rendre(); } } }, m.nom))); }
  const coche = h('input', { type: 'checkbox', id: 'jx-annonce-phase', on: { change: (e) => { annoncePhase = e.target.checked; } } });
  zone.append(consigne, scene, vive, h('div', { class: 'jx-outils' }, bCommencer, motifs), h('div', { class: 'sd-champ sd-champ-coche' }, coche, h('label', { for: 'jx-annonce-phase' }, 'Annoncer chaque phase (lecteur d’écran)')));
  majMotifs();
  return { detruire() { boucle.detruire(); clearInterval(minuteur); } };
}

// ============================================================================================ atelier musical
export function monterMusique(zone, api) {
  let comp = normaliser({ ...exemple('soir'), pistes: { ...exemple('soir').pistes, flute: pistesVides().flute } });
  const koto = PISTES[0], perc = PISTES[2];
  const moteur = creerMoteur({ lire: () => comp, surPas: (i) => { for (const c of grille.querySelectorAll('.sd-pas-now')) c.classList.remove('sd-pas-now'); if (i >= 0) for (const c of grille.querySelectorAll(`[data-pas="${i}"]`)) c.classList.add('sd-pas-now'); } });
  const grille = h('div', { class: 'sd-grille', role: 'group', 'aria-label': `Partition${NB}: cloches en haut, percussions en bas, ${PAS} pas par ligne. Flèches pour se déplacer.` });
  const nomL = (p, l) => (p.melodique ? nomNote(midiDuDegre(comp.gamme, p.base, l)) : p.noms[l]);
  function rendre() {
    const lignes = [];
    for (const p of [koto, perc]) for (let l = p.lignes - 1; l >= 0; l--) {
      const pas = Array.from({ length: PAS }, (_, i) => { const on = comp.pistes[p.id][l][i] === '1'; return h('button', { type: 'button', class: `sd-pas${i % 4 === 0 ? ' sd-temps' : ''}${on ? ' sd-on' : ''}`, 'aria-pressed': String(on), 'aria-label': `${nomL(p, l)}, ${p.nom}, pas ${i + 1}`, tabindex: i === 0 && l === p.lignes - 1 && p === koto ? '0' : '-1', dataset: { piste: p.id, ligne: String(l), pas: String(i) } }); });
      lignes.push(h('div', { class: 'sd-ligne' }, h('span', { class: 'sd-nom-ligne', 'aria-hidden': 'true' }, nomL(p, l)), h('div', { class: 'sd-pas-rang' }, ...pas)));
    }
    grille.replaceChildren(...lignes);
  }
  grille.addEventListener('click', (e) => { const b = e.target.closest('.sd-pas'); if (!b) return; const id = b.dataset.piste, l = Number(b.dataset.ligne), i = Number(b.dataset.pas); comp = basculer(comp, id, l, i); const on = comp.pistes[id][l][i] === '1'; b.classList.toggle('sd-on', on); b.setAttribute('aria-pressed', String(on)); if (on && !moteur.joue()) moteur.apercu(id, l); });
  grille.addEventListener('keydown', (e) => {
    const b = e.target.closest('.sd-pas'); if (!b) return; const tous = [...grille.querySelectorAll('.sd-ligne')], ri = tous.indexOf(b.closest('.sd-ligne')), ci = Number(b.dataset.pas);
    const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!d) return; e.preventDefault();
    const nr = Math.min(tous.length - 1, Math.max(0, ri + d[0])), nc = Math.min(PAS - 1, Math.max(0, ci + d[1])), n = tous[nr].querySelectorAll('.sd-pas')[nc];
    grille.querySelectorAll('.sd-pas[tabindex="0"]').forEach((c) => { c.tabIndex = -1; }); n.tabIndex = 0; n.focus();
  });
  const bJouer = h('button', { type: 'button', class: 'btn btn-principal', 'aria-pressed': 'false', on: { click: () => { if (moteur.joue()) { moteur.arreter(); } else if (!moteur.lancer()) { api.annoncer('Le son n’est pas disponible sur ce navigateur.'); return; } bJouer.setAttribute('aria-pressed', String(moteur.joue())); bJouer.textContent = moteur.joue() ? 'Arrêter' : 'Jouer'; } } }, 'Jouer');
  const tempo = h('input', { type: 'range', id: 'jx-tempo', min: '56', max: '120', value: String(comp.tempo), on: { input: (e) => { comp = { ...comp, tempo: Number(e.target.value) }; } } });
  const inspiration = bouton('Inspiration', 'btn-secondaire', () => { const p = pistesVides(); for (const [id, def] of [['koto', koto], ['perc', perc]]) p[id] = p[id].map((_, l) => Array.from({ length: PAS }, (__, i) => (Math.random() < (def === perc ? (l === 0 ? (i % 8 === 0 ? 0.9 : 0.05) : 0.12) : i % 2 ? 0.05 : 0.14) ? '1' : '0')).join('')); comp = normaliser({ ...comp, pistes: p }); rendre(); });
  const effacer = bouton('Tout effacer', 'btn-secondaire', () => { comp = normaliser({ ...comp, pistes: {} }); rendre(); });
  zone.append(h('p', { class: 'jx-consigne' }, 'Posez des notes de koto et des coups de tambour doux, puis « Jouer ». Toutes les notes appartiennent à une gamme pentatonique : impossible de sonner faux. Rien ne sonne avant votre geste.'), grille,
    h('div', { class: 'jx-outils' }, bJouer, h('div', { class: 'sd-champ' }, h('label', { for: 'jx-tempo' }, 'Tempo'), tempo), inspiration, effacer));
  rendre();
  return { detruire() { moteur.detruire(); } };
}
