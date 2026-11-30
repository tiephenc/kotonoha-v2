// KOTONOHA 2 · espace Écoute : la scène d'en-tête, une engawa (véranda de bois) au crépuscule avec un poste de radio et un chōchin.
// Illustration originale, construite par nœuds SVG (aucun style en ligne : les couleurs viennent de ecoute.css), purement décorative.
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const c of enfants.flat()) if (c) el.append(c);
  return el;
};
const g = (cls, ...e) => s('g', { class: cls }, ...e);

/** Poste de radio de bois : haut-parleur à lamelles, cadran, deux boutons. Aiguille réglable par CSS (classe `ea-aiguille`). */
export function posteRadio(attrs = {}) {
  const lamelles = [0, 1, 2, 3, 4, 5].map((i) => s('line', { x1: 26, y1: 30 + i * 7, x2: 78, y2: 30 + i * 7, class: 'ea-lamelle' }));
  return s('svg', { viewBox: '0 0 160 100', class: 'ea-radio', 'aria-hidden': 'true', focusable: 'false', ...attrs },
    s('rect', { x: 4, y: 12, width: 152, height: 84, rx: 9, class: 'ea-bois' }),
    s('rect', { x: 4, y: 12, width: 152, height: 84, rx: 9, class: 'ea-cadre' }),
    s('line', { x1: 40, y1: 12, x2: 40, y2: 4, class: 'ea-antenne' }), s('line', { x1: 40, y1: 4, x2: 104, y2: -6, class: 'ea-antenne' }),
    s('rect', { x: 18, y: 24, width: 68, height: 56, rx: 4, class: 'ea-toile' }), ...lamelles,
    s('rect', { x: 96, y: 24, width: 48, height: 22, rx: 3, class: 'ea-cadran' }),
    s('line', { x1: 102, y1: 40, x2: 138, y2: 40, class: 'ea-graduation' }),
    s('line', { x1: 118, y1: 28, x2: 118, y2: 42, class: 'ea-aiguille' }),
    s('circle', { cx: 108, cy: 66, r: 9, class: 'ea-bouton' }), s('circle', { cx: 132, cy: 66, r: 9, class: 'ea-bouton' }),
    s('line', { x1: 108, y1: 59, x2: 108, y2: 64, class: 'ea-repere' }), s('line', { x1: 132, y1: 59, x2: 134, y2: 64, class: 'ea-repere' }),
    s('rect', { x: 14, y: 96, width: 14, height: 5, rx: 1, class: 'ea-pied' }), s('rect', { x: 132, y: 96, width: 14, height: 5, rx: 1, class: 'ea-pied' }));
}

/** Chōchin (lanterne de papier) suspendu à la poutre. */
function chochin(x) {
  const cotes = [-13, -6.5, 0, 6.5, 13].map((d) => s('path', { d: `M${x + d * 0.5} 52 Q${x + d * 1.15} 74 ${x + d * 0.5} 96`, class: 'ea-cote' }));
  return g('ea-chochin', s('line', { x1: x, y1: 0, x2: x, y2: 34, class: 'ea-fil' }), s('rect', { x: x - 9, y: 34, width: 18, height: 6, rx: 1, class: 'ea-cap' }),
    s('path', { d: `M${x - 14} 44 Q${x - 24} 74 ${x - 14} 100 L${x + 14} 100 Q${x + 24} 74 ${x + 14} 44 Z`, class: 'ea-papier' }), ...cotes,
    s('rect', { x: x - 11, y: 98, width: 22, height: 5, rx: 1, class: 'ea-cap' }), s('line', { x1: x, y1: 103, x2: x, y2: 112, class: 'ea-fil' }));
}

/** Scène d'en-tête : coteaux au crépuscule, poutre, chōchin, planches de l'engawa et poste de radio posé dessus. */
export function sceneEngawa() {
  const planches = [0, 1, 2, 3, 4, 5].map((i) => s('line', { x1: 0, y1: 172 + i * 9, x2: 480, y2: 172 + i * 9, class: 'ea-joint' }));
  const joints = [60, 150, 250, 340, 420].map((x, i) => s('line', { x1: x, y1: 164 + (i % 2) * 9, x2: x, y2: 173 + (i % 2) * 9 + 9, class: 'ea-joint' }));
  const radio = posteRadio({ x: 250, y: 120, width: 160, height: 100 });
  return s('svg', { viewBox: '0 0 480 230', class: 'ea-scene', 'aria-hidden': 'true', focusable: 'false', preserveAspectRatio: 'xMidYMid slice' },
    s('defs', {}, s('linearGradient', { id: 'ea-ciel', x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: '0', class: 'ea-s1' }), s('stop', { offset: '0.7', class: 'ea-s2' }), s('stop', { offset: '1', class: 'ea-s3' }))),
    s('rect', { x: 0, y: 0, width: 480, height: 170, fill: 'url(#ea-ciel)' }),
    s('circle', { cx: 372, cy: 52, r: 17, class: 'ea-lune' }), s('circle', { cx: 380, cy: 49, r: 16, class: 'ea-lune-ombre' }),
    s('path', { d: 'M0 126 Q60 96 130 118 T250 112 T380 120 T480 100 L480 172 L0 172 Z', class: 'ea-colline-loin' }),
    s('path', { d: 'M0 146 Q80 120 170 142 T330 138 T480 134 L480 172 L0 172 Z', class: 'ea-colline-pres' }),
    g('ea-toit', s('path', { d: 'M96 142 L116 124 L136 142 Z' }), s('rect', { x: 100, y: 142, width: 32, height: 14 }), s('rect', { x: 110, y: 146, width: 7, height: 6, class: 'ea-fenetre' })),
    s('rect', { x: 0, y: 0, width: 480, height: 18, class: 'ea-poutre' }), s('line', { x1: 0, y1: 18, x2: 480, y2: 18, class: 'ea-poutre-bord' }),
    chochin(70), chochin(420),
    s('rect', { x: 0, y: 166, width: 480, height: 64, class: 'ea-plancher' }), ...planches, ...joints,
    s('rect', { x: 0, y: 164, width: 480, height: 6, class: 'ea-rebord' }),
    radio);
}
