// KOTONOHA 2 · fiches natives : rapport de couverture chiffré (aucune donnée n'est modifiée ni ajoutée).
import { contenuReel } from './fiches.js';

/** @param {ReturnType<import('./fiches.js').construireFiches>} res */
export function rapportCouverture(res) {
  const compte = (pred) => res.fiches.filter(pred).length;
  const parType = {}, parFacette = {};
  for (const f of res.fiches) { parType[f.type] = (parType[f.type] ?? 0) + 1; const k = `${f.type}/${f.facette}`; parFacette[k] = (parFacette[k] ?? 0) + 1; }
  const vocabSens = res.fiches.filter((f) => f.type === 'vocabulaire' && f.facette === 'V-SEN');
  const gram = res.fiches.filter((f) => f.type === 'grammaire' && f.facette === 'G-COMP');
  const kanji = res.fiches.filter((f) => f.type === 'kanji' && f.facette === 'K-SEN');
  const somme = (liste, fn) => liste.reduce((n, f) => n + fn(f), 0);
  return {
    total: res.fiches.length, parType, parFacette,
    elements: { vocabulaire: res.mots.length, kanji: res.kanjis.length, grammaire: gram.length },
    vocabulaire: {
      mots: vocabSens.length,
      avecExempleReel: vocabSens.filter((f) => f.donnees.exemplesTotal > 0).length,
      sansExempleReel: vocabSens.filter((f) => f.donnees.exemplesTotal === 0).length,
      avecKanji: compte((f) => f.type === 'vocabulaire' && f.facette === 'V-LEC'),
      sensAnglais: vocabSens.filter((f) => f.donnees.langueSens === 'en').length,
    },
    kanji: {
      kanji: kanji.length,
      sansVocabulaireAssocie: kanji.filter((f) => f.donnees.vocabulaireAssocie.length === 0).length,
      motsAssociesTotal: somme(kanji, (f) => f.donnees.vocabulaireAssocie.length),
      motsAssociesSansLecture: somme(kanji, (f) => f.donnees.vocabulaireAssocie.filter((a) => !a.lecture).length),
      motsAssociesAvecSens: somme(kanji, (f) => f.donnees.vocabulaireAssocie.filter((a) => a.sens).length),
      avecDistinctions: 0, // le corpus ne contient aucune « distinction importante » par kanji : aucune n'est produite
      sansLectureOn: kanji.filter((f) => !f.donnees.on.length).length,
      sansLectureKun: kanji.filter((f) => !f.donnees.kun.length).length,
    },
    grammaire: {
      points: gram.length,
      avecNuance: gram.filter((f) => f.donnees.nuances.length).length,
      avecRestriction: gram.filter((f) => f.donnees.restrictions.length).length,
      avecRegistre: gram.filter((f) => f.donnees.registres.length).length,
      avecNoteDeLecon: gram.filter((f) => f.donnees.noteLecon).length,
      sansExemple: gram.filter((f) => !f.donnees.exemples.length).length,
      sansConstruction: gram.filter((f) => !f.donnees.construction).length,
      sansEmploi: gram.filter((f) => !f.donnees.emploi).length,
      sansExplication: gram.filter((f) => !f.donnees.explication).length,
    },
    contexte: { mot: compte((f) => f.type === 'contexte' && f.facette === 'V-SEN'), grammaire: compte((f) => f.type === 'contexte' && f.facette === 'G-COMP') },
    fichesSansContenuReel: compte((f) => !contenuReel(f)),
  };
}
