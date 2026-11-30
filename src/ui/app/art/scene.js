// KOTONOHA 2 · art partagé : la maison au toit de chaume dans le satoyama, selon l'heure et la saison.
// Illustration originale (SVG construit ici, aucune image distante). Couleurs : variables CSS `--sc-*` de monde.css, posées par
// `[data-moment]` et `[data-saison]` sur l'élément `.scene` ; le thème nuit allume la maison quelle que soit l'heure.
// Décor seulement : aria-hidden, aucune information portée par l'image.
import { svg, alea } from './svg.js';

export const MOMENTS = Object.freeze(['matin', 'jour', 'soir', 'nuit']);
export const SAISONS = Object.freeze(['printemps', 'ete', 'automne', 'hiver']);

/** Moment de la journée et saison d'une date (heure locale). Juin est la saison des pluies (tsuyu). */
export function momentDe(t = Date.now()) {
  const d = new Date(t), hr = d.getHours(), m = d.getMonth() + 1;
  const moment = hr >= 5 && hr < 10 ? 'matin' : hr >= 10 && hr < 17 ? 'jour' : hr >= 17 && hr < 20 ? 'soir' : 'nuit';
  const saison = m >= 3 && m <= 5 ? 'printemps' : m >= 6 && m <= 8 ? 'ete' : m >= 9 && m <= 11 ? 'automne' : 'hiver';
  const salut = moment === 'matin' ? { ja: 'おはようございます', fr: 'Bonjour' } : moment === 'jour' ? { ja: 'こんにちは', fr: 'Bonjour' } : { ja: 'こんばんは', fr: 'Bonsoir' };
  return { moment, saison, pluie: m === 6, salut };
}

const SOLEIL = { matin: [650, 196, 30], jour: [905, 92, 26], soir: [1085, 214, 44], nuit: [1010, 84, 22] };
const f = (n) => Math.round(n * 10) / 10;

/** Toit de chaume, murs, shoji, engawa, lanterne : la maison (coordonnées locales, posée par translate). */
function maison() {
  const panneaux = [348, 412, 540].map((x) => {
    const traits = [x + 18, x + 36].map((v) => `<path d="M${v} 266v46"/>`).join('') + [277.5, 289, 300.5].map((y) => `<path d="M${x} ${y}h54"/>`).join('');
    return `<rect class="sc-shoji" x="${x}" y="266" width="54" height="46"/><g class="sc-treillis">${traits}</g>`;
  }).join('');
  const poteaux = [340, 404, 468, 532, 596].map((x) => `<rect class="sc-poteau" x="${x}" y="260" width="6" height="58"/>`).join('');
  const barres = [408, 439, 470, 501, 532].map((x) => { const y = f(149 + ((x - 470) / 82) ** 2 * 14); return `<rect class="sc-faitage" x="${x - 2.5}" y="${y - 6}" width="5" height="13"/>`; }).join('');
  const chaume = [0, 1, 2, 3, 4, 5].map((i) => `<path d="M${312 + i * 4} ${250 - i * 13}Q470 ${206 - i * 15} ${628 - i * 4} ${250 - i * 13}"/>`).join('');
  return `<g class="sc-maison">
    <path class="sc-bosquet" d="M250 330Q262 262 330 266Q366 214 452 226Q520 196 596 228Q660 214 690 262Q716 280 712 330Z"/>
    <rect class="sc-soubassement" x="318" y="326" width="304" height="10" rx="2"/>
    <rect class="sc-mur" x="340" y="262" width="260" height="56"/>
    ${panneaux}
    <rect class="sc-porte" x="476" y="266" width="54" height="50"/>
    <path class="sc-noren" d="M478 266h24v22l-3 2h-21zM504 266h24v22l-3 2h-21z"/>
    ${poteaux}
    <rect class="sc-engawa" x="324" y="314" width="292" height="9"/>
    <path class="sc-engawa-bord" d="M324 323h292"/>
    <rect class="sc-poteau" x="334" y="323" width="5" height="5"/><rect class="sc-poteau" x="602" y="323" width="5" height="5"/>
    <path class="sc-chaume" d="M282 276Q298 268 316 254L394 170Q470 140 546 170L624 254Q642 268 658 276Z"/>
    <g class="sc-chaume-trait">${chaume}</g>
    <path class="sc-chaume-bord" d="M280 278L660 278L652 264Q470 256 288 264Z"/>
    <path class="sc-neige" d="M366 200L394 170Q470 140 546 170L574 200Q548 192 524 198Q498 188 470 196Q440 188 414 198Q390 192 366 200ZM286 266Q470 254 654 266L656 272Q470 262 284 272Z"/>
    <path class="sc-pignon" d="M440 182L470 154L500 182Z"/>
    <path class="sc-pignon-treillis" d="M455 182v-14M470 182v-26M485 182v-14"/>
    <path class="sc-faitage" d="M386 176Q470 138 554 176L554 166Q470 128 386 166Z"/>
    ${barres}
    <path class="sc-fumee" d="M470 150C458 130 486 118 472 96C460 78 484 66 474 44"/>
    <path class="sc-corde" d="M612 278v8"/>
    <circle class="sc-halo" cx="612" cy="298" r="30"/>
    <rect class="sc-chochin-cap" x="606" y="285" width="12" height="3"/>
    <ellipse class="sc-chochin" cx="612" cy="297" rx="7.5" ry="10"/>
    <rect class="sc-chochin-cap" x="606" y="306" width="12" height="3"/>
  </g>`;
}

/** Fenêtres allumées : posées au-dessus du voile du soir et de la nuit, pour que la maison s'allume. */
function lumieres() {
  return `<g class="sc-lumieres">${[348, 412, 540].map((x) => `<rect class="sc-fenetre" x="${x + 2}" y="268" width="50" height="42"/>`).join('')}
    <rect class="sc-fenetre sc-fenetre-porte" x="478" y="290" width="50" height="24"/></g>`;
}

/** Kaki (plaqueminier) : fleurs au printemps, feuillage l'été, fruits à l'automne, branches nues l'hiver. */
function kaki(r) {
  const fruits = Array.from({ length: 11 }, () => `<circle cx="${f(965 + r() * 92)}" cy="${f(212 + r() * 70)}" r="${f(3.4 + r() * 1.6)}"/>`).join('');
  const fleurs = Array.from({ length: 36 }, () => `<circle cx="${f(958 + r() * 104)}" cy="${f(204 + r() * 84)}" r="${f(2.4 + r() * 2.4)}"/>`).join('');
  return `<g class="sc-arbre">
    <path class="sc-branches" d="M1012 364C1010 330 1016 300 1004 268M1008 302C1030 282 1042 264 1060 250M1006 288C988 270 976 258 958 248M1004 268C1000 248 1012 232 1008 210M1030 282C1040 262 1034 240 1046 226"/>
    <g class="sc-feuillage"><circle cx="1008" cy="236" r="40"/><circle cx="970" cy="258" r="28"/><circle cx="1050" cy="254" r="30"/><circle cx="1026" cy="210" r="26"/><circle cx="986" cy="220" r="24"/></g>
    <g class="sc-fleurs">${fleurs}</g>
    <g class="sc-fruits">${fruits}</g>
  </g>`;
}

function sugi(x, y, hauteur, largeur) {
  return `<path d="M${x} ${f(y - hauteur)}L${f(x + largeur * .5)} ${y}L${f(x - largeur * .5)} ${y}Z"/>`;
}

/**
 * La scène complète.
 * @param {{moment?: string, saison?: string, pluie?: boolean, graine?: number}} o
 */
export function scene({ moment = 'jour', saison = 'automne', pluie = false, graine = 7 } = {}) {
  const r = alea(graine);
  const [sx, sy, sr] = SOLEIL[moment] ?? SOLEIL.jour;
  const etoiles = Array.from({ length: 46 }, () => `<circle cx="${f(r() * 1200)}" cy="${f(r() * 190)}" r="${f(.6 + r() * 1.3)}"/>`).join('');
  const cedres = [[548, 274, 46, 16], [566, 270, 62, 18], [586, 268, 52, 16], [604, 268, 70, 20], [626, 266, 48, 15], [1068, 254, 54, 16], [1090, 250, 72, 20], [1114, 248, 58, 17], [1136, 246, 76, 20], [1160, 246, 52, 16], [1182, 248, 66, 18], [760, 252, 40, 13], [778, 250, 52, 15]]
    .map(([x, y, hh, l]) => sugi(x, y, hh, l)).join('');
  const rizieres = [0, 1, 2, 3].map((i) => { const y = 366 + i * 18, x = 900 - i * 46; return `<path class="sc-tanada" d="M${x} ${y + 16}Q${x + 130} ${y - 8} 1200 ${y - 4}V${y + 14}Q${x + 130} ${y + 8} ${x - 14} ${y + 22}Z"/><path class="sc-tanada-bord" d="M${x - 14} ${y + 22}Q${x + 130} ${y + 8} 1200 ${y + 14}"/>`; }).join('');
  const pierres = [[716, 432, 22, 7], [742, 412, 18, 6], [764, 396, 15, 5], [784, 382, 13, 4.5], [800, 370, 11, 4]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`).join('');
  const pluieTraits = pluie ? `<g class="sc-pluie">${Array.from({ length: 90 }, () => { const x = f(r() * 1240), y = f(r() * 440); return `<path d="M${x} ${y}l-7 22"/>`; }).join('')}</g>` : '';
  const flocons = Array.from({ length: 60 }, () => `<circle cx="${f(r() * 1200)}" cy="${f(r() * 420)}" r="${f(1 + r() * 2.2)}"/>`).join('');
  const petales = Array.from({ length: 22 }, () => { const x = f(560 + r() * 640), y = f(180 + r() * 240); return `<ellipse cx="${x}" cy="${y}" rx="3.4" ry="2" transform="rotate(${Math.round(r() * 180)} ${x} ${y})"/>`; }).join('');
  const lucioles = Array.from({ length: 16 }, () => `<circle cx="${f(860 + r() * 330)}" cy="${f(320 + r() * 90)}" r="${f(1.6 + r())}"/>`).join('');
  const oiseaux = [[760, 120], [790, 108], [812, 126]].map(([x, y]) => `<path d="M${x} ${y}q6 -6 12 0q6 -6 12 0"/>`).join('');
  const interieur = `
  <defs>
    <linearGradient id="kx-sc-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sc-ciel-haut"/><stop offset=".72" class="sc-ciel-bas"/></linearGradient>
    <radialGradient id="kx-sc-astre"><stop offset="0" class="sc-astre-coeur"/><stop offset=".35" class="sc-astre-coeur sc-astre-mi"/><stop offset="1" class="sc-astre-bord"/></radialGradient>
    <radialGradient id="kx-sc-lueur"><stop offset="0" class="sc-lueur-coeur"/><stop offset="1" class="sc-lueur-bord"/></radialGradient>
    <linearGradient id="kx-sc-brume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sc-brume-bord"/><stop offset=".5" class="sc-brume-coeur"/><stop offset="1" class="sc-brume-bord"/></linearGradient>
  </defs>
  <rect class="sc-ciel" width="1200" height="440"/>
  <g class="sc-etoiles">${etoiles}</g>
  <circle class="sc-soleil-halo" cx="${sx}" cy="${sy}" r="${sr * 3.2}"/>
  <circle class="sc-soleil" cx="${sx}" cy="${sy}" r="${sr}"/>
  <g class="sc-lune"><circle class="sc-soleil-halo" cx="1010" cy="84" r="70"/><circle class="sc-lune-disque" cx="1010" cy="84" r="20"/><circle class="sc-lune-ombre" cx="1018" cy="79" r="17"/></g>
  <g class="sc-oiseaux">${oiseaux}</g>
  <path class="sc-montagne-loin" d="M0 236Q90 196 170 210T330 186Q420 146 520 174T700 160Q800 112 900 150T1080 156Q1150 136 1200 160V440H0Z"/>
  <path class="sc-montagne" d="M0 268Q120 226 250 246T480 236Q580 206 690 236T900 226Q1000 200 1100 222T1200 220V440H0Z"/>
  <rect class="sc-brume" x="0" y="214" width="1200" height="70"/>
  <path class="sc-colline" d="M0 300Q150 250 300 272T600 262Q700 236 800 258T1000 250Q1100 232 1200 252V440H0Z"/>
  <g class="sc-sugi">${cedres}</g>
  <path class="sc-sol" d="M0 372Q300 350 600 360Q800 352 1000 358Q1100 362 1200 354V440H0Z"/>
  ${rizieres}
  <g class="sc-pierres">${pierres}</g>
  <g transform="translate(320 22)">${maison()}</g>
  ${kaki(r)}
  <g class="sc-toro"><path d="M571 404h30v-6h-30z"/><rect x="581" y="364" width="10" height="34"/><rect class="sc-toro-feu" x="574" y="348" width="24" height="16"/><path d="M563 350L586 333L609 350Z"/><circle cx="586" cy="331" r="3"/></g>
  <path class="sc-voile" d="M0 236Q90 196 170 210T330 186Q420 146 520 174T700 160Q800 112 900 150T1080 156Q1150 136 1200 160V440H0Z"/>
  <g transform="translate(320 22)">${lumieres()}</g>
  <circle class="sc-toro-lueur" cx="586" cy="356" r="26"/>
  <circle class="sc-lanterne-lueur" cx="932" cy="320" r="34"/>
  <g class="sc-lucioles">${lucioles}</g>
  <g class="sc-petales">${petales}</g>
  <g class="sc-flocons">${flocons}</g>
  ${pluieTraits}`;
  return svg(interieur, { viewBox: '0 0 1200 440', classe: 'scene-svg', ratio: 'xMaxYMax slice' });
}

/** Élément `.scene` prêt à poser : figure décorative, attributs de moment et de saison. */
export function elementScene(doc, t, o = {}) {
  const m = momentDe(t);
  const el = doc.createElement('div');
  el.className = `scene ${o.classe ?? ''}`.trim();
  el.setAttribute('aria-hidden', 'true');
  el.dataset.moment = o.moment ?? m.moment;
  el.dataset.saison = o.saison ?? m.saison;
  if (m.pluie) el.dataset.pluie = '1';
  el.append(scene({ moment: el.dataset.moment, saison: el.dataset.saison, pluie: m.pluie, graine: o.graine }));
  return { element: el, ...m };
}
