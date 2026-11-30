// KOTONOHA 2 · espace Écoute : aides communes aux pages (adresses, avancement relu depuis le journal, enregistrement des réponses).
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../../../app/etude.js';
import { enregistrerReponse, sujetReponse } from '../../../../app/reponses.js';
import { rattacherPerso } from '../../../../core/exercices.js';

export const MODES = Object.freeze([['ecouter', 'Écouter'], ['shadowing', 'Shadowing'], ['dictee', 'Dictée'], ['comprendre', 'Comprendre']]);
/** Adresse d'une écoute (`#/ecoute/l12`, `#/ecoute/l12/dictee`). Les identifiants sont des jetons sûrs pour le routeur. */
export const adresse = (id, mode) => `#/ecoute/${id}${mode && mode !== 'ecouter' ? `/${mode}` : ''}`;
export const adresseNiveau = (niveau) => `#/ecoute/${niveau.toLowerCase()}`;

export const etudePerso = (ctx) => lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;

/** Identifiants stables des réponses (espace de noms `ecoute:`, sans japonais ; liés à l'écoute et au rang de la réplique). */
export const idDictee = (e, k) => `ecoute:dic:${e.id}-${k}`;
export const idTrous = (e, k) => `ecoute:dit:${e.id}-${k}`;
export const idShadowing = (e) => `ecoute:sh:${e.id}`;

/**
 * Avancement d'une écoute, relu depuis le journal (jamais stocké à part) : phrases de dictée essayées et réussies,
 * questions de compréhension répondues et réussies, shadowing noté.
 */
export function avancement(journal, e) {
  const learn = journal.view.learn ?? {};
  const compte = (suj) => learn[suj] ?? null;
  let dicteeEssayees = 0, dicteeReussies = 0;
  e.lignes.forEach((_, k) => {
    for (const id of [idDictee(e, k), idTrous(e, k)]) { const s = compte(`kc:${id}`); if (s?.n) { dicteeEssayees++; if (s.ok) dicteeReussies++; } }
  });
  let questionsRepondues = 0, questionsReussies = 0;
  for (const q of e.questions) { const s = compte(sujetReponse(rattacherPerso(q))); if (s?.n) { questionsRepondues++; if (s.ok) questionsReussies++; } }
  const sh = compte(`kc:${idShadowing(e)}`);
  const vide = !dicteeEssayees && !questionsRepondues && !sh?.n;
  return { dicteeEssayees, dicteeReussies, questionsRepondues, questionsReussies, shadowing: sh?.n ?? 0, vide };
}

/**
 * Écrit une réponse d'écoute au journal (réponse d'entraînement, preuve de type « texte »). Rend true si elle est enregistrée ;
 * en cas d'échec, l'apprenant est prévenu (la réponse reste dans le tampon du journal).
 */
export async function noter(ctx, id, ok, ms) {
  try {
    const r = await enregistrerReponse(ctx.journal, { id, source: 'ecoute' }, { ok, ms: Number.isSafeInteger(ms) ? ms : undefined, ctx: 'pratique' });
    if (!r.saved) { ctx.signaler('Votre réponse n’est pas encore enregistrée sur cet appareil. Elle est gardée en attente : exportez-la ou réessayez depuis le bandeau.'); return false; }
    return true;
  } catch (err) { ctx.echec(err); return false; }
}

export const pluriel = (n, mot, plur = `${mot}s`) => `${n} ${n > 1 ? plur : mot}`;
