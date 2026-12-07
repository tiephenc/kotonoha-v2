// KOTONOHA 2 · les nuits du carnet des archives, vécues sur place : chaque évènement a son lieu et son moment, il se voit dans la
// pièce (lumières, objets, téléphone) et propose ses choix sur l'image. Un évènement qu'on laisse passer (on quitte le lieu, on
// attend trop) est perdu : il est noté « manqué » et ne revient pas. Aucun texte de l'histoire ici (il reste encodé dans
// archives.js) : ce module ne connaît que les lieux, les moments et les dessins.

/** Valeur d'un choix manqué (les choix se notent 1, 2 ou 3 ; la troisième nuit n'a que trois choix, et le troisième, c'est ne rien faire). */
export const MANQUEE = 3;
/**
 * Où et quand chaque nuit a lieu. `pieces` : null = n'importe où (le téléphone) ; `sauf` : pièces exclues ;
 * `attente` : secondes avant qu'elle passe ; `quitter` : la quitter la fait passer.
 */
export const LIEUX_NUITS = Object.freeze([
  Object.freeze({ pieces: ['rue'], moments: ['soir', 'nuit'], attente: 90, quitter: true, forme: 'scene' }),
  Object.freeze({ pieces: ['salon'], moments: ['matin', 'jour'], attente: 90, quitter: true, forme: 'lettre' }),
  Object.freeze({ pieces: null, sauf: ['club', 'escale'], moments: ['soir', 'nuit'], attente: 45, quitter: false, forme: 'telephone' }),
]);

/** La nuit `i` peut-elle commencer ici et maintenant ? */
export function nuitIciMaintenant(i, piece, moment) {
  const L = LIEUX_NUITS[i];
  if (!L || !L.moments.includes(moment)) return false;
  if (L.sauf?.includes(piece)) return false;
  return !L.pieces || L.pieces.includes(piece);
}

// ——— État de la nuit en cours (une seule à la fois) ———
let VIVE = null;
/** La nuit en cours : { i, debut, phase : 'appel' | 'suite' | 'fin', choix, depuis }, ou null. */
export const nuitVive = () => VIVE;
export function commencerNuit(i) { VIVE = { i, debut: performance.now(), phase: 'appel', choix: -1, depuis: performance.now() }; return VIVE; }
export function suiteNuit(k) { if (VIVE) { VIVE.phase = 'suite'; VIVE.choix = k; VIVE.depuis = performance.now(); } }
export function finirNuit() { VIVE = null; }
/** La nuit en appel a-t-elle trop attendu ? */
export const nuitEchue = () => !!VIVE && VIVE.phase === 'appel' && (performance.now() - VIVE.debut) / 1000 > LIEUX_NUITS[VIVE.i].attente;

const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const reduit = () => document.documentElement.dataset.mouvement === 'reduit' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/** Ce que la nuit en cours montre dans la pièce (par-dessus l'éclairage, pour que les lumières brillent). */
export function dessinNuit(g, s) {
  if (!VIVE) return;
  const e = (performance.now() - VIVE.debut) / 1000, d = (performance.now() - VIVE.depuis) / 1000, fixe = reduit();
  if (VIVE.i === 0 && s.piece === 'rue') {
    // la marquise du cinéma s'allume toute seule, ampoule après ampoule ; la porte entrouverte laisse passer la lumière du hall
    const allumees = fixe ? 18 : Math.min(18, Math.floor(e * 4));
    const eteintes = VIVE.phase === 'suite' && VIVE.choix === 1 ? (fixe ? 18 : Math.floor(d * 3)) : 0;
    for (let k = 0; k < 18; k++) {
      const on = k < allumees && k >= eteintes;
      R(g, 78 + k * 4, 91, 2, 2, on ? '#FFF6C0' : '#3A2A14');
      if (on) { g.globalAlpha = 0.3; R(g, 77 + k * 4, 89, 4, 6, '#FFD27A'); g.globalAlpha = 0.12; R(g, 76 + k * 4, 93, 6, 10, '#FFD27A'); g.globalAlpha = 1; }
    }
    if (allumees > 10 && !(VIVE.phase === 'suite' && VIVE.choix === 1)) {
      const a = Math.min(1, (e - 2.5) / 2);
      g.globalAlpha = 0.85 * a; R(g, 112, 99, 3, 51, '#FFE6A8'); g.globalAlpha = 0.18 * a; g.fillStyle = '#FFE0A0';
      g.beginPath(); g.moveTo(112, 150); g.lineTo(115, 150); g.lineTo(128, 172); g.lineTo(104, 172); g.closePath(); g.fill(); g.globalAlpha = 1;
    }
  } else if (VIVE.i === 1 && s.piece === 'salon') {
    // une enveloppe sous la porte d'entrée
    const brule = VIVE.phase === 'suite' && VIVE.choix === 1, x = 316, y = 144; // au pied de la porte d'entrée
    if (!(VIVE.phase === 'suite' && VIVE.choix === 0)) {
      if (!brule || d < 2.2) {
        R(g, x, y, 11, 6, '#F2ECDE'); R(g, x, y, 11, 1, '#FFFFFF'); R(g, x + 1, y + 1, 4, 2, '#D8CFBC'); R(g, x + 6, y + 1, 4, 2, '#D8CFBC'); R(g, x, y + 6, 11, 1, '#3A2A1A');
        const v = fixe ? 0.5 : 0.5 + 0.5 * Math.sin(e * 2); g.globalAlpha = 0.18 * v; R(g, x - 3, y - 3, 17, 12, '#FFF6E0'); g.globalAlpha = 1;
      }
      if (brule && d < 5) { // la flamme, puis la fumée qui reste
        const k = Math.min(1, d / 0.6), f = fixe ? 0 : Math.sin(d * 17) * 0.5 + Math.sin(d * 9) * 0.5;
        if (d < 2.6) { g.globalAlpha = 0.9 * k; R(g, x + 2, y - 4 - f, 7, 6, '#E8742A'); R(g, x + 3, y - 7 - f, 5, 4, '#FFB84A'); R(g, x + 4, y - 9 - f, 3, 3, '#FFF0B0'); g.globalAlpha = 0.25 * k; R(g, x - 6, y - 14, 23, 22, '#FF9A3A'); g.globalAlpha = 1; }
        for (let i = 0; i < 4; i++) { const u = (d * 0.4 + i / 4) % 1; g.globalAlpha = 0.25 * (1 - u); R(g, x + 3 + Math.sin(u * 6 + i) * 3, y - 6 - u * 40, 4, 3, '#9C968C'); }
        g.globalAlpha = 1; R(g, x + 1, y + 4, 9, 2, '#2A2620');
      } else if (brule) R(g, x + 1, y + 4, 9, 2, '#2A2620');
    }
  } else if (VIVE.i === 2 && VIVE.phase === 'suite' && VIVE.choix === 1 && s.piece === 'rue') {
    // la rue sombre : quelqu'un marche derrière, au même pas
    const x = 40 + Math.min(200, d * 26), y = 150;
    g.globalAlpha = Math.min(0.9, d / 2); R(g, x - 40, y - 22, 6, 22, '#0A080E'); R(g, x - 39, y - 27, 4, 5, '#0A080E'); g.globalAlpha = 1;
  }
}
