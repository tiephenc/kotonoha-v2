// KOTONOHA 2 · temps d'étude actif. Les écrans d'étude (leçons, révisions, fiches, kanji, lecture, écoute, examens…) ouvrent une
// séance ; elle compte le temps où l'on agit vraiment (un geste, une touche, un défilement), page visible : un silence de plus de
// PLAFOND ne compte que pour PLAFOND (on lit une explication) et un onglet masqué ne compte pas. La séance est écrite au journal
// (opération `session` : début, fin, temps actif en ms) quand on quitte l'étude, quand la page passe en arrière-plan, et au plus
// tard toutes les DUREE_MAX. Ce sont ces opérations que lisent le profil, les progrès, le calendrier et la jauge du jour.
import { newId } from '../../core/ids.js';

/** Un silence plus long ne compte que pour cette durée (lecture d'une explication, réflexion). */
export const PLAFOND = 90e3;
/** Une séance plus courte n'est pas écrite (passage éclair). */
export const MIN_ACTIF = 5e3;
/** Une longue séance est écrite par morceaux (rien n'est perdu si l'onglet se ferme brutalement). */
export const DUREE_MAX = 10 * 60e3;

/** Les vues d'étude (les jeux, la maison, le voyage, le profil et les réglages n'en sont pas). */
export const VUES_ETUDE = Object.freeze(new Set(['parcours', 'lecon', 'revision', 'erreurs', 'anki', 'positionnement', 'kana', 'examen', 'examens',
  'foret', 'defi', 'fiches', 'vocab', 'kanji', 'lire', 'ecoute', 'atelier']));

/**
 * Chronomètre pur : `debut(t)`, `activite(t)`, `fin(t)` -> séance { start, end, active } ou null (rien à écrire).
 * Le temps entre deux activités compte, plafonné à `plafond`.
 */
export function creerChrono(plafond = PLAFOND) {
  let start = null, dernier = 0, active = 0;
  return {
    get enCours() { return start != null; },
    debut(t) { if (start == null) { start = t; dernier = t; active = 0; } },
    activite(t) { if (start == null) return; active += Math.max(0, Math.min(t - dernier, plafond)); dernier = Math.max(dernier, t); },
    /** Durée depuis le début (pour couper les longues séances). */
    age(t) { return start == null ? 0 : t - start; },
    fin(t) {
      if (start == null) return null;
      this.activite(t);
      const s = { start: Math.round(start), end: Math.round(Math.max(t, start)), active: Math.round(Math.min(active, Math.max(0, t - start))) };
      start = null; active = 0;
      return s.active >= MIN_ACTIF ? s : null;
    },
  };
}

/**
 * Branche le chronomètre sur l'application. `vueDe()` : la vue affichée ; `ecrire(sujet, payload)` : écriture au journal.
 * @returns {{ maj: () => void, arreter: () => void }}
 */
export function installerTempsEtude({ vueDe, ecrire, maintenant = () => Date.now(), doc = document, fen = window }) {
  const chrono = creerChrono();
  const visible = () => doc.visibilityState !== 'hidden';
  const etude = () => visible() && VUES_ETUDE.has(vueDe());
  function clore() {
    const s = chrono.fin(maintenant());
    if (s) Promise.resolve(ecrire(newId('ku', 'ses', s.start), s)).catch(() => { /* le journal signale lui-même un échec d'écriture */ });
  }
  function maj() {
    if (etude()) { if (!chrono.enCours) chrono.debut(maintenant()); else if (chrono.age(maintenant()) >= DUREE_MAX) { clore(); chrono.debut(maintenant()); } }
    else if (chrono.enCours) clore();
  }
  const surActivite = () => { if (!chrono.enCours) { maj(); return; } chrono.activite(maintenant()); if (chrono.age(maintenant()) >= DUREE_MAX) maj(); };
  const EVTS = ['pointerdown', 'keydown', 'input', 'wheel', 'scroll', 'touchstart'];
  for (const e of EVTS) doc.addEventListener(e, surActivite, { capture: true, passive: true });
  doc.addEventListener('visibilitychange', maj);
  fen.addEventListener('pagehide', clore);
  maj();
  return {
    maj,
    arreter() { clore(); for (const e of EVTS) doc.removeEventListener(e, surActivite, { capture: true }); doc.removeEventListener('visibilitychange', maj); fen.removeEventListener('pagehide', clore); },
  };
}
