// KOTONOHA 2 · espace Lire : « mes mots ». Un mot rencontré en lisant devient un document `note` de genre « mot » (même magasin que le
// carnet : sauvegardé, exporté, synchronisé, avec corbeille et conflits). Choix de conception : une note par mot et par sens retenu,
// qui garde le texte d'origine et la phrase où le mot a été vu ; aucune marque n'est écrite dans le texte lui-même (le texte de
// l'apprenant reste tel qu'il l'a collé). Les mots déjà retenus sont signalés dans le texte au moment de l'affichage.
import { donneesMot, motsRetenus, dejaRetenu } from './logique.js';

/**
 * @param {any} ctx
 * @param {() => {sorte: 'lecon'|'texte', ref: string, titre: string}} source texte en cours de lecture
 */
export function gestionMots(ctx, source) {
  let notes = [];
  const charger = async () => { notes = await ctx.docs.lister('note'); return notes; };
  const cle = (d) => `${d.data.mot}|${d.data.lecture || ''}`;
  return {
    charger,
    /** Clés `mot|lecture` des mots retenus. */
    retenus: () => new Set(motsRetenus(notes).map(cle)),
    /** @returns {Promise<'ajoute'|'deja'|'echec'>} */
    async retenir(entree, phrase) {
      try {
        await charger();
        if (dejaRetenu(notes, entree.mot, entree.lecture)) { ctx.notifier(`« ${entree.mot} » est déjà dans vos mots.`, 'info'); return 'deja'; }
        const r = await ctx.docs.creer('note', donneesMot({ ...entree, source: source(), phrase }));
        ctx.confirmer(r, `« ${entree.mot} » ajouté à vos mots.`);
        await charger();
        return 'ajoute';
      } catch (e) { ctx.echec(e); return 'echec'; }
    },
    /** Mots retenus du texte donné (`ref`). */
    duTexte: (ref) => motsRetenus(notes).filter((d) => d.data.source?.ref === ref),
    tous: () => motsRetenus(notes),
  };
}
