// KOTONOHA 2 · atelier : POINT D'EXTENSION de la correction externe.
//
// Aujourd'hui, AUCUN service de correction n'est connecté à KOTONOHA : le texte de l'apprenant n'est envoyé nulle part et aucune
// correction automatique n'est proposée ni prétendue. Les vérifications automatiques portent sur la forme seulement.
//
// Pour brancher un correcteur (hors de ce dépôt, avec l'accord explicite du propriétaire du projet : il faudrait alors informer
// l'apprenant, obtenir son consentement avant tout envoi et réviser la politique de sécurité du contenu), il suffit d'assigner une
// fonction asynchrone :
//
//   import { extension } from './correction.js';
//   extension.correcteurExterne = async (texte, contexte) => ({ texte: '…correction en français…' });
//
// `contexte` : { sujet: string|null, niveau: string, points: string[] }. La fonction doit renvoyer une chaîne ou { texte }.
// Absente par défaut : `correcteurDisponible()` est alors faux et l'interface le dit.
import { CORR_MAX } from './logique.js';

export const extension = { correcteurExterne: undefined };

export const correcteurDisponible = () => typeof extension.correcteurExterne === 'function';

/** Demande une correction au correcteur externe (s'il existe). @returns {Promise<string>} */
export async function demanderCorrection(texte, contexte) {
  if (!correcteurDisponible()) { const e = new Error('aucun correcteur n’est connecté'); e.code = 'absent'; throw e; }
  const r = await extension.correcteurExterne(texte, contexte);
  return String(r && typeof r === 'object' ? r.texte : r ?? '').slice(0, CORR_MAX);
}
