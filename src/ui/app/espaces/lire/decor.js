// KOTONOHA 2 · espace Lire : pupitre de lecture (kendai) dessiné en SVG original, créé par nœuds. Couleurs par classes (lire.css) :
// le dessin suit le thème jour et nuit. Décoratif : masqué aux technologies d'assistance.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, ...enfants) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  n.append(...enfants);
  return n;
};

/** Pupitre incliné portant une feuille de washi écrite en colonnes verticales, un presse-papier de bois et une lampe. */
export function pupitre() {
  const colonnes = [];
  for (let k = 0; k < 7; k++) {
    const x = 150 - k * 15;
    colonnes.push(el('path', { class: 'd-encre', d: `M${x} 26 v${34 + ((k * 7) % 14)}`, 'stroke-dasharray': `${5 + (k % 3)} 3 ${3 + (k % 2)} 4`, fill: 'none' }));
  }
  return el('svg', { class: 'lire-decor', viewBox: '0 0 220 150', 'aria-hidden': 'true', focusable: 'false' },
    // pieds du pupitre
    el('path', { class: 'd-bois-sombre', d: 'M46 122 L30 146 H44 L62 124Z M174 122 L190 146 H176 L158 124Z' }),
    el('path', { class: 'd-bois-sombre', d: 'M62 124 H158 V132 H62Z' }),
    // plateau incliné
    el('path', { class: 'd-bois', d: 'M26 118 L48 24 H172 L194 118Z' }),
    el('path', { class: 'd-veine', d: 'M32 104 H190 M36 92 H186 M40 80 H182 M44 66 H178 M47 52 H174 M50 38 H170' }),
    el('path', { class: 'd-bois-bord', d: 'M26 118 H194 V126 H26Z' }),
    // feuille de washi et colonnes de texte
    el('path', { class: 'd-washi', d: 'M62 30 H162 L172 106 H52Z' }),
    ...colonnes,
    // tige de cuivre qui retient la feuille
    el('rect', { class: 'd-bois-sombre', x: 58, y: 26, width: 108, height: 6, rx: 3 }),
    // lampe à huile
    el('path', { class: 'd-pierre', d: 'M196 126 h14 v6 h-14Z' }),
    el('path', { class: 'd-lueur', d: 'M203 108 c5 6 5 11 0 16 c-5 -5 -5 -10 0 -16Z' }));
}
