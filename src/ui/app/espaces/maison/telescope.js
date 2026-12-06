// KOTONOHA 2 · le télescope du toit : cinq vues de Tokyo et de ses environs dans l'oculaire (canvas rond, pixel art animé),
// chacune avec une courte légende et ses mots japonais. Mouvement réduit : image fixe.
import { h, jaFurigana, fr, melange as melangeTexte } from '../../dom.js';

const T = 96;
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const bruit = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** Les vues : id, titre, mot japonais, légende, mots, dessin. */
export const VUES = Object.freeze([
  {
    id: 'tour', titre: 'La tour de Tokyo', ja: '東京{とうきょう}タワー',
    texte: 'Haute de 333 mètres, la tour rouge et blanche est ouverte depuis 1958. Ses couleurs suivent les règles de sécurité aérienne ; le soir, elle s’éclaire d’orange.',
    mots: [['東京{とうきょう}タワー', 'la tour de Tokyo'], ['展望台{てんぼうだい}', 'plateforme d’observation']],
    peindre(g, t) {
      ciel(g, '#0E0B22', '#3A2466'); etoiles(g, t);
      for (let y = 0; y < 80; y++) { const l = Math.round(1 + y * 0.22); R(g, 48 - l, 14 + y, l * 2 + 1, 1, Math.floor(y / 8) % 2 ? '#FEFAE0' : '#E8743C'); }
      R(g, 48, 4, 1, 10, '#C9C2B5'); R(g, 40, 40, 17, 4, '#E8743C'); R(g, 36, 66, 25, 4, '#E8743C');
      if (Math.sin(t * 3) > 0) R(g, 48, 3, 1, 1, '#E8467C');
      immeubles(g, t, 0.4);
    },
  },
  {
    id: 'skytree', titre: 'La Tokyo Skytree', ja: '東京{とうきょう}スカイツリー',
    texte: 'Avec ses 634 mètres, c’est la plus haute tour du Japon (2012). Par jeu de mots, on lit le nombre 6-3-4 « mu-sa-shi », comme Musashi, l’ancienne province où se trouve Tokyo.',
    mots: [['六三四{むさし}', '6-3-4 lu « mu-sa-shi » par jeu de mots (d’ordinaire ろくさんよん)'], ['高{たか}い', 'haut']],
    peindre(g, t) {
      ciel(g, '#1E1A33', '#7B5CD6'); etoiles(g, t);
      for (let y = 0; y < 90; y++) { const l = y < 26 ? 0 : Math.round((y - 26) * 0.09); R(g, 48 - l, 6 + y, l * 2 + 1, 1, '#A8D0DC'); }
      R(g, 44, 34, 9, 3, '#4FD8E8'); R(g, 43, 48, 11, 4, Math.sin(t * 2) > 0 ? '#7B5CD6' : '#E8467C');
      immeubles(g, t, 0.5);
    },
  },
  {
    id: 'fuji', titre: 'Le mont Fuji, au loin', ja: '富士山{ふじさん}',
    texte: 'À une centaine de kilomètres, le Fuji (3 776 mètres) se voit de Tokyo par temps clair, surtout les matins d’hiver, quand l’air est sec.',
    mots: [['富士山{ふじさん}', 'le mont Fuji'], ['晴{は}れ', 'beau temps'], ['冬{ふゆ}', 'hiver']],
    peindre(g, t) {
      ciel(g, '#8FB3D9', '#F2C9A0');
      for (let y = 0; y < 50; y++) { const l = Math.round(4 + y * 1.6); R(g, 48 - l, 30 + y, l * 2, 1, y < 14 ? '#FFFFFF' : y % 2 ? '#5B6B9A' : '#6A7AA8'); }
      R(g, 0, 80, T, 16, '#8A9A5B');
      for (let i = 0; i < 3; i++) { const x = ((bruit(i) * 120 + t * 4) % 120) - 20; R(g, x, 18 + i * 6, 18, 2, 'rgba(255,255,255,0.8)'); }
    },
  },
  {
    id: 'lune', titre: 'La lune', ja: '月{つき}',
    texte: 'Au Japon, on voit sur la lune un lapin qui pile du mochi. À la mi-automne, on la contemple : c’est 月見{つきみ}, avec des boulettes de riz et des tiges de susuki, l’herbe de la pampa.',
    mots: [['月{つき}', 'lune'], ['月見{つきみ}', 'contemplation de la lune'], ['兎{うさぎ}', 'lapin']],
    peindre(g, t) {
      ciel(g, '#0E0B22', '#1E1A33'); etoiles(g, t);
      for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) if (x * x + y * y <= 900) R(g, 48 + x, 48 + y, 1, 1, (bruit(x * 31 + y * 17) > 0.86) ? '#D8CFA8' : '#FFE8A3');
      for (const [x, y, r] of [[38, 40, 5], [58, 54, 7], [50, 34, 3], [40, 60, 4]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) R(g, x + i, y + j, 1, 1, '#E2D6A0');
    },
  },
  {
    id: 'shibuya', titre: 'Le carrefour de Shibuya', ja: '渋谷{しぶや}',
    texte: 'Au feu vert, des centaines de piétons traversent en même temps, dans tous les sens : c’est le carrefour « scramble », スクランブル交差点{こうさてん}, devant la gare.',
    mots: [['交差点{こうさてん}', 'carrefour'], ['信号{しんごう}', 'feu de signalisation'], ['渡{わた}る', 'traverser']],
    peindre(g, t) {
      R(g, 0, 0, T, T, '#3A3F4A');
      for (let i = 0; i < 12; i++) { R(g, 8 + i * 7, 20, 4, 12, '#E9E2CF'); R(g, 8 + i * 7, 64, 4, 12, '#E9E2CF'); }
      for (let i = 0; i < 12; i++) { R(g, 20, 8 + i * 7, 12, 4, '#E9E2CF'); R(g, 64, 8 + i * 7, 12, 4, '#E9E2CF'); }
      const vert = Math.floor(t / 5) % 2 === 0 || !t;
      for (let i = 0; i < 46; i++) {
        const a = bruit(i) * Math.PI * 2, d = vert ? ((t * 6 + bruit(i + 3) * 60) % 70) - 35 : 40 + bruit(i + 5) * 4;
        R(g, 48 + Math.cos(a) * d, 48 + Math.sin(a) * d, 2, 2, ['#A3302A', '#2C4A7E', '#E9C46A', '#FEFAE0', '#606C38'][i % 5]);
      }
      R(g, 4, 4, 4, 4, vert ? '#8DB36B' : '#D9584F');
    },
  },
]);

function ciel(g, a, b) { const gr = g.createLinearGradient(0, 0, 0, T); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, T, T); }
function etoiles(g, t) { for (let i = 0; i < 18; i++) R(g, bruit(i) * T, bruit(i + 7) * T * 0.6, 1, 1, Math.sin(t * 2 + i) > 0.3 ? '#FFFFFF' : '#7B5CD6'); }
function immeubles(g, t, part) {
  for (let i = 0; i < 12; i++) {
    const w = 6 + Math.round(bruit(i) * 6), h = 10 + Math.round(bruit(i + 2) * 24 * part), x = i * 8;
    R(g, x, T - h, w, h, '#1E1A33');
    for (let y = T - h + 2; y < T; y += 3) for (let k = x + 1; k < x + w - 1; k += 2) if (bruit(k * 3 + y) > 0.6) R(g, k, y, 1, 1, Math.sin(t + k) > 0.9 ? '#4FD8E8' : '#FFE8A3');
  }
}

/** Panneau du télescope : oculaire animé, choix de la vue, légende. */
export function telescope() {
  const cv = document.createElement('canvas');
  cv.width = T; cv.height = T; cv.className = 'mai-oculaire'; cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  const legende = h('div', { class: 'mai-tel-legende', 'aria-live': 'polite' });
  let vue = VUES[0], raf = 0, vivant = true, debut = performance.now();
  const fige = () => document.documentElement.dataset.mouvement === 'reduit' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const dessiner = () => {
    if (!g) return;
    const t = fige() ? 0 : (performance.now() - debut) / 1000;
    g.save(); g.clearRect(0, 0, T, T); g.beginPath(); g.arc(T / 2, T / 2, T / 2, 0, Math.PI * 2); g.clip();
    vue.peindre(g, t);
    const gr = g.createRadialGradient(T / 2, T / 2, T * 0.3, T / 2, T / 2, T / 2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)');
    g.fillStyle = gr; g.fillRect(0, 0, T, T); g.restore();
  };
  const boucle = () => { if (!vivant) return; if (cv.isConnected) dessiner(); raf = requestAnimationFrame(boucle); };
  const majLegende = () => legende.replaceChildren(
    h('h3', {}, vue.titre, ' · ', jaFurigana(vue.ja, 'span', { class: 'mai-ja' })),
    h('p', {}, melangeTexte(fr(vue.texte))),
    h('dl', { class: 'mai-mots' }, vue.mots.flatMap(([j, s]) => [h('dt', {}, jaFurigana(j)), h('dd', {}, s)])));
  const choix = h('div', { class: 'mai-choix-liste', role: 'radiogroup', 'aria-label': 'Que regarder ?' }, VUES.map((v, i) => h('label', { class: i ? 'mai-choix' : 'mai-choix mai-choix-on' },
    h('input', { type: 'radio', name: 'mai-telescope', value: v.id, checked: i === 0, 'data-choix': `mai-telescope:${v.id}`, on: { change: () => {
      vue = v; majLegende(); dessiner();
      for (const l of choix.querySelectorAll('label')) l.classList.toggle('mai-choix-on', l.querySelector('input').checked);
    } } }), h('span', { class: 'mai-choix-nom' }, v.titre))));
  majLegende(); dessiner();
  if (!fige()) raf = requestAnimationFrame(boucle);
  return {
    element: h('div', { class: 'mai-telescope' }, h('div', { class: 'mai-tel-oculaire' }, cv), h('div', { class: 'mai-tel-corps' }, choix, legende)),
    arreter() { vivant = false; cancelAnimationFrame(raf); },
  };
}
