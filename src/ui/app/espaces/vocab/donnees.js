// KOTONOHA 2 · Vocabulaire : chargement des mots (leçons du catalogue + listes de fréquence JMdict vérifiées par empreinte).
// Une seule construction par session ; si JMdict est indisponible, les mots des leçons restent utilisables (erreur signalée, nouvel essai possible).
import { EMPREINTE_JMV, LICENCE_JMV } from '../../../../core/dictionnaire.js';
import { construireMots } from './logique.js';

const ADRESSE_JMV = new URL('../../../../../donnees/catalogue-v1/v1-jmv.json', import.meta.url).href;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const LICENCE = LICENCE_JMV;
export const MENTION_JMDICT = 'Listes de fréquence : JMdict, Electronic Dictionary Research and Development Group (EDRDG), licence CC BY-SA 4.0, données reprises sans modification (sens en anglais).';

async function lireJmv(f) {
  const r = await f(ADRESSE_JMV);
  if (!r.ok) throw new Error(`listes de fréquence indisponibles (HTTP ${r.status})`);
  const texte = await r.text();
  if (hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte))) !== EMPREINTE_JMV) throw new Error('listes de fréquence altérées (empreinte différente)');
  return JSON.parse(texte).valeur;
}

/**
 * @param {any} ctx @returns {Promise<ReturnType<typeof construireMots> & {erreurJmv: string|null}>}
 */
export function chargerMots(ctx, f = globalThis.fetch) {
  if (ctx._motsVocab) return ctx._motsVocab;
  ctx._motsVocab = (async () => {
    const lecons = ctx.cat.lecons();
    let jmv = null, erreurJmv = null;
    try { jmv = await lireJmv(f); } catch (e) { erreurJmv = e.message || 'listes de fréquence indisponibles'; }
    const d = construireMots(lecons, jmv);
    return { ...d, erreurJmv };
  })();
  // une erreur de listes n'est pas gardée : le prochain accès réessaie (mots des leçons toujours servis)
  ctx._motsVocab.then((d) => { if (d.erreurJmv) ctx._motsVocab = null; });
  return ctx._motsVocab;
}
