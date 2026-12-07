// KOTONOHA 2 · fiches natives : point d'entrée.
export { construireFiches, chargerFiches, contenuReel, sujetDeFiche, TYPES, FACETTES_FICHES, MAX_EXEMPLES_VOCAB } from './fiches.js';
export { rapportCouverture } from './couverture.js';
export { contientLeMot, occurrencesDuMot, unitesDePhrase, motAvecLecture, phrases, nuancesEtRestrictions, masquerKanji, MASQUE, sansFurigana } from './correspondance.js';
// Planification des fiches (lot B+D1) : état dérivé, cartes unifiées, file du jour, statistiques, recherche.
export { REGLAGES_DEFAUT, FAMILLES, familleDeFacette, fuseauLocal, noteDe, reglagesDepuisJournal, reglagesEffectifs, reglagesGeneraux, optionsNatives, appliquerReglagesPaquet, gestionDepuisJournal, evenementsParSujet, rejeu, etatNatif, genreDe } from './planification.js';
export { cartesAnki, cartesNatives, TAILLE_TRANCHE } from './cartes.js';
export { fileDuJour, seancePersonnalisee, intercaler, empreinte } from './file.js';
export { statistiquesFiches, MURE_JOURS } from './statistiques.js';
export { chercher, analyser, jetons } from './recherche.js';
export { lecturesDepuisAnki, fusionnerLectures } from './lectures-anki.js';
