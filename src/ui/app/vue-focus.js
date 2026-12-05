// KOTONOHA 2.0 · vue Focus (PH-4 « navigation Focus ») : le minuteur de concentration (PH-7) dans la coquille, route `#/focus`.
// Le module `src/ui/focus.js` n'est pas réécrit : on le monte dans la zone de la vue et on le démonte à la sortie (`fin`).
// Aucun contenu scolaire : l'affichage et l'état viennent du module, enregistrés sous `kotonoha2.focus.v1`.
// Kitsune (V1 app/fox.js) veille à côté du titre : lanterne pendant le bloc, thé pendant la pause, joie quand un bloc s'achève.
import { h } from './dom.js';
import { hashPour } from './routeur.js';
import { monterFocus, VUE_FOCUS, CLE_STOCKAGE } from '../focus.js';
import { renard } from './art/renard.js';
import { focusAffiche, poseFocus } from './cadre-logique.js';
import * as F from '../../core/focus.js';

/** Nombre de lanternes de la rangée : elles s'allument au fil du bloc (V1 app/focus.js). Décor : ni série, ni total, ni score. */
export const NB_LANTERNES = 5;
/** Lanternes allumées pour une avancée du bloc (0 à 1). */
export const lanternesAllumees = (p) => Math.max(0, Math.min(NB_LANTERNES, Math.floor((Number.isFinite(p) ? p : 0) * NB_LANTERNES + 1e-9)));

/** Vue Focus. `monter` : injectable pour les tests (défaut : le vrai module). */
export function vueFocus(ctx, { monter = monterFocus } = {}) {
  const zone = h('div', { class: 'vue-focus-zone' });
  const veilleur = h('span', { class: 'focus-renard', 'aria-hidden': 'true' });
  const lanternes = h('div', { class: 'focus-lanternes', 'aria-hidden': 'true' }, ...Array.from({ length: NB_LANTERNES }, () => h('span', { class: 'focus-lanterne' })));
  const element = h('div', { class: 'vue vue-focus' },
    h('div', { class: 'focus-tete' }, h('h1', { tabindex: '-1' }, VUE_FOCUS.titre), veilleur),
    h('p', { class: 'aide-courte' }, 'Un minuteur de concentration, sans score ni série. Les sons ne se lancent que sur votre demande.'),
    h('p', { class: 'aide-courte' }, 'Le carillon et la notification de fin ne fonctionnent que lorsque cette page est ouverte. Ailleurs dans l’application, le bloc continue : son temps reste visible dans l’en-tête, et sa fin vous est indiquée à votre retour.'),
    lanternes, zone);
  // La zone est montée tout de suite : le module ne lit jamais le document pour trouver sa racine, et l'état enregistré est repris.
  const instance = monter(zone, { baseSons: new URL('../../../sons/', import.meta.url).href, ouvrirPause: () => { location.hash = hashPour('pause'); } });
  let pose = '';
  const majRenard = () => {
    let p = 'accueil', allumees = 0;
    try { const maintenant = Date.now(), brut = localStorage.getItem(CLE_STOCKAGE); p = poseFocus(focusAffiche(brut, maintenant).phase); allumees = lanternesAllumees(F.progression(F.lire(brut ?? null, maintenant).etat, maintenant)); } catch { /* stockage indisponible */ }
    [...lanternes.children].forEach((l, i) => l.classList.toggle('allumee', i < allumees));
    if (p !== pose) { pose = p; veilleur.dataset.pose = p; veilleur.replaceChildren(renard(p)); }
  };
  majRenard();
  const minuteur = setInterval(majRenard, 1000);
  return { cle: 'focus', titre: VUE_FOCUS.titre, element, fin: () => { clearInterval(minuteur); instance.detruire(); }, instance };
}
