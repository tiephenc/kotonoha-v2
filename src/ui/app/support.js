// KOTONOHA 2.0 · supports des questions de compréhension : texte à lire et dialogue à écouter. Partagés par la leçon,
// les séries d'exercices (révision, test de module) et l'examen d'entraînement : une question de lecture ou d'écoute
// n'est jamais posée sans son texte ou son dialogue.
import { h, jaFurigana } from './dom.js';
import { bouton } from './composants-app.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { sansFurigana } from '../../core/catalogue.js';
import { voixJaponaise, lire, VITESSE_LENTE } from './voix.js';

const NB = ' ';
const locuteur = (p) => (p === 'F' ? 'Femme' : p === 'M' ? 'Homme' : p);

/** Texte à lire : titre et paragraphes. `e` : {title, paras}. */
export function blocTexte(e) {
  return [e.title ? h('p', { class: 'sous-rubrique' }, jaFurigana(e.title)) : null, ...e.paras.map((p) => jaFurigana(p, 'p', { class: 'lecture-texte' }))];
}

/**
 * Dialogue à écouter : lecture seulement sur action ; transcription repliable. `e` : {title, lines}.
 * @param {any} ctx @param {{title?: string, lines: string[][]}} e @param {string} id @param {any} [entete] nœud placé sous le titre (mention de validation)
 */
export function blocEcoute(ctx, e, id, entete = null) {
  const etat = h('p', { class: 'aide-courte', role: 'status' });
  // Locuteurs distingués : une voix de femme pour F et F2, d’homme pour M et M2 (voix.js) ; la hauteur sert aux autres.
  const ordreLoc = [...new Set(e.lines.map((x) => x[0]))];
  const hauteur = (loc) => [0.85, 1.2, 1][ordreLoc.indexOf(loc) % 3];
  const phrases = e.lines.map((x) => ({ texte: sansFurigana(x[1]), loc: x[0], hauteur: hauteur(x[0]) }));
  const vitesse = () => (lirePref(ctx.journal, 'voix.lente', false) ? VITESSE_LENTE : 1);
  const LIB = 'Écouter le dialogue', STOP = 'Arrêter la lecture';
  let arret = null, bloque = false;
  const btn = bouton(LIB, 'btn-secondaire', async () => {
    if (bloque) return;
    if (arret) { arret(); arret = null; btn.textContent = LIB; etat.textContent = 'Lecture arrêtée.'; return; }
    etat.textContent = 'Lecture en cours.'; btn.textContent = STOP;
    arret = lire(phrases, { vitesse: vitesse(),
      fin: () => { arret = null; btn.textContent = LIB; etat.textContent = 'Lecture terminée.'; },
      erreur: () => { arret = null; btn.textContent = LIB; etat.textContent = 'La lecture a échoué : la voix du navigateur n’a pas répondu. Le texte reste lisible ci-dessous.'; },
    });
  });
  // Lecture lente : réglage mémorisé (journal), valable pour toutes les écoutes.
  const lente = h('input', { type: 'checkbox', id: `${id}-lente`, class: 'chk-natif' });
  lente.checked = lirePref(ctx.journal, 'voix.lente', false) === true;
  lente.addEventListener('change', async () => { try { const r = await reglerPref(ctx.journal, 'voix.lente', lente.checked); ctx.confirmer?.(r, lente.checked ? 'Lecture lente activée.' : 'Lecture à vitesse normale.'); } catch (err) { lente.checked = !lente.checked; ctx.echec?.(err); } });
  const aideVoix = h('details', { class: 'aide-voix' }, h('summary', {}, 'Installer une voix japonaise'),
    h('ul', {}, h('li', {}, 'Windows : Paramètres, Heure et langue, Voix, Ajouter des voix, japonais.'),
      h('li', {}, 'Android : Paramètres, Accessibilité, Synthèse vocale, moteur Google, Installer les données vocales, japonais.'),
      h('li', {}, 'iPhone et iPad : Réglages, Accessibilité, Contenu énoncé, Voix, japonais.'),
      h('li', {}, 'Rechargez ensuite la page.')));
  // Réécoute d'une réplique, depuis la transcription.
  const reecouter = (k) => {
    const b = h('button', { type: 'button', class: 'btn btn-discret reecouter', 'aria-label': `Réécouter la réplique ${k + 1}` }, 'Réécouter');
    b.addEventListener('click', () => { if (bloque) return; arret?.(); btn.textContent = LIB; etat.textContent = `Réplique ${k + 1}.`; arret = lire([phrases[k]], { vitesse: vitesse(), fin: () => { arret = null; }, erreur: () => { arret = null; } }); });
    return b;
  };
  const maj = () => {
    aideVoix.hidden = !!voixJaponaise() || !lirePref(ctx.journal, 'voix.active', true);
    const active = lirePref(ctx.journal, 'voix.active', true), voix = voixJaponaise();
    bloque = !active || !voix;
    if (bloque) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
    if (arret) return;
    etat.textContent = !active ? 'La synthèse vocale est désactivée dans les réglages.' : !voix ? 'Écoute indisponible : aucune voix japonaise n’est installée sur cet appareil. Le texte reste lisible ci-dessous ; l’aide plus bas explique comment en installer une.' : 'Une voix japonaise est disponible. La lecture ne démarre que sur votre action.';
  };
  maj();
  return { maj, arreter: () => { if (arret) { arret(); arret = null; } }, noeuds: [e.title ? h('p', { class: 'sous-rubrique' }, jaFurigana(e.title)) : null, entete, h('div', { class: 'barre-actions' }, btn, h('label', { class: 'option-lente', for: `${id}-lente` }, lente, ' Lecture lente')), etat,
    h('p', { class: 'aide-courte' }, 'Voix de synthèse de votre appareil, pas un enregistrement : l’intonation peut être imparfaite.'),
    aideVoix,
    h('details', { class: 'transcription', id: `${id}-transcription` }, h('summary', {}, 'Afficher la transcription'),
      h('ul', { class: 'dialogue' }, ...e.lines.map((x, k) => h('li', {}, h('span', { class: 'locuteur' }, `${locuteur(x[0])}${NB}: `), jaFurigana(x[1]), ' ', reecouter(k)))))] };
}

/**
 * Support d'une question (item `support` : {cle, type: 'lecture'|'ecoute', title, paras|lines}), replié dans un encadré
 * pour ne pas masquer la question. Rien si l'item n'en a pas.
 * @param {any} ctx @param {any} q @param {string} id @param {{ouvert?: boolean}} [o]
 */
export function supportQuestion(ctx, q, id, { ouvert = true } = {}) {
  const s = q.support;
  if (!s) return null;
  const corps = s.type === 'ecoute' ? blocEcoute(ctx, s, `${id}-sup`).noeuds : blocTexte(s);
  return h('details', { class: 'support-question', id: `${id}-support`, ...(ouvert ? { open: '' } : {}) },
    h('summary', {}, s.type === 'ecoute' ? 'Dialogue de la question' : 'Texte de la question'), ...corps);
}
