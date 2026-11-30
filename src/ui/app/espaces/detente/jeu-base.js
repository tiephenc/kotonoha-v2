// KOTONOHA 2 · jeux de détente : outils communs (toile nette sur écran dense, boucle d'animation qui s'arrête quand l'onglet est
// masqué ou la scène détruite, son facultatif créé seulement après un geste). Aucun état n'est conservé hors de la vue.
import { h } from '../../dom.js';
import { mouvementReduit } from '../../../pause-jeux.js';
export { mouvementReduit };

export const nuit = () => document.documentElement.dataset.theme === 'nuit';
export const hasard = (a, b) => a + Math.random() * (b - a);
export const borne = (x, a, b) => Math.min(b, Math.max(a, x));

/**
 * Toile (canvas 2D) qui suit la largeur de son conteneur. Le dessin se fait en pixels CSS (la matrice absorbe la densité).
 * `surTaille` est appelée à chaque changement de taille (et une première fois à l'insertion).
 */
export function creerToile(zone, { ratio = 0.625, label, description, surTaille } = {}) {
  const c = h('canvas', { class: 'jx-toile', tabindex: '0', role: 'img', 'aria-label': label, 'aria-describedby': description, width: '640', height: String(Math.round(640 * ratio)) });
  zone.append(c);
  const g = c.getContext('2d');
  const t = { c, g, largeur: 640, hauteur: Math.round(640 * ratio), dpr: 1 };
  const ajuster = () => {
    const w = c.clientWidth; if (!w) return false;
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2), hh = Math.round(w * ratio);
    t.largeur = w; t.hauteur = hh; t.dpr = dpr;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(hh * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(hh * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  };
  const obs = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (ajuster()) surTaille?.(t); }) : null;
  obs?.observe(c);
  if (ajuster()) surTaille?.(t);
  t.position = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / (r.width || 1)) * t.largeur, ((e.clientY - r.top) / (r.height || 1)) * t.hauteur]; };
  t.detruire = () => obs?.disconnect();
  return t;
}

/** Boucle d'animation : suspendue quand la page est masquée, jamais lancée si le mouvement est réduit (l'appelant redessine alors au geste). */
export function creerBoucle(image) {
  let raf = 0, dernier = 0, vivant = true, voulue = false;
  const tour = (t) => { raf = 0; if (!vivant || !voulue || document.hidden) return; const dt = dernier ? Math.min(60, t - dernier) : 16.7; dernier = t; image(dt, t); if (vivant && voulue && !document.hidden) raf = requestAnimationFrame(tour); };
  const surVisibilite = () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; dernier = 0; } else if (voulue && !raf && vivant) raf = requestAnimationFrame(tour); };
  document.addEventListener('visibilitychange', surVisibilite);
  return {
    demarrer() { voulue = true; if (!raf && !document.hidden && vivant) { dernier = 0; raf = requestAnimationFrame(tour); } },
    arreter() { voulue = false; if (raf) cancelAnimationFrame(raf); raf = 0; dernier = 0; },
    actif: () => raf !== 0,
    detruire() { vivant = false; voulue = false; if (raf) cancelAnimationFrame(raf); raf = 0; document.removeEventListener('visibilitychange', surVisibilite); },
  };
}

/** Son de jeu facultatif : désactivé au départ, le contexte n'est créé que par `activer()` (appelé depuis un clic). */
export function creerSon() {
  let ac = null, maitre = null, actif = false;
  const ctxAudio = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume?.(); return ac; }
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return null;
    ac = new C(); maitre = ac.createGain(); maitre.gain.value = 0.55; maitre.connect(ac.destination); return ac;
  };
  return {
    actif: () => actif,
    cree: () => ac !== null,
    activer(oui) { actif = !!oui; if (actif) return ctxAudio() !== null; ac?.suspend?.(); return true; },
    cloche(freq, gain = 0.4) {
      if (!actif || !ctxAudio()) return;
      const t = ac.currentTime;
      for (const [r, g, d] of [[1, 1, 3.2], [2.76, 0.32, 1.6], [5.4, 0.1, 0.8], [0.5, 0.14, 2.2]]) {
        const o = ac.createOscillator(), v = ac.createGain(); o.type = 'sine'; o.frequency.value = freq * r;
        v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(gain * g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(v); v.connect(maitre); o.start(t); o.stop(t + d + 0.05);
      }
    },
    ton(freq, duree = 0.3, gain = 0.1) {
      if (!actif || !ctxAudio()) return;
      const t = ac.currentTime, o = ac.createOscillator(), v = ac.createGain(); o.type = 'sine'; o.frequency.value = freq;
      v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(gain, t + duree * 0.4); v.gain.linearRampToValueAtTime(0, t + duree);
      o.connect(v); v.connect(maitre); o.start(t); o.stop(t + duree + 0.05);
    },
    detruire() { actif = false; const a = ac; ac = null; try { a?.close?.(); } catch { /* déjà fermé */ } },
  };
}

/** Déplacement au clavier d'un curseur dans [0,l]×[0,h] ; rend le nouveau curseur ou null si la touche n'est pas une flèche. */
export function fleche(curseur, touche, pas, l, hh) {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[touche];
  return d ? [borne(curseur[0] + d[0] * pas, 0, l), borne(curseur[1] + d[1] * pas, 0, hh)] : null;
}
