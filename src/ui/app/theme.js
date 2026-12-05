// KOTONOHA 2.0 · thème jour / nuit. La préférence `affichage.theme` vit dans le journal (mémorisée, sauvegardée,
// synchronisée) ; un double local (`kotonoha2.theme`) permet à `theme-tot.js` de l'appliquer avant le premier rendu.
// Les couleurs du thème nuit sont les jetons sémantiques de `jetons.css` (:root[data-theme="nuit"]).
// « heure » reprend l'automatique de la V1 (app/shell.js) : nuit de 19 h à 7 h, heure locale ; « auto » suit l'appareil.

export const THEMES = Object.freeze(['jour', 'nuit', 'auto', 'heure']);
export const THEME_DEFAUT = 'jour';
export const CLE_THEME = 'kotonoha2.theme';

const systemeSombre = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
/** Nuit selon l'heure locale (V1) : de 19 h à 7 h. */
export const nuitALHeure = (heure) => heure >= 19 || heure < 7;

/** Thème effectivement affiché pour une préférence (« auto » suit l'appareil, « heure » l'heure locale). */
export const themeEffectif = (pref, sombre = systemeSombre(), heure = new Date().getHours()) => (pref === 'nuit' || (pref === 'auto' && sombre) || (pref === 'heure' && nuitALHeure(heure)) ? 'nuit' : 'jour');

let ecoute = null;
/** Applique la préférence à la page et la recopie pour le prochain démarrage. Une valeur inconnue vaut le défaut. */
export function appliquerTheme(pref) {
  const p = THEMES.includes(pref) ? pref : THEME_DEFAUT, html = document.documentElement;
  const poser = () => { if (themeEffectif(p) === 'nuit') html.dataset.theme = 'nuit'; else delete html.dataset.theme; };
  poser();
  if (ecoute) { ecoute.mq?.removeEventListener('change', ecoute.f); if (ecoute.minuteur) clearInterval(ecoute.minuteur); ecoute = null; }
  if (p === 'auto' && typeof matchMedia === 'function') { const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', poser); ecoute = { mq, f: poser }; }
  // l'heure est relue chaque minute : le passage de 19 h ou de 7 h change l'ambiance sans recharger (V1 : toutes les 5 minutes)
  if (p === 'heure') ecoute = { minuteur: setInterval(poser, 60_000) };
  html.dataset.themePref = p;
  try { localStorage.setItem(CLE_THEME, p); } catch { /* stockage local refusé : seul l'affichage avant ouverture du journal est concerné */ }
}
