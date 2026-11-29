// KOTONOHA 2.0 · thème jour / nuit. La préférence `affichage.theme` vit dans le journal (mémorisée, sauvegardée,
// synchronisée) ; un double local (`kotonoha2.theme`) permet à `theme-tot.js` de l'appliquer avant le premier rendu.
// Les couleurs du thème nuit sont les jetons sémantiques de `jetons.css` (:root[data-theme="nuit"]).

export const THEMES = Object.freeze(['jour', 'nuit', 'auto']);
export const THEME_DEFAUT = 'jour';
export const CLE_THEME = 'kotonoha2.theme';

const systemeSombre = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

/** Thème effectivement affiché pour une préférence (« auto » suit l'appareil). */
export const themeEffectif = (pref, sombre = systemeSombre()) => (pref === 'nuit' || (pref === 'auto' && sombre) ? 'nuit' : 'jour');

let ecoute = null;
/** Applique la préférence à la page et la recopie pour le prochain démarrage. Une valeur inconnue vaut le défaut. */
export function appliquerTheme(pref) {
  const p = THEMES.includes(pref) ? pref : THEME_DEFAUT, html = document.documentElement;
  const poser = () => { if (themeEffectif(p) === 'nuit') html.dataset.theme = 'nuit'; else delete html.dataset.theme; };
  poser();
  if (ecoute) { ecoute.mq.removeEventListener('change', ecoute.f); ecoute = null; }
  if (p === 'auto' && typeof matchMedia === 'function') { const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', poser); ecoute = { mq, f: poser }; }
  try { localStorage.setItem(CLE_THEME, p); } catch { /* stockage local refusé : seul l'affichage avant ouverture du journal est concerné */ }
}
