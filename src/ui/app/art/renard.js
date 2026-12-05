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
  bas: '<g class="yeux"><path class="fi" d="M118 252 L180 240 L172 262 Z"/><path class="fi" d="M282 252 L220 240 L228 262 Z"/><circle class="fc" cx="164" cy="254" r="3.5"/><circle class="fc" cx="236" cy="254" r="3.5"/></g>',
  plisse: '<g class="yeux"><path class="fi" d="M116 250 L182 238 L174 254 Z"/><path class="fi" d="M284 250 L218 238 L226 254 Z"/></g>',
  calme: '<g class="yeux"><path class="si" d="M126 250 Q148 262 170 250" stroke-width="9"/><path class="si" d="M274 250 Q252 262 230 250" stroke-width="9"/></g>',
  sommeil: '<g class="yeux"><path class="si" d="M126 256 Q148 266 170 256" stroke-width="7"/><path class="si" d="M274 256 Q252 266 230 256" stroke-width="7"/></g>',
  joie: '<g class="yeux"><path class="si" d="M124 254 Q148 228 172 250" stroke-width="10"/><path class="si" d="M276 254 Q252 228 228 250" stroke-width="10"/></g>',
};
const BOUCHE = {
  repos: '<path class="si" d="M200 388 L200 398 M184 404 Q200 394 216 404" stroke-width="4"/>',
  sourire: '<path class="si" d="M200 388 L200 396 M182 400 Q200 414 218 400" stroke-width="4"/>',
  ouverte: '<path class="si" d="M200 388 L200 396" stroke-width="4"/><path class="fi" d="M184 400 Q200 424 216 400 Z"/>',
};
const col = '<path class="fk" d="M56 396 Q200 470 344 396 L380 450 L20 450 Z"/>'
  + '<g class="sc" stroke-width="3" fill="none"><path d="M70 450 a26 26 0 0 1 52 0 M122 450 a26 26 0 0 1 52 0 M174 450 a26 26 0 0 1 52 0 M226 450 a26 26 0 0 1 52 0 M278 450 a26 26 0 0 1 52 0"/><path d="M82 450 a14 14 0 0 1 28 0 M134 450 a14 14 0 0 1 28 0 M186 450 a14 14 0 0 1 28 0 M238 450 a14 14 0 0 1 28 0 M290 450 a14 14 0 0 1 28 0"/></g>';
const zzz = '<g class="zzz"><path class="si" d="M318 120 h22 l-22 24 h22" stroke-width="5"/><path class="si" d="M352 76 h16 l-16 18 h16" stroke-width="4"/><path class="si" d="M376 40 h11 l-11 12 h11" stroke-width="3"/></g>';
// Objets des poses de la V1 (app/fox.js : pinceau, lanterne, thé, étincelles), sans attribut style (délais par classes, monde.css).
const feuille = (x, y, c, i) => `<path class="${c} et et-${i}" d="M${x} ${y - 14} C${x + 9} ${y - 6} ${x + 9} ${y + 6} ${x} ${y + 14} C${x - 9} ${y + 6} ${x - 9} ${y - 6} ${x} ${y - 14} Z"/>`;
const OBJETS = {
  pinceau: '<g class="o-pinceau"><path class="fw" d="M256 466 L263 471 L346 334 L339 329 Z"/><path class="fi" d="M339 329 L346 334 L364 298 Q354 298 339 329 Z"/></g>',
  lanterne: '<g class="o-lanterne"><circle class="fglow" cx="352" cy="352" r="62"/><path class="si" d="M352 278 V298" stroke-width="3"/><rect class="fi" x="338" y="294" width="28" height="7"/><rect class="fr" x="326" y="300" width="52" height="74" rx="22"/><path class="sc" d="M328 324 H376 M328 350 H376" stroke-width="2.5"/><rect class="fi" x="338" y="372" width="28" height="7"/></g>',
  the: '<g class="o-the"><path class="fvapeur" d="M316 332 q-10 -14 0 -28 q10 -14 0 -28 M336 334 q-10 -14 0 -28 q10 -14 0 -28" stroke-width="4" fill="none"/><path class="fw" d="M290 350 H366 L356 404 Q328 414 300 404 Z"/><path class="fr" d="M296 372 H360 L357 386 H299 Z"/></g>',
  zzz,
  etincelles: '<g class="o-etincelles">' + [[40, 90, 'fr'], [362, 96, 'fglowd'], [26, 330, 'fglowd'], [376, 300, 'fr'], [200, 14, 'fglowd']].map(([x, y, c], i) => feuille(x, y, c, i)).join('') + '</g>',
};
/** Six poses de la V1 : regard, bouche, objet ; l'objet « derrière » est dessiné avant la tête. L'inclinaison passe par la classe p-<pose>. */
const POSES = {
  accueil: { yeux: 'vif', bouche: 'repos' },
  etude: { yeux: 'bas', bouche: 'repos', objet: 'pinceau' },
  focus: { yeux: 'plisse', bouche: 'repos', objet: 'lanterne', derriere: true },
  repos: { yeux: 'calme', bouche: 'sourire', objet: 'the' },
  sommeil: { yeux: 'sommeil', bouche: 'repos', objet: 'zzz' },
  celebration: { yeux: 'joie', bouche: 'ouverte', objet: 'etincelles', derriere: true },
};
export const POSES_RENARD = Object.freeze(Object.keys(POSES));

/** Kitsune : SVG décoratif. @param {'accueil'|'etude'|'focus'|'repos'|'sommeil'|'celebration'} pose */
export function renard(pose = 'accueil') {
  const p = POSES[pose] ? pose : 'accueil', P = POSES[p], objet = P.objet ? OBJETS[P.objet] : '';
  return svg(`${P.derriere ? objet : ''}<g class="tete">${oreille('g')}${oreille('d')}${visage}${YEUX[P.yeux]}${BOUCHE[P.bouche]}</g>${col}${P.derriere ? '' : objet}`,
    { viewBox: '0 0 400 470', classe: `kit renard p-${p}` });
}
