// KOTONOHA 2.0 · thème jour / nuit et palette de la saison. Les préférences `affichage.theme` et `affichage.saison` vivent dans
// le journal (mémorisées, sauvegardées, synchronisées) ; un double local (`kotonoha2.theme`, `kotonoha2.saison`) permet à
// `theme-tot.js` de les appliquer avant le premier rendu.
// Les couleurs du thème nuit sont les jetons sémantiques de `jetons.css` (:root[data-theme="nuit"]) ; celles des saisons, `saisons.css`.
// « heure » (par défaut) reprend l'automatique de la V1 (app/shell.js) : nuit de 19 h à 7 h, heure locale ; « auto » suit l'appareil.
// Saison « auto » (par défaut) : printemps de mars à mai, été de juin à août, automne de septembre à novembre, hiver sinon ;
// « classique » garde les couleurs de la V1 (garance et écru).

export const THEMES = Object.freeze(['jour', 'nuit', 'auto', 'heure']);
export const THEME_DEFAUT = 'heure';
export const CLE_THEME = 'kotonoha2.theme';
export const SAISONS = Object.freeze(['auto', 'automne', 'ete', 'printemps', 'hiver', 'classique']);
export const SAISON_DEFAUT = 'auto';
export const CLE_SAISON = 'kotonoha2.saison';
export const NOM_SAISON = Object.freeze({ auto: 'selon la date', automne: 'automne', ete: 'été', printemps: 'printemps', hiver: 'hiver', classique: 'classique (V1)' });

const systemeSombre = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
/** Nuit selon l'heure locale (V1) : de 19 h à 7 h. */
export const nuitALHeure = (heure) => heure >= 19 || heure < 7;

/** Thème effectivement affiché pour une préférence (« auto » suit l'appareil, « heure » l'heure locale). */
export const themeEffectif = (pref, sombre = systemeSombre(), heure = new Date().getHours()) => (pref === 'nuit' || (pref === 'auto' && sombre) || (pref === 'heure' && nuitALHeure(heure)) ? 'nuit' : 'jour');

/** Saison d'un mois (1 à 12), comme la scène de la salle lofi (art/scene.js momentDe). */
export const saisonDuMois = (m) => (m >= 3 && m <= 5 ? 'printemps' : m >= 6 && m <= 8 ? 'ete' : m >= 9 && m <= 11 ? 'automne' : 'hiver');
/** Palette affichée pour une préférence : une saison, ou `null` pour les couleurs classiques. */
export const saisonEffective = (pref, mois = new Date().getMonth() + 1) => (pref === 'classique' ? null : SAISONS.includes(pref) && pref !== 'auto' ? pref : saisonDuMois(mois));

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

let minuteurSaison = null;
/** Applique la palette de la saison (relue chaque heure en « selon la date » : le changement de mois suit sans recharger). */
export function appliquerSaison(pref) {
  const p = SAISONS.includes(pref) ? pref : SAISON_DEFAUT, html = document.documentElement;
  const poser = () => { const s = saisonEffective(p); if (s) html.dataset.saison = s; else delete html.dataset.saison; };
  poser();
  if (minuteurSaison) { clearInterval(minuteurSaison); minuteurSaison = null; }
  if (p === 'auto') minuteurSaison = setInterval(poser, 3_600_000);
  html.dataset.saisonPref = p;
  try { localStorage.setItem(CLE_SAISON, p); } catch { /* stockage local refusé */ }
}
