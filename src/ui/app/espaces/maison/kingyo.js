// KOTONOHA 2 · « Kingyo-sukui » : la pêche aux poissons rouges du stand de fête, dans la maison. On plonge la poi (raquette de
// papier) sous un poisson et on la relève : le papier mouillé s'use, et se déchire si l'on va trop vite. Trois poi par partie.
// À la souris, au doigt ou au clavier (flèches pour déplacer, Espace pour plonger et relever). Record gardé sur l'appareil.
import { R } from './decor.js';

const CLE = 'kotonoha.maison.kingyo';
export const L = 160, H = 100, POIS = 3, RAYON = 9;
const BAC = { x: 8, y: 22, w: 144, h: 72 };

export function lireRecord(stock = globalThis.localStorage) {
  try { const n = Number(JSON.parse(stock?.getItem(CLE) ?? 'null')?.record); return Number.isInteger(n) && n >= 0 && n < 1000 ? n : 0; } catch { return 0; }
}
/** Usure du papier pendant `dt` secondes sous l'eau, à la vitesse `v` (pixels par seconde). */
export const usure = (dt, v) => dt * (0.09 + Math.min(v, 400) * 0.0016);
/** Chance d'attraper un poisson : le papier doit tenir ; les gros poissons sont plus durs. */
export const chance = (papier, gros) => Math.max(0, Math.min(0.95, papier * (gros ? 0.75 : 1.05)));

function poissons(hasard) {
  const sortes = [['#E8463C', '#FF8A5A', false], ['#E8463C', '#FF8A5A', false], ['#F2EEE6', '#E8463C', false], ['#2A2420', '#5E6470', true], ['#E8702A', '#F2C9A0', false], ['#E8463C', '#F2EEE6', true]];
  return Array.from({ length: 11 }, (_, i) => {
    const [c, c2, gros] = sortes[i % sortes.length], a = hasard() * Math.PI * 2;
    return { x: BAC.x + 12 + hasard() * (BAC.w - 24), y: BAC.y + 10 + hasard() * (BAC.h - 20), a, v: 10 + hasard() * 14, c, c2, gros, pris: false, tour: hasard() * 6 };
  });
}

export function monterKingyo(zone, api) {
  const { h, jaFurigana } = api;
  let ps = [], poi = { x: L / 2, y: H / 2, dans: false, papier: 1, px: L / 2, py: H / 2 }, reste = POIS, pris = 0, fini = true, anim = 0, avant = 0, record = lireRecord(), commence = false;
  const canvas = h('canvas', { class: 'mj-image mj-kingyo', width: L, height: H, tabindex: '0', role: 'application',
    'aria-label': 'Le bac aux poissons rouges. Flèches : déplacer la poi ; Espace : plonger puis relever.', 'aria-describedby': 'mj-kg-etat' });
  const g = canvas.getContext('2d');
  const etat = h('p', { id: 'mj-kg-etat', class: 'mj-compte', 'aria-live': 'polite' });
  const bPlonger = h('button', { type: 'button', class: 'btn btn-principal', 'data-action': 'kg-plonger', on: { click: () => (poi.dans ? relever() : plonger()) } }, 'Plonger la poi');
  const bJouer = h('button', { type: 'button', class: 'btn btn-principal', 'data-action': 'kg-jouer', on: { click: () => nouvelle() } }, 'Jouer');
  const corps = h('div', { class: 'mj-vn' },
    h('p', { class: 'mj-titre-jeu' }, 'Kingyo-sukui'),
    h('div', { class: 'mj-bulle' }, h('p', { class: 'mj-nom' }, 'Le forain'), jaFurigana('金魚{きんぎょ}すくい、やってるよ！', 'p', { class: 'mj-ja' }),
      h('p', { class: 'mj-texte' }, '« La pêche aux poissons rouges, venez essayer ! Plongez la poi sous un poisson, relevez-la doucement. Si vous allez trop vite, le papier se déchire. Les gros sont plus durs ! »')),
    etat, h('div', { class: 'mj-choix' }, bJouer, bPlonger));
  zone.replaceChildren(h('div', { class: 'mj-cadre' }, canvas), corps);

  const mettreAJour = () => {
    etat.textContent = fini ? (commence ? `Partie finie : ${pris} poisson${pris > 1 ? 's' : ''}. Record : ${record}.` : `Record : ${record} poisson${record > 1 ? 's' : ''}.`)
      : `Poissons : ${pris} · poi restantes : ${reste} · papier : ${Math.round(poi.papier * 100)} %`;
    bPlonger.hidden = fini; bJouer.hidden = !fini; bJouer.textContent = commence ? 'Rejouer' : 'Jouer';
    bPlonger.textContent = poi.dans ? 'Relever la poi' : 'Plonger la poi';
  };
  function nouvelle() {
    ps = poissons(Math.random); reste = POIS; pris = 0; fini = false; commence = true;
    poi = { x: L / 2, y: H / 2, dans: false, papier: 1, px: L / 2, py: H / 2 };
    mettreAJour(); canvas.focus(); api.son?.('plouf');
  }
  function plonger() { if (fini || poi.dans) return; poi.dans = true; api.son?.('plouf'); mettreAJour(); }
  function relever() {
    if (!poi.dans) return;
    poi.dans = false;
    const proches = ps.filter((f) => !f.pris && Math.hypot(f.x - poi.x, f.y - poi.y) < RAYON).sort((a, b) => Math.hypot(a.x - poi.x, a.y - poi.y) - Math.hypot(b.x - poi.x, b.y - poi.y));
    const f = proches[0];
    if (f) {
      poi.papier -= f.gros ? 0.22 : 0.12;
      if (Math.random() < chance(poi.papier + (f.gros ? 0.22 : 0.12), f.gros) && poi.papier > 0) { f.pris = true; pris += 1; api.dire(`Attrapé ! ${pris} poisson${pris > 1 ? 's' : ''}.`); api.son?.('juste'); }
      else api.dire('Il a glissé !');
    }
    if (poi.papier <= 0) dechirer(); else mettreAJour();
  }
  function dechirer() {
    reste -= 1; api.son?.('dechire');
    if (reste <= 0 || ps.every((f) => f.pris)) terminer();
    else { poi.papier = 1; poi.dans = false; api.dire(`La poi est déchirée. Encore ${reste}.`); mettreAJour(); }
  }
  function terminer() {
    fini = true; poi.dans = false;
    if (pris > record) { record = pris; try { localStorage.setItem(CLE, JSON.stringify({ record })); } catch { /* en mémoire */ } }
    api.dire(`Partie finie : ${pris} poisson${pris > 1 ? 's' : ''}.`); mettreAJour(); bJouer.focus();
  }

  function pas(dt) {
    const lent = api.reduit() ? 0.5 : 1;
    for (const f of ps) {
      if (f.pris) continue;
      f.tour -= dt; if (f.tour < 0) { f.a += (Math.random() - 0.5) * 2.2; f.tour = 1 + Math.random() * 3; }
      const d = Math.hypot(f.x - poi.x, f.y - poi.y);
      if (poi.dans && d < 18) f.a = Math.atan2(f.y - poi.y, f.x - poi.x) * 0.3 + f.a * 0.7; // il s'écarte un peu de la poi
      f.x += Math.cos(f.a) * f.v * dt * lent; f.y += Math.sin(f.a) * f.v * dt * lent * 0.7;
      if (f.x < BAC.x + 6 || f.x > BAC.x + BAC.w - 6) { f.a = Math.PI - f.a; f.x = Math.max(BAC.x + 6, Math.min(BAC.x + BAC.w - 6, f.x)); }
      if (f.y < BAC.y + 5 || f.y > BAC.y + BAC.h - 5) { f.a = -f.a; f.y = Math.max(BAC.y + 5, Math.min(BAC.y + BAC.h - 5, f.y)); }
    }
    if (poi.dans && !fini) {
      const v = Math.hypot(poi.x - poi.px, poi.y - poi.py) / Math.max(dt, 0.001);
      poi.papier -= usure(dt, v);
      if (poi.papier <= 0) { poi.papier = 0; dechirer(); }
      else if (Math.random() < dt * 4) mettreAJour();
    }
    poi.px = poi.x; poi.py = poi.y;
  }
  function dessiner(t) {
    if (!g) return;
    R(g, 0, 0, L, H, '#1E1A33'); for (let x = 0; x < L; x += 20) { R(g, x + 8, 4, 5, 6, '#E8703A'); R(g, x + 9, 5, 3, 4, '#FFD08A'); }
    R(g, 0, 14, L, 4, '#A3302A'); R(g, 0, 14, L, 1, '#D9584F');
    R(g, BAC.x - 3, BAC.y - 3, BAC.w + 6, BAC.h + 6, '#2C4A7E'); R(g, BAC.x, BAC.y, BAC.w, BAC.h, '#3B6E8C');
    for (let y = BAC.y; y < BAC.y + BAC.h; y += 6) R(g, BAC.x + ((y * 7 + Math.floor(t * 8)) % 30), y, 10, 1, '#4E86A6');
    for (const f of ps) {
      if (f.pris) continue;
      const dx = Math.cos(f.a) >= 0 ? 1 : -1, x = Math.round(f.x), y = Math.round(f.y), s = f.gros ? 1 : 0, q = Math.sin(t * 10 + f.tour) > 0 ? 1 : 0;
      R(g, x - 3 - s, y - 1 - s, 6 + s * 2, 3 + s * 2, f.c); R(g, x - 1, y - 1, 2, 1, f.c2);
      R(g, x - dx * (4 + s) - (dx < 0 ? 1 : 0), y - 1 - q, 2, 3 + q, f.c2);
      R(g, x + dx * (2 + s) - (dx < 0 ? 1 : 0), y - 1, 1, 1, '#0E0B1C');
    }
    if (!fini) {
      const x = Math.round(poi.x), y = Math.round(poi.y), r = RAYON;
      g.globalAlpha = poi.dans ? 0.55 : 0.9;
      g.fillStyle = poi.papier > 0.5 ? '#F2EEE6' : poi.papier > 0.2 ? '#D8D2C2' : '#B8B0A0';
      g.beginPath(); g.arc(x, y, r - 1, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1; g.strokeStyle = '#E8467C'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
      R(g, x + r - 1, y + r - 2, 2, 2, '#E8467C'); for (let k = 0; k < 8; k++) R(g, x + r + k, y + r - 1 + k, 2, 2, '#E8467C');
    }
    R(g, L - 26, 2, 24, 10, '#F2EEE6'); R(g, L - 25, 3, 22, 8, '#A8D0DC');
    for (let k = 0; k < Math.min(pris, 10); k++) R(g, L - 24 + (k % 5) * 4, 4 + Math.floor(k / 5) * 3, 3, 2, '#E8463C');
  }
  function boucle(ms) {
    const dt = avant ? Math.min(0.05, (ms - avant) / 1000) : 0; avant = ms;
    pas(dt); dessiner(ms / 1000); anim = requestAnimationFrame(boucle);
  }
  const versCanvas = (e) => { const b = canvas.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * L, ((e.clientY - b.top) / b.height) * H]; };
  const borner = () => { poi.x = Math.max(BAC.x, Math.min(BAC.x + BAC.w, poi.x)); poi.y = Math.max(BAC.y, Math.min(BAC.y + BAC.h, poi.y)); };
  canvas.addEventListener('pointermove', (e) => { [poi.x, poi.y] = versCanvas(e); borner(); });
  canvas.addEventListener('pointerdown', (e) => { [poi.x, poi.y] = versCanvas(e); borner(); poi.px = poi.x; poi.py = poi.y; try { canvas.setPointerCapture(e.pointerId); } catch { /* sans capture */ } plonger(); });
  canvas.addEventListener('pointerup', () => relever());
  canvas.addEventListener('pointercancel', () => relever());
  canvas.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
    if (d) { e.preventDefault(); poi.x += d[0]; poi.y += d[1]; borner(); return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (fini) nouvelle(); else if (!e.repeat) (poi.dans ? relever() : plonger()); }
  });
  const demarrer = () => { cancelAnimationFrame(anim); avant = 0; anim = requestAnimationFrame(boucle); };
  mettreAJour(); dessiner(0); demarrer();
  return { detruire() { cancelAnimationFrame(anim); anim = 0; }, pause() { cancelAnimationFrame(anim); anim = 0; }, reprendre: demarrer };
}
