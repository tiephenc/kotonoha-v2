// KOTONOHA 2 · jeux de détente sur toile : étang aux koi, pinceau, ricochets. Chaque `monter(zone, api)` rend { detruire }.
// `api` : { reduit(), annoncer(texte), son }. Rien n'est conservé (ni score ni historique) ; la scène vit dans la vue.
import { h, fr } from '../../dom.js';
import { ensoAuto } from '../../../../core/pause-jeux.js';
import { creerToile, creerBoucle, nuit, hasard, borne, fleche } from './jeu-base.js';
import { simulerLancer, EAU, SCENE_R } from './jeux-logique.js';

const bouton = (texte, classe, run) => h('button', { type: 'button', class: `btn ${classe}`, on: { click: run } }, texte);
const TAU = Math.PI * 2;

// ============================================================================================ étang aux koi
const VE = { l: 640, h: 400 };
const ROBES = [['#F4EDE0', '#C2452B'], ['#E8862C', '#E8862C'], ['#E9C46A', '#E9C46A'], ['#F4EDE0', '#26233A'], ['#C2452B', '#F4EDE0'], ['#F4EDE0', '#E8862C'], ['#41507A', '#E9C46A']];

export function monterEtang(zone, api) {
  const koi = [], pads = [], nourriture = [], ronds = [];
  let viseur = null;
  for (let i = 0; i < 7; i++) { const x = hasard(60, VE.l - 60), y = hasard(60, VE.h - 60); koi.push({ x, y, a: hasard(0, TAU), v: hasard(0.5, 0.9), c: ROBES[i], s: hasard(0.85, 1.2), sp: Array.from({ length: 12 }, () => ({ x, y })), t: hasard(0, 6) }); }
  for (let i = 0; i < 5; i++) pads.push({ x: hasard(50, VE.l - 50), y: hasard(50, VE.h - 50), r: hasard(20, 34), a: hasard(0, TAU), f: i % 3 === 0 });

  const description = h('p', { id: 'jx-desc-etang', class: 'jx-consigne' }, 'Touchez l’eau pour y laisser tomber quelques granulés : les carpes viennent doucement. Au clavier, flèches pour viser, Espace pour nourrir.');
  const toile = creerToile(zone, { label: 'Étang aux koi : des carpes nagent entre des nénuphars', description: 'jx-desc-etang', surTaille: () => dessiner() });
  zone.append(description);
  const g = toile.g;

  function nourrir(x, y) {
    ronds.push({ x, y, r: 4, o: 0.7 });
    for (let i = 0; i < 4; i++) nourriture.push({ x: x + hasard(-14, 14), y: y + hasard(-14, 14) });
    if (nourriture.length > 40) nourriture.splice(0, nourriture.length - 40);
    api.son.ton(520 + hasard(-40, 60), 0.35, 0.05);
    if (api.reduit()) { for (let i = 0; i < 160; i++) avancer(1); dessiner(); } else boucle.demarrer();
  }
  function avancer(dt) {
    for (const k of koi) {
      let cible = null, best = 1e9;
      for (const f of nourriture) { const d = Math.hypot(f.x - k.x, f.y - k.y); if (d < best && d < 260) { best = d; cible = f; } }
      let veut = k.a;
      if (cible) veut = Math.atan2(cible.y - k.y, cible.x - k.x); else { k.t += 0.01 * dt; veut = k.a + Math.sin(k.t) * 0.03; }
      if (k.x < 40) veut = 0; if (k.x > VE.l - 40) veut = Math.PI; if (k.y < 40) veut = Math.PI / 2; if (k.y > VE.h - 40) veut = -Math.PI / 2;
      const da = ((veut - k.a + Math.PI * 3) % TAU) - Math.PI; k.a += borne(da, -0.05, 0.05) * dt;
      const v = (cible ? 1.6 : k.v) * k.s * dt; k.x += Math.cos(k.a) * v; k.y += Math.sin(k.a) * v;
      if (cible && best < 10) { nourriture.splice(nourriture.indexOf(cible), 1); ronds.push({ x: cible.x, y: cible.y, r: 3, o: 0.5 }); }
      k.sp.unshift({ x: k.x, y: k.y }); k.sp.length = 12;
    }
    for (let i = ronds.length - 1; i >= 0; i--) { const r = ronds[i]; r.r += 1.2 * dt; r.o -= 0.012 * dt; if (r.o <= 0) ronds.splice(i, 1); }
  }
  function dessinerKoi(k) {
    const sp = k.sp, s = k.s;
    for (let i = sp.length - 1; i >= 1; i--) { const p = sp[i], w = (1 - i / sp.length) * 9 * s + 1.5; g.fillStyle = i % 4 === 1 ? k.c[1] : k.c[0]; g.beginPath(); g.arc(p.x, p.y, w, 0, TAU); g.fill(); }
    const q = sp[sp.length - 1], q2 = sp[sp.length - 3], ta = Math.atan2(q.y - q2.y, q.x - q2.x);
    g.fillStyle = k.c[0]; g.globalAlpha = 0.8; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x + Math.cos(ta + 0.5) * 12 * s, q.y + Math.sin(ta + 0.5) * 12 * s); g.lineTo(q.x + Math.cos(ta - 0.5) * 12 * s, q.y + Math.sin(ta - 0.5) * 12 * s); g.fill(); g.globalAlpha = 1;
    g.fillStyle = k.c[0]; g.beginPath(); g.ellipse(k.x, k.y, 10 * s, 8 * s, k.a, 0, TAU); g.fill();
    g.fillStyle = k.c[1]; g.beginPath(); g.ellipse(k.x - Math.cos(k.a) * 4, k.y - Math.sin(k.a) * 4, 6 * s, 5 * s, k.a, 0, TAU); g.fill();
  }
  function dessiner() {
    const e = toile.largeur / VE.l; g.save(); g.scale(e, e);
    const sombre = nuit(), gr = g.createRadialGradient(VE.l * 0.5, VE.h * 0.45, 40, VE.l * 0.5, VE.h * 0.5, VE.l * 0.7);
    gr.addColorStop(0, sombre ? '#1E4A55' : '#3A7A82'); gr.addColorStop(1, sombre ? '#0E2630' : '#1F4A57'); g.fillStyle = gr; g.fillRect(0, 0, VE.l, VE.h);
    for (const f of nourriture) { g.fillStyle = '#D2A55E'; g.beginPath(); g.arc(f.x, f.y, 2.6, 0, TAU); g.fill(); }
    for (const k of koi) dessinerKoi(k);
    for (const p of pads) {
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = sombre ? '#2F5E32' : '#4A8742'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, p.r, 0.3, TAU - 0.05); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(p.r * 0.8, 0); g.stroke();
      if (p.f) { g.fillStyle = '#F4B6C2'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(Math.cos(i) * 5 - 6, Math.sin(i) * 5 - 6, 7, 3.5, i, 0, TAU); g.fill(); } g.fillStyle = '#F2C46A'; g.beginPath(); g.arc(-6, -6, 3, 0, TAU); g.fill(); }
      g.restore();
    }
    for (const r of ronds) { g.strokeStyle = `rgba(255,255,255,${r.o})`; g.lineWidth = 2; g.beginPath(); g.arc(r.x, r.y, r.r, 0, TAU); g.stroke(); }
    if (viseur) { g.strokeStyle = 'rgba(247,214,130,.95)'; g.lineWidth = 2.5; g.beginPath(); g.arc(viseur[0], viseur[1], 14, 0, TAU); g.stroke(); }
    g.restore();
  }
  const boucle = creerBoucle((dt) => { avancer(dt / 16.7); dessiner(); });
  const nourrirAuHasard = () => nourrir(hasard(VE.l * 0.2, VE.l * 0.8), hasard(VE.h * 0.2, VE.h * 0.8));
  const echelle = () => VE.l / toile.largeur;
  toile.c.addEventListener('pointerdown', (e) => { if (e.button > 0) return; const [x, y] = toile.position(e); nourrir(x * echelle(), y * echelle()); });
  toile.c.addEventListener('keydown', (e) => {
    if (!viseur) viseur = [VE.l / 2, VE.h / 2];
    const n = fleche(viseur, e.key, 24, VE.l, VE.h);
    if (n) { e.preventDefault(); viseur = n; if (api.reduit() || !boucle.actif()) dessiner(); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); nourrir(viseur[0], viseur[1]); }
  });
  toile.c.addEventListener('blur', () => { viseur = null; if (!boucle.actif()) dessiner(); });
  zone.append(h('div', { class: 'jx-outils' }, bouton('Jeter quelques granulés', 'btn-secondaire', nourrirAuHasard)));
  if (api.reduit()) { for (let i = 0; i < 30; i++) avancer(1); dessiner(); } else boucle.demarrer();
  return { detruire() { boucle.detruire(); toile.detruire(); } };
}

// ============================================================================================ pinceau
const VP = { l: 1000, h: 750 };
const ENCRES = [['Encre', '#1F1D1B'], ['Indigo', '#2C4A7E'], ['Garance', '#A3302A'], ['Mousse', '#4F6B2F']];

export function monterPinceau(zone, api) {
  const calque = document.createElement('canvas'); calque.width = VP.l; calque.height = VP.h;
  const lg = calque.getContext('2d');
  let encre = ENCRES[0][1], lavis = false, sceau = false, trait = null, curseur = [VP.l / 2, VP.h / 2], clavier = false, traitClavier = null;
  const description = h('p', { id: 'jx-desc-pinceau', class: 'jx-consigne' }, 'Peignez à la souris ou au doigt : un geste lent donne un trait épais. Au clavier, flèches pour tracer, Maj et flèches pour déplacer sans tracer, Entrée pour poser le sceau.');
  const toile = creerToile(zone, { ratio: 0.75, label: 'Feuille de papier washi pour peindre à l’encre', description: 'jx-desc-pinceau', surTaille: () => dessiner() });
  zone.append(description);
  const g = toile.g;
  const echelle = () => VP.l / toile.largeur;

  function dessiner() {
    const e = toile.largeur / VP.l; g.save(); g.scale(e, e);
    g.fillStyle = '#F7F0E0'; g.fillRect(0, 0, VP.l, VP.h); g.drawImage(calque, 0, 0);
    if (clavier) { g.strokeStyle = '#A3302A'; g.lineWidth = 3; g.beginPath(); g.arc(curseur[0], curseur[1], 12, 0, TAU); g.stroke(); }
    g.restore();
  }
  function tache(x, y, w) {
    lg.globalAlpha = lavis ? 0.07 : 0.5; lg.fillStyle = encre;
    for (let i = 0; i < 3; i++) { lg.beginPath(); lg.arc(x + hasard(-w * 0.15, w * 0.15), y + hasard(-w * 0.15, w * 0.15), Math.max(0.8, w * hasard(0.8, 1.05)), 0, TAU); lg.fill(); }
    lg.globalAlpha = 1;
  }
  function ligne(a, b, wa, wb) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 1.6)); for (let i = 0; i <= n; i++) { const t = i / n; tache(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, wa + (wb - wa) * t); } }
  function poserSceau(x, y) {
    lg.save(); lg.translate(x, y); lg.rotate(hasard(-0.1, 0.1)); lg.fillStyle = '#A3302A'; lg.globalAlpha = 0.92; lg.fillRect(-30, -30, 60, 60); lg.globalAlpha = 1;
    lg.strokeStyle = '#F7F0E0'; lg.lineWidth = 5; lg.lineCap = 'round'; lg.beginPath(); lg.moveTo(-16, 14); lg.quadraticCurveTo(-6, -22, 12, -14); lg.moveTo(-14, -2); lg.lineTo(16, 18); lg.stroke(); lg.restore();
    api.son.ton(160, 0.3, 0.07); dessiner();
  }
  const dansFeuille = (p) => [borne(p[0], 0, VP.l), borne(p[1], 0, VP.h)];
  toile.c.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return; const p = dansFeuille(toile.position(e).map((v) => v * echelle())); clavier = false;
    if (sceau) { poserSceau(p[0], p[1]); return; }
    try { toile.c.setPointerCapture(e.pointerId); } catch { /* capture indisponible */ }
    trait = { p, w: 10, t: e.timeStamp }; tache(p[0], p[1], 10); dessiner();
  });
  toile.c.addEventListener('pointermove', (e) => {
    if (!trait) return; const p = dansFeuille(toile.position(e).map((v) => v * echelle())), d = Math.hypot(p[0] - trait.p[0], p[1] - trait.p[1]);
    const v = d / Math.max(1, e.timeStamp - trait.t), w = borne(trait.w * 0.7 + (22 - v * 14) * 0.3, 2.5, 26);
    ligne(trait.p, p, trait.w, w); trait = { p, w, t: e.timeStamp }; dessiner();
  });
  const fin = () => { trait = null; };
  toile.c.addEventListener('pointerup', fin); toile.c.addEventListener('pointercancel', fin);
  toile.c.addEventListener('focus', () => { try { clavier = toile.c.matches(':focus-visible'); } catch { clavier = true; } dessiner(); });
  toile.c.addEventListener('blur', () => { clavier = false; traitClavier = null; dessiner(); });
  toile.c.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poserSceau(curseur[0], curseur[1]); return; }
    const n = fleche(curseur, e.key, e.shiftKey ? 50 : 24, VP.l, VP.h);
    if (!n) return;
    e.preventDefault(); clavier = true;
    if (!e.shiftKey) { if (traitClavier) ligne(traitClavier, n, 11, 11); else tache(curseur[0], curseur[1], 11); traitClavier = n; } else traitClavier = null;
    curseur = n; dessiner();
  });
  toile.c.addEventListener('keyup', (e) => { if (e.key.startsWith('Arrow') || e.key === 'Shift') traitClavier = null; });

  const boutonsEncre = ENCRES.map(([nom, c], i) => h('button', { type: 'button', class: 'btn btn-secondaire jx-encre', 'aria-pressed': String(i === 0), dataset: { c }, on: { click: () => { encre = c; boutonsEncre.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.c === c))); } } }, h('span', { class: `jx-pastille jx-p${i}`, 'aria-hidden': 'true' }), nom));
  const bLavis = h('button', { type: 'button', class: 'btn btn-secondaire', 'aria-pressed': 'false', on: { click: (e) => { lavis = !lavis; e.currentTarget.setAttribute('aria-pressed', String(lavis)); } } }, 'Lavis');
  const bSceau = h('button', { type: 'button', class: 'btn btn-secondaire', 'aria-pressed': 'false', on: { click: (e) => { sceau = !sceau; e.currentTarget.setAttribute('aria-pressed', String(sceau)); api.annoncer(sceau ? 'Sceau : touchez la feuille pour le poser.' : 'Pinceau repris.'); } } }, 'Sceau');
  const bEnso = bouton('Tracer un ensō', 'btn-secondaire', () => {
    const pts = ensoAuto(0.5, VP.h / VP.l / 2, 0.2 + Math.random() * 0.04), sauve = [lavis, encre]; lavis = false;
    let prec = null; for (const p of pts) { const q = [p[0] * VP.l, p[1] * VP.l], w = Math.max(2, (p[2] ?? 0.016) * VP.l * 0.6); if (prec) ligne(prec.q, q, prec.w, w); prec = { q, w }; }
    [lavis, encre] = sauve; dessiner(); api.annoncer('Un ensō est tracé.');
  });
  const bNouvelle = bouton('Nouvelle feuille', 'btn-secondaire', () => { lg.clearRect(0, 0, VP.l, VP.h); dessiner(); api.annoncer('Feuille vierge.'); });
  const bSauver = bouton('Enregistrer l’image', 'btn-secondaire', () => {
    const sortie = document.createElement('canvas'); sortie.width = VP.l; sortie.height = VP.h; const sg = sortie.getContext('2d');
    sg.fillStyle = '#F7F0E0'; sg.fillRect(0, 0, VP.l, VP.h); sg.drawImage(calque, 0, 0);
    sortie.toBlob((b) => { if (!b) { api.annoncer('L’image n’a pas pu être enregistrée.'); return; } const u = URL.createObjectURL(b), a = h('a', { href: u, download: 'kotonoha-pinceau.png' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); api.annoncer('Image enregistrée sur cet appareil.'); }, 'image/png');
  });
  zone.append(h('div', { class: 'jx-outils', role: 'toolbar', 'aria-label': 'Outils du pinceau' }, ...boutonsEncre, bLavis, bSceau, bEnso, bNouvelle, bSauver));
  dessiner();
  return { detruire() { toile.detruire(); } };
}

// ============================================================================================ ricochets
export function monterRicochets(zone, api) {
  const V = SCENE_R, eau = V.hauteur * EAU;
  let angle = 0.14, force = 0.6, vol = null, ronds = [], oiseaux = Array.from({ length: 3 }, (_, i) => ({ x: i * 280, y: 80 + i * 24 })), glisse = null, fini = null;
  const description = h('p', { id: 'jx-desc-ricochets', class: 'jx-consigne' }, 'Tirez le galet vers l’arrière puis relâchez, ou réglez l’angle et la force avec les curseurs. Un angle rasant fait plus de rebonds. Au clavier, flèches pour régler, Espace pour lancer.');
  const toile = creerToile(zone, { label: 'Un lac au soir, un galet à lancer sur l’eau', description: 'jx-desc-ricochets', surTaille: () => dessiner() });
  zone.append(description);
  const g = toile.g, statut = h('p', { class: 'jx-statut', role: 'status', 'aria-live': 'polite' }, 'Prêt à lancer.');
  const curA = h('input', { type: 'range', id: 'jx-angle', min: '0.02', max: '0.9', step: '0.02', value: String(angle), on: { input: (e) => { angle = Number(e.target.value); if (!vol) dessiner(); } } });
  const curF = h('input', { type: 'range', id: 'jx-force', min: '0.1', max: '1', step: '0.05', value: String(force), on: { input: (e) => { force = Number(e.target.value); if (!vol) dessiner(); } } });
  const depart = () => ({ x: V.departX, y: eau - 10 });

  function lancer() {
    if (vol) return;
    const sim = simulerLancer(angle, force); fini = sim; ronds = [];
    if (api.reduit()) { for (const p of sim.points) if (p.rebond) ronds.push({ x: p.x, r: 14, o: 0.6 }); vol = null; conclure(sim); dessiner(); return; }
    vol = { sim, i: 0, acc: 0 }; boucle.demarrer();
  }
  function conclure(sim) {
    const n = sim.rebonds;
    statut.textContent = fr(sim.fin === 'rive' ? `${n} rebond${n > 1 ? 's' : ''}, jusqu’à l’autre rive. Encore un${NBSP}?` : n ? `${n} rebond${n > 1 ? 's' : ''}. Encore un${NBSP}?` : 'Plouf. Essayez un angle plus rasant.');
    vol = null;
  }
  const NBSP = ' ';
  function image(dt) {
    if (vol) {
      vol.acc += dt / 16.7;
      while (vol.acc >= 1 && vol.i < vol.sim.points.length - 1) { vol.acc -= 1; vol.i++; const p = vol.sim.points[vol.i]; if (p.rebond) { ronds.push({ x: p.x, r: 4, o: 0.8 }); api.son.ton(700 + vol.i * 0.5, 0.12, 0.05); } }
      if (vol.i >= vol.sim.points.length - 1) { const f = vol.sim; if (f.fin === 'plouf') api.son.ton(180, 0.3, 0.06); conclure(f); }
    }
    for (let i = ronds.length - 1; i >= 0; i--) { const r = ronds[i]; r.r += 0.9 * dt / 16.7; r.o -= 0.013 * dt / 16.7; if (r.o <= 0) ronds.splice(i, 1); }
    for (const o of oiseaux) o.x = (o.x + 0.4 * dt / 16.7) % (V.largeur + 40);
    dessiner();
    if (!vol && !ronds.length && !oiseaux.length) boucle.arreter();
  }
  function dessiner() {
    const e = toile.largeur / V.largeur; g.save(); g.scale(e, e); const sombre = nuit();
    const ciel = g.createLinearGradient(0, 0, 0, eau); ciel.addColorStop(0, sombre ? '#241E3A' : '#F2C4A0'); ciel.addColorStop(1, sombre ? '#4A3A52' : '#F5E6CE'); g.fillStyle = ciel; g.fillRect(0, 0, V.largeur, eau);
    g.fillStyle = sombre ? '#E8DCB8' : '#F0C468'; g.beginPath(); g.arc(V.largeur * 0.8, eau - 40, 38, 0, TAU); g.fill();
    g.fillStyle = sombre ? '#2A3350' : '#7C8DA6'; g.beginPath(); g.moveTo(0, eau); g.lineTo(V.largeur * 0.25, eau - 90); g.lineTo(V.largeur * 0.45, eau - 25); g.lineTo(V.largeur * 0.62, eau - 115); g.lineTo(V.largeur, eau - 40); g.lineTo(V.largeur, eau); g.fill();
    const lac = g.createLinearGradient(0, eau, 0, V.hauteur); lac.addColorStop(0, sombre ? '#27475A' : '#5C8FA3'); lac.addColorStop(1, sombre ? '#10222E' : '#2E5568'); g.fillStyle = lac; g.fillRect(0, eau, V.largeur, V.hauteur - eau);
    g.fillStyle = sombre ? '#6E624A' : '#B9A27A'; g.beginPath(); g.moveTo(0, eau - 5); g.quadraticCurveTo(100, eau - 14, 150, V.hauteur); g.lineTo(0, V.hauteur); g.fill();
    g.strokeStyle = sombre ? '#8A8AA0' : '#4A4A5A'; g.lineWidth = 2;
    for (const o of oiseaux) { g.beginPath(); g.moveTo(o.x - 7, o.y); g.quadraticCurveTo(o.x - 3, o.y - 5, o.x, o.y); g.quadraticCurveTo(o.x + 3, o.y - 5, o.x + 7, o.y); g.stroke(); }
    for (const r of ronds) { g.strokeStyle = `rgba(255,255,255,${r.o})`; g.lineWidth = 2; g.beginPath(); g.ellipse(r.x, eau + 5, r.r, r.r * 0.25, 0, 0, TAU); g.stroke(); }
    const s0 = depart();
    if (vol) { const p = vol.sim.points[vol.i]; g.fillStyle = '#4F493F'; g.beginPath(); g.ellipse(p.x, Math.min(p.y, eau), 8, 4.5, 0, 0, TAU); g.fill(); }
    else {
      g.fillStyle = '#4F493F'; g.beginPath(); g.ellipse(s0.x, s0.y, 8, 4.5, 0, 0, TAU); g.fill();
      const a = glisse ? glisse.a : angle, p = glisse ? glisse.p : force, L = 50 + p * 100;
      g.strokeStyle = sombre ? 'rgba(240,230,210,.7)' : 'rgba(31,29,27,.55)'; g.setLineDash([5, 6]); g.lineWidth = 2.5; g.beginPath(); g.moveTo(s0.x, s0.y); g.lineTo(s0.x + Math.cos(a) * L, s0.y - Math.sin(a) * L); g.stroke(); g.setLineDash([]);
      if (api.reduit() && fini) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); fini.points.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y))); g.stroke(); }
    }
    g.restore();
  }
  const boucle = creerBoucle(image);
  const echelle = () => V.largeur / toile.largeur;
  toile.c.addEventListener('pointerdown', (e) => { if (vol || e.button > 0) return; try { toile.c.setPointerCapture(e.pointerId); } catch { /* rien */ } const o = toile.position(e).map((v) => v * echelle()); glisse = { o, a: angle, p: force }; });
  toile.c.addEventListener('pointermove', (e) => {
    if (!glisse) return; const q = toile.position(e).map((v) => v * echelle()), dx = glisse.o[0] - q[0], dy = q[1] - glisse.o[1];
    glisse.a = borne(Math.atan2(dy, Math.max(1, dx)), 0.02, 0.9); glisse.p = borne(Math.hypot(dx, dy) / 200, 0.1, 1); dessiner();
  });
  toile.c.addEventListener('pointerup', () => { if (!glisse) return; angle = glisse.a; force = glisse.p; curA.value = String(angle); curF.value = String(force); glisse = null; lancer(); });
  toile.c.addEventListener('pointercancel', () => { glisse = null; dessiner(); });
  toile.c.addEventListener('keydown', (e) => {
    const m = { ArrowUp: () => { angle = Math.min(0.9, angle + 0.04); }, ArrowDown: () => { angle = Math.max(0.02, angle - 0.04); }, ArrowRight: () => { force = Math.min(1, force + 0.05); }, ArrowLeft: () => { force = Math.max(0.1, force - 0.05); }, ' ': lancer, Enter: lancer }[e.key];
    if (!m) return; e.preventDefault(); m(); curA.value = String(angle); curF.value = String(force); if (!vol) dessiner();
  });
  zone.append(h('div', { class: 'jx-outils jx-reglages' },
    h('div', { class: 'sd-champ' }, h('label', { for: 'jx-angle' }, 'Angle (plus petit : plus rasant)'), curA),
    h('div', { class: 'sd-champ' }, h('label', { for: 'jx-force' }, 'Force'), curF),
    bouton('Lancer le galet', 'btn-principal', lancer)), statut);
  dessiner();
  if (!api.reduit()) boucle.demarrer(); // oiseaux et rides
  return { detruire() { boucle.detruire(); toile.detruire(); } };
}
