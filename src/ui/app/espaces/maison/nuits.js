// KOTONOHA 2 · les rendez-vous du carnet des archives, vécus sur place : chaque évènement a son lieu et son moment, il se voit
// dans la pièce (lumières, silhouettes, téléphone) et propose ses choix sur l'image. Un rendez-vous qu'on laisse passer (on quitte
// le lieu, on attend trop) n'est pas perdu : il revient plus tard, à la même heure. Aucun texte de l'histoire ici (il reste
// encodé dans archives.js) : ce module ne connaît que les lieux, les moments et les dessins.

/**
 * Où et quand chaque rendez-vous a lieu (même ordre que les évènements du carnet). `pieces` : null = n'importe où (le téléphone) ;
 * `sauf` : pièces exclues ; `attente` : secondes avant qu'il passe ; `quitter` : quitter le lieu le fait passer.
 */
const L = (forme, pieces, moments, attente, quitter = true, sauf = null) => Object.freeze({ forme, pieces, moments, attente, quitter, sauf });
export const LIEUX_NUITS = Object.freeze([
  L('lettre', ['salon'], ['matin', 'jour'], 90),
  L('scene', ['rue'], ['soir', 'nuit'], 90),
  L('telephone', null, ['soir', 'nuit'], 45, false, ['club', 'escale']),
  L('rodeur', ['salon', 'jardin'], ['soir', 'nuit'], 80),
  L('jetee', ['port'], ['nuit'], 90),
  L('temple', ['foret'], ['soir'], 90),
  L('taxi', ['rue'], ['soir', 'nuit'], 80),
  L('vitre', ['salon'], ['nuit'], 60),
  L('final', ['port'], ['soir', 'nuit'], 120),
]);
/** Après un rendez-vous manqué, il ne revient pas avant ce délai (ms). */
export const REPOS = 10 * 60 * 1000;

/** Le rendez-vous `i` peut-il commencer ici et maintenant ? */
export function nuitIciMaintenant(i, piece, moment) {
  const l = LIEUX_NUITS[i];
  if (!l || !l.moments.includes(moment)) return false;
  if (l.sauf?.includes(piece)) return false;
  return !l.pieces || l.pieces.includes(piece);
}

// ——— État du rendez-vous en cours (un seul à la fois) ———
let VIVE = null;
/** Le rendez-vous en cours : { i, forme, debut, phase : 'appel' | 'suite', choix, depuis }, ou null. */
export const nuitVive = () => VIVE;
export function commencerNuit(i) { VIVE = { i, forme: LIEUX_NUITS[i].forme, debut: performance.now(), phase: 'appel', choix: -1, depuis: performance.now() }; return VIVE; }
export function suiteNuit(k) { if (VIVE) { VIVE.phase = 'suite'; VIVE.choix = k; VIVE.depuis = performance.now(); } }
export function finirNuit() { VIVE = null; }
/** Le rendez-vous en appel a-t-il trop attendu ? */
export const nuitEchue = () => !!VIVE && VIVE.phase === 'appel' && (performance.now() - VIVE.debut) / 1000 > LIEUX_NUITS[VIVE.i].attente;

const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const reduit = () => document.documentElement.dataset.mouvement === 'reduit' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
/** Une lanterne de papier allumée, posée en (x, y) ; `v` : le vacillement (0 à 1). */
function lanterne(g, x, y, v = 0.5, rose = false) {
  const a = g.globalAlpha;
  g.globalAlpha = a * (0.18 + 0.1 * v); R(g, x - 6, y - 8, 14, 14, '#FFD27A'); g.globalAlpha = a;
  R(g, x - 2, y - 4, 5, 6, rose ? '#FFB8C8' : '#FFE6A8'); R(g, x - 2, y - 5, 5, 1, '#3A2A14'); R(g, x - 2, y + 2, 5, 1, '#3A2A14'); R(g, x, y - 2, 1, 2, '#FFF6D0');
}
/** Une silhouette sombre : `x` le milieu, `b` les pieds, `h` la taille ; `genou` : agenouillée. */
function ombre(g, x, b, h, a = 1, genou = false) {
  g.globalAlpha = a; const w = Math.max(2, Math.round(h / 4)), hh = genou ? h * 0.6 : h;
  R(g, x - w / 2, b - hh * 0.8, w, hh * 0.8, '#0A080C'); R(g, x - w / 2 + 1, b - hh, w - 2, hh * 0.2, '#0A080C'); g.globalAlpha = 1;
}

/** Ce que le rendez-vous en cours montre dans la pièce (par-dessus l'éclairage, pour que les lumières brillent). */
export function dessinNuit(g, s) {
  if (!VIVE) return;
  const e = (performance.now() - VIVE.debut) / 1000, d = (performance.now() - VIVE.depuis) / 1000, fixe = reduit();
  const v = fixe ? 0.5 : 0.5 + 0.5 * Math.sin(e * 2.3), apres = VIVE.phase === 'suite', k = VIVE.choix;
  const entree = fixe ? 1 : Math.min(1, e / 3);
  switch (VIVE.forme) {
    case 'scene': if (s.piece === 'rue') {
      // la marquise du cinéma s'allume toute seule, ampoule après ampoule ; la porte entrouverte laisse passer la lumière du hall
      const allumees = fixe ? 18 : Math.min(18, Math.floor(e * 4)), eteintes = apres && k === 1 ? (fixe ? 18 : Math.floor(d * 3)) : 0;
      for (let n = 0; n < 18; n++) {
        const on = n < allumees && n >= eteintes;
        R(g, 78 + n * 4, 91, 2, 2, on ? '#FFF6C0' : '#3A2A14');
        if (on) { g.globalAlpha = 0.3; R(g, 77 + n * 4, 89, 4, 6, '#FFD27A'); g.globalAlpha = 0.12; R(g, 76 + n * 4, 93, 6, 10, '#FFD27A'); g.globalAlpha = 1; }
      }
      if (allumees > 10 && !(apres && k === 1)) {
        const a = Math.min(1, (e - 2.5) / 2);
        g.globalAlpha = 0.85 * a; R(g, 112, 99, 3, 51, '#FFE6A8'); g.globalAlpha = 0.18 * a; g.fillStyle = '#FFE0A0';
        g.beginPath(); g.moveTo(112, 150); g.lineTo(115, 150); g.lineTo(128, 172); g.lineTo(104, 172); g.closePath(); g.fill(); g.globalAlpha = 1;
      }
    } break;
    case 'lettre': if (s.piece === 'salon') {
      // une enveloppe sous la porte d'entrée ; brûlée, une flamme puis la fumée
      const brule = apres && k === 1, x = 316, y = 144;
      if (apres && k === 0) break;
      if (!brule || d < 2.2) {
        R(g, x, y, 11, 6, '#F2ECDE'); R(g, x, y, 11, 1, '#FFFFFF'); R(g, x + 1, y + 1, 4, 2, '#D8CFBC'); R(g, x + 6, y + 1, 4, 2, '#D8CFBC'); R(g, x, y + 6, 11, 1, '#3A2A1A');
        g.globalAlpha = 0.18 * v; R(g, x - 3, y - 3, 17, 12, '#FFF6E0'); g.globalAlpha = 1;
      }
      if (brule && d < 5) {
        const m = Math.min(1, d / 0.6), f = fixe ? 0 : Math.sin(d * 17) * 0.5 + Math.sin(d * 9) * 0.5;
        if (d < 2.6) { g.globalAlpha = 0.9 * m; R(g, x + 2, y - 4 - f, 7, 6, '#E8742A'); R(g, x + 3, y - 7 - f, 5, 4, '#FFB84A'); R(g, x + 4, y - 9 - f, 3, 3, '#FFF0B0'); g.globalAlpha = 0.25 * m; R(g, x - 6, y - 14, 23, 22, '#FF9A3A'); g.globalAlpha = 1; }
        for (let i = 0; i < 4; i++) { const u = (d * 0.4 + i / 4) % 1; g.globalAlpha = 0.25 * (1 - u); R(g, x + 3 + Math.sin(u * 6 + i) * 3, y - 6 - u * 40, 4, 3, '#9C968C'); }
        g.globalAlpha = 1; R(g, x + 1, y + 4, 9, 2, '#2A2620');
      } else if (brule) R(g, x + 1, y + 4, 9, 2, '#2A2620');
    } break;
    case 'rodeur': {
      // au portillon du jardin, quelqu'un tient une lanterne ; du salon, on le voit par la fenêtre, tout petit
      const part = apres && k !== 1, a = entree * (part ? Math.max(0, 1 - d / 3) : 1), dx = part && !fixe ? d * 8 : 0;
      if (s.piece === 'jardin') {
        if (a > 0) { ombre(g, 74 + dx, 114, 30, 0.9 * a); g.globalAlpha = a; lanterne(g, 82 + dx, 100, v); g.globalAlpha = 1; }
        if (apres && k === 0) lanterne(g, 76, 112, 0.3);
      }
      if (s.piece === 'salon' && a > 0) { ombre(g, 222, 92, 12, 0.85 * a); g.globalAlpha = a; lanterne(g, 226, 86, v); g.globalAlpha = 1; }
    } break;
    case 'jetee': if (s.piece === 'port') {
      // au bout de la jetée, une lanterne seule sur l'eau, et quelqu'un à genoux
      lanterne(g, 150 + (fixe ? 0 : Math.sin(e * 0.4) * 3), 114, v);
      if (!(apres && k === 2)) ombre(g, 176, 112, 24, 0.9 * entree, true);
    } break;
    case 'temple': if (s.piece === 'foret') {
      // entre les cèdres, une vieille dame regarde vers la mer
      const a = entree * (apres && k === 2 ? Math.max(0.25, 1 - d / 4) : 1);
      ombre(g, 120, 150, 22, 0.75 * a); g.globalAlpha = 0.75 * a; R(g, 118, 126, 4, 3, '#C8C4BC'); g.globalAlpha = 1;
    } break;
    case 'taxi': if (s.piece === 'rue') {
      // le taxi nᵒ 4, moteur allumé : ses phares, son lumignon
      const part = apres && k === 0, x = part && !fixe ? Math.min(400, 140 + d * 60) : 140;
      g.globalAlpha = 0.35; R(g, x + 88, 196, 30, 6, '#FFE6A8'); g.globalAlpha = 1;
      R(g, x + 30, 178, 22, 4, '#F2E28A'); R(g, x + 38, 179, 6, 2, '#2A2620');
      if (!part) { g.globalAlpha = 0.2 * v; R(g, x + 28, 176, 26, 8, '#FFF6C0'); g.globalAlpha = 1; }
    } break;
    case 'vitre': if (s.piece === 'salon') {
      // l'étoile de verre dans la fenêtre ; dehors, quelqu'un s'éloigne
      g.globalAlpha = 0.9 * entree; g.strokeStyle = '#F2F2F4'; g.lineWidth = 1; g.beginPath();
      for (const [ang, l] of [[0.2, 22], [1.3, 18], [2.4, 16], [3.5, 24], [4.6, 14], [5.5, 20]]) { g.moveTo(206, 58); g.lineTo(206 + Math.cos(ang) * l, 58 + Math.sin(ang) * l * 0.8); }
      g.stroke(); g.globalAlpha = 1;
      const u = fixe ? 0.5 : Math.min(1, e / 8); if (u < 1) ombre(g, 230 + u * 30, 96, 14 * (1 - u * 0.5), 0.8 * (1 - u));
    } break;
    case 'final': if (s.piece === 'port') {
      // des centaines de lanternes vers la mer ; au bout de la jetée, deux femmes ; dans l'ombre du phare, un vieil homme
      for (let i = 0; i < 26; i++) { const x = (i * 37 + (fixe ? 0 : e * (1.5 + (i % 4) * 0.4))) % 300, y = 100 + (i % 5) * 4; lanterne(g, x, y, (i % 3) / 2, i % 7 === 0); }
      ombre(g, 184, 112, 20, 0.9 * entree); ombre(g, 194, 112, 22, 0.9 * entree); R(g, 193, 91, 1, 3, '#E8467C');
      if (!(apres && k === 2)) ombre(g, 322, 92, 18, 0.85 * entree);
    } break;
    default: break;
  }
}
