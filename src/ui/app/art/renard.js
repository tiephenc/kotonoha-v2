// KOTONOHA 2 · art partagé : Kitsune, le renard guide, repris du dessin d'origine de la V1 (app/fox.js : masque géométrique
// crème, flamme et marques garance, col teint à vagues seigaiha). Adaptation V2 : aucun attribut `style` (politique de sécurité
// du contenu), l'inclinaison passe par une classe de pose ; couleurs par classes CSS (.kit …) dans monde.css, de jour et de nuit.
import { svg } from './svg.js';

const oreille = (cote) => (cote === 'g'
  ? '<g class="oreille g"><path class="fc" d="M70 28 L178 168 L52 206 Z"/><path class="fi" d="M84 64 L150 160 L74 184 Z"/></g>'
  : '<g class="oreille d"><path class="fc" d="M330 28 L222 168 L348 206 Z"/><path class="fi" d="M316 64 L250 160 L326 184 Z"/></g>');
const visage = '<path class="fc" d="M48 168 L8 264 L92 270 Z"/><path class="fc" d="M352 168 L392 264 L308 270 Z"/>'
  + '<path class="fc" d="M44 166 L356 166 L332 250 L262 334 L200 404 L138 334 L68 250 Z"/><path class="fm" d="M144 300 L256 300 L200 382 Z"/>'
  + '<path class="fr" d="M200 180 C216 200 216 222 200 244 C184 222 184 200 200 180 Z"/><circle class="fr" cx="172" cy="196" r="6"/><circle class="fr" cx="228" cy="196" r="6"/>'
  + '<path class="sr" d="M98 232 L178 214" stroke-width="7"/><path class="sr" d="M302 232 L222 214" stroke-width="7"/>'
  + '<path class="sr" d="M120 290 L96 300 M122 304 L100 318 M280 290 L304 300 M278 304 L300 318" stroke-width="5"/>'
  + '<path class="fi" d="M184 368 L216 368 L200 388 Z"/>';
const YEUX = {
  vif: '<g class="yeux"><path class="fi" d="M116 248 L180 232 L170 262 Z"/><path class="fi" d="M284 248 L220 232 L230 262 Z"/><circle class="fc" cx="160" cy="246" r="4"/><circle class="fc" cx="240" cy="246" r="4"/></g>',
  calme: '<g class="yeux"><path class="si" d="M126 250 Q148 262 170 250" stroke-width="9"/><path class="si" d="M274 250 Q252 262 230 250" stroke-width="9"/></g>',
  sommeil: '<g class="yeux"><path class="si" d="M126 256 Q148 266 170 256" stroke-width="7"/><path class="si" d="M274 256 Q252 266 230 256" stroke-width="7"/></g>',
};
const BOUCHE = {
  repos: '<path class="si" d="M200 388 L200 398 M184 404 Q200 394 216 404" stroke-width="4"/>',
  sourire: '<path class="si" d="M200 388 L200 396 M182 400 Q200 414 218 400" stroke-width="4"/>',
};
const col = '<path class="fk" d="M56 396 Q200 470 344 396 L380 450 L20 450 Z"/>'
  + '<g class="sc" stroke-width="3" fill="none"><path d="M70 450 a26 26 0 0 1 52 0 M122 450 a26 26 0 0 1 52 0 M174 450 a26 26 0 0 1 52 0 M226 450 a26 26 0 0 1 52 0 M278 450 a26 26 0 0 1 52 0"/><path d="M82 450 a14 14 0 0 1 28 0 M134 450 a14 14 0 0 1 28 0 M186 450 a14 14 0 0 1 28 0 M238 450 a14 14 0 0 1 28 0 M290 450 a14 14 0 0 1 28 0"/></g>';
const zzz = '<g class="zzz"><path class="si" d="M318 120 h22 l-22 24 h22" stroke-width="5"/><path class="si" d="M352 76 h16 l-16 18 h16" stroke-width="4"/><path class="si" d="M376 40 h11 l-11 12 h11" stroke-width="3"/></g>';
const POSES = { accueil: ['vif', 'repos'], repos: ['calme', 'sourire'], sommeil: ['sommeil', 'repos'] };

/** Kitsune (accueil, repos, sommeil) : SVG décoratif. @param {'accueil'|'repos'|'sommeil'} pose */
export function renard(pose = 'accueil') {
  const p = POSES[pose] ? pose : 'accueil', [y, b] = POSES[p];
  return svg(`<g class="tete">${oreille('g')}${oreille('d')}${visage}${YEUX[y]}${BOUCHE[b]}</g>${col}${p === 'sommeil' ? zzz : ''}`,
    { viewBox: '0 0 400 470', classe: `kit renard p-${p}` });
}
