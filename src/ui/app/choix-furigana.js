// KOTONOHA 2 · choix des furigana : tous / selon mon niveau / aucun (V1 `applyFuri`). Même préférence que l'ancien interrupteur
// (`affichage.furigana`, l'interrupteur « Afficher les furigana » reste) ; une case « selon mon niveau » s'y ajoute et écrit le
// jeton « niveau » : aucune nouvelle opération.
import { h } from './dom.js';
import { interrupteur, caseACocher } from './composants-app.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { modeFurigana, valeurFurigana, SUJET_FURIGANA } from '../../core/furigana-niveau.js';

const CONFIRMATION = { tous: 'Furigana affichés.', niveau: 'Furigana masqués sur les kanji déjà étudiés.', aucun: 'Furigana masqués.' };

/** @returns {{element: HTMLElement, regler: () => void}} `regler` relit la préférence (après un changement venu d'ailleurs). */
export function choixFurigana(ctx, id) {
  const lire = () => modeFurigana(lirePref(ctx.journal, SUJET_FURIGANA, true));
  let niveauSouhaite = lire() === 'niveau';
  const ecrire = async (mode) => { const r = await reglerPref(ctx.journal, SUJET_FURIGANA, valeurFurigana(mode)); ctx.confirmer(r, CONFIRMATION[mode]); };
  const sw = interrupteur(id, 'Afficher les furigana', lire() !== 'aucun', async (on) => {
    try { await ecrire(on ? (niveauSouhaite ? 'niveau' : 'tous') : 'aucun'); } catch (e) { ctx.echec(e); regler(); }
    regler();
  });
  const niv = caseACocher(`${id}-niveau`, 'Selon mon niveau : masquer sur les kanji que j’ai déjà étudiés', lire() === 'niveau', async (cochee, input) => {
    niveauSouhaite = cochee;
    try { await ecrire(cochee ? 'niveau' : 'tous'); } catch (e) { ctx.echec(e); input.checked = !cochee; niveauSouhaite = !cochee; }
  });
  const aide = h('p', { class: 'aide-courte' }, 'Les furigana disparaissent sur les kanji des leçons que vous avez étudiées (section Kanji cochée ou leçon terminée), et restent sur les autres.');
  function regler() {
    const m = lire();
    sw.regler(m !== 'aucun'); niv.input.checked = m === 'niveau'; niv.input.disabled = m === 'aucun';
    if (m !== 'aucun') niveauSouhaite = m === 'niveau';
  }
  const element = h('div', { class: 'choix-furigana' }, sw.element, niv.element, aide);
  regler();
  return { element, regler };
}
