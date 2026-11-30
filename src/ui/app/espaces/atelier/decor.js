// KOTONOHA 2 · espace Atelier : illustrations originales en SVG (créées par nœuds, couleurs par classes dans atelier.css : jour et nuit).
// Décoratives : masquées aux technologies d'assistance.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, ...enfants) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  n.append(...enfants);
  return n;
};
const svg = (classe, vb, ...enfants) => el('svg', { class: classe, viewBox: vb, 'aria-hidden': 'true', focusable: 'false' }, ...enfants);

/** Écritoire : bureau bas de bois, feuille quadrillée (genkō yōshi), pierre à encre, pinceau posé. */
export function ecritoire() {
  const cases = [];
  for (let c = 0; c <= 6; c++) cases.push(el('path', { class: 'a-trait', d: `M${70 + c * 14} 30 V114` }));
  for (let r = 0; r <= 6; r++) cases.push(el('path', { class: 'a-trait', d: `M70 ${30 + r * 14} H154` }));
  return svg('atelier-decor', '0 0 240 150',
    el('path', { class: 'a-bois', d: 'M12 104 H228 V120 H12Z' }),
    el('path', { class: 'a-veine', d: 'M18 110 H222 M26 116 H214' }),
    el('path', { class: 'a-bois-sombre', d: 'M30 120 H44 V144 H30Z M196 120 H210 V144 H196Z' }),
    el('path', { class: 'a-feuille', d: 'M62 22 H162 L170 104 H54Z' }),
    ...cases,
    el('path', { class: 'a-encre', d: 'M84 46 q5 6 2 14 M96 44 v22 M108 48 q-3 10 6 16 M120 76 q8 -4 12 4' }),
    el('path', { class: 'a-pierre', d: 'M176 90 H214 L208 104 H182Z' }),
    el('ellipse', { class: 'a-encre-pot', cx: 195, cy: 94, rx: 11, ry: 3 }),
    el('path', { class: 'a-pinceau', d: 'M28 98 L132 86' }),
    el('path', { class: 'a-pointe', d: 'M28 98 l-10 2 l10 -6Z' }));
}

/** Lanterne de papier (chōchin) pour la scène de conversation. */
export function cloche() {
  return svg('scene-decor', '0 0 80 110',
    el('path', { class: 'a-cordon', d: 'M40 0 V14' }),
    el('rect', { class: 'a-bois-sombre', x: 24, y: 14, width: 32, height: 7, rx: 2 }),
    el('path', { class: 'a-lanterne', d: 'M22 24 H58 C70 44 70 72 58 92 H22 C10 72 10 44 22 24Z' }),
    el('path', { class: 'a-cote', d: 'M16 42 H64 M12 58 H68 M16 74 H64' }),
    el('rect', { class: 'a-bois-sombre', x: 24, y: 92, width: 32, height: 7, rx: 2 }),
    el('path', { class: 'a-kana', d: 'M34 48 q6 -4 12 0 M40 46 v18 M34 66 q6 6 12 0' }),
    el('path', { class: 'a-gland', d: 'M40 99 v8' }));
}
