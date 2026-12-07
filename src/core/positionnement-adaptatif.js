// KOTONOHA 2.0 · test de positionnement adaptatif par niveau (domaine pur), en étude personnelle : il s'appuie sur les
// questions du parcours dont le niveau est ESTIMÉ (corpus V1, parcours N5 et N1), signalées comme telles ; le résultat est une
// orientation, jamais un niveau certifié. Déroulement : un bloc de questions par niveau (grammaire, vocabulaire, kanji),
// en commençant au N4 ; un bloc réussi fait monter, un bloc échoué fait descendre ; le test s'arrête dès que le niveau est
// encadré. Aucun retour question par question ; « Je ne sais pas » compte comme non su. L'apprenant choisit ensuite.

import { melangerOptions } from './melange.js';

export const ORDRE = Object.freeze(['N5', 'N4', 'N3', 'N2', 'N1']);
export const DEPART = 'N4';
export const PAR_COMPETENCE_NIVEAU = 4;
/** Seuils provisoires [Hyp] : bloc réussi à 10 sur 12 au moins, échoué à 6 sur 12 au plus ; entre les deux, niveau en cours. */
export const SEUIL_REUSSI = 5 / 6;
export const SEUIL_ECHEC = 3 / 6;
export const COMPETENCES_NIVEAU = Object.freeze([
  ['grammaire', 'Grammaire', (it) => it.source === 'quiz'],
  ['vocabulaire', 'Vocabulaire', (it) => it.facette === 'V-SEN'],
  ['kanji', 'Kanji', (it) => it.facette === 'K-SEN'],
]);

/** Tirage déterministe (graine) d'un élément sur `n`. */
const tirage = (graine) => { let x = [...String(graine)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return () => (x = (x * 1103515245 + 12345) >>> 0) / 2 ** 32; };

/**
 * Blocs par niveau : pour chaque niveau, `PAR_COMPETENCE_NIVEAU` questions de chaque compétence, prises dans des leçons différentes.
 * @param {any[]} questions questions du parcours (`niveau`, `lecon`, `source`, `facette`, `options`, `reponse`)
 * @returns {Record<string, any[]>} niveau -> questions (niveaux sans bloc complet absents)
 */
export function blocsParNiveau(questions, { graine = 0, dejaVues = new Set() } = {}) {
  const r = tirage(graine), blocs = {};
  for (const n of ORDRE) {
    const bloc = [];
    for (const [cle, , filtre] of COMPETENCES_NIVEAU) {
      const pool = questions.filter((q) => q.niveau === n && filtre(q) && Array.isArray(q.options) && q.options.length >= 2 && !q.support);
      // questions jamais vues d'abord, puis une par leçon, dans un ordre tiré
      const ordre = pool.map((q) => [dejaVues.has(q.id) ? 1 : 0, r(), q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
      const pris = [], lecons = new Set();
      for (const q of ordre) { if (pris.length >= PAR_COMPETENCE_NIVEAU) break; if (lecons.has(q.lecon)) continue; lecons.add(q.lecon); pris.push({ ...q, competence: cle }); }
      if (pris.length < PAR_COMPETENCE_NIVEAU) { bloc.length = 0; break; }
      bloc.push(...pris);
    }
    if (bloc.length) blocs[n] = bloc;
  }
  return blocs;
}

/**
 * Déroulement adaptatif. Avec `graine`, les options de chaque question sont mélangées ICI, une fois : `courant` est la question
 * telle qu'elle est affichée, et `repondre(choix)` compare l'index affiché à la bonne réponse de cette même question.
 * @param {Record<string, any[]>} blocs @param {string} [depart] @param {{graine?: string}} [o]
 */
export function creerTestAdaptatif(blocsBruts, depart = DEPART, { graine = null } = {}) {
  const blocs = graine == null ? blocsBruts : Object.fromEntries(Object.entries(blocsBruts).map(([n, qs]) => [n, qs.map((q) => melangerOptions(q, graine))]));
  const niveaux = ORDRE.filter((n) => blocs[n]);
  if (!niveaux.length) throw new Error('aucun bloc de niveau');
  let niveau = niveaux.includes(depart) ? depart : niveaux[0], k = 0, fini = false;
  const resultats = []; // {niveau, justes, total, nsp, issue}
  let courant = { niveau, justes: 0, nsp: 0, total: blocs[niveau].length };
  const voisin = (n, pas) => { const i = ORDRE.indexOf(n) + pas; return i >= 0 && i < ORDRE.length && blocs[ORDRE[i]] ? ORDRE[i] : null; };
  const t = {
    get fini() { return fini; },
    get courant() { return fini ? null : blocs[niveau][k]; },
    get niveau() { return niveau; },
    get position() { return { bloc: resultats.length + 1, question: k + 1, total: blocs[niveau].length }; },
    get resultats() { return resultats.slice(); },
    /** @param {number|null} choix index de l'option, null pour « Je ne sais pas » @returns {{juste: boolean, nsp: boolean, changement: string|null}} */
    repondre(choix) {
      if (fini) throw new Error('test terminé');
      const q = blocs[niveau][k];
      if (choix !== null && (!Number.isInteger(choix) || choix < 0 || choix >= q.options.length)) throw new RangeError('choix invalide');
      const juste = choix !== null && choix === q.reponse;
      if (juste) courant.justes++; if (choix === null) courant.nsp++;
      k++;
      let changement = null;
      if (k >= blocs[niveau].length) {
        const taux = courant.justes / courant.total;
        const issue = taux >= SEUIL_REUSSI ? 'reussi' : taux <= SEUIL_ECHEC ? 'echoue' : 'en-cours';
        resultats.push({ ...courant, issue });
        const vus = new Set(resultats.map((x) => x.niveau));
        const suivant = issue === 'reussi' ? voisin(niveau, 1) : issue === 'echoue' ? voisin(niveau, -1) : null;
        if (!suivant || vus.has(suivant)) fini = true;
        else { niveau = suivant; k = 0; courant = { niveau, justes: 0, nsp: 0, total: blocs[niveau].length }; changement = niveau; }
      }
      return { juste, nsp: choix === null, changement };
    },
    /** Niveau conseillé et raison, une fois le test fini. */
    conseil() {
      if (!fini) throw new Error('test en cours');
      const parNiveau = Object.fromEntries(resultats.map((x) => [x.niveau, x]));
      const reussis = resultats.filter((x) => x.issue === 'reussi').map((x) => x.niveau);
      const autres = resultats.filter((x) => x.issue !== 'reussi').map((x) => x.niveau);
      // niveau conseillé : le plus facile des niveaux non réussis au-dessus des niveaux réussis ; sinon, au-delà du plus difficile réussi
      const plusHautReussi = reussis.sort((a, b) => ORDRE.indexOf(b) - ORDRE.indexOf(a))[0] ?? null;
      const candidats = autres.filter((n) => !plusHautReussi || ORDRE.indexOf(n) > ORDRE.indexOf(plusHautReussi)).sort((a, b) => ORDRE.indexOf(a) - ORDRE.indexOf(b));
      let niveauConseille = candidats[0] ?? (plusHautReussi ? (voisin(plusHautReussi, 1) ?? plusHautReussi) : autres.sort((a, b) => ORDRE.indexOf(a) - ORDRE.indexOf(b))[0]);
      const debutant = !plusHautReussi && parNiveau.N5 && parNiveau.N5.issue === 'echoue';
      const detail = resultats.map((x) => `${x.niveau} : ${x.justes} sur ${x.total}`).join(' ; ');
      const raison = debutant ? `Les questions du N5 ont été difficiles (${detail}) : commencez par les kana, puis par le début du N5.`
        : plusHautReussi === niveauConseille ? `Vous avez réussi les questions de tous les niveaux proposés (${detail}) : le ${niveauConseille} est le plus avancé du parcours.`
          : plusHautReussi ? `Vous avez réussi le ${plusHautReussi} et pas encore le ${niveauConseille} (${detail}) : le ${niveauConseille} est un bon point de départ.`
            : `Résultats : ${detail}. Le ${niveauConseille} est un bon point de départ.`;
      return { niveau: niveauConseille, debutant, raison, resultats: resultats.slice() };
    },
  };
  return t;
}
