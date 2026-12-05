// KOTONOHA 2 · moment de la journée et saison (heure locale) : salut de l'accueil et pose de Kitsune.
// La scène SVG de « La maison au fil du jour » a été retirée au retour du visuel de la V1 (affiche teinte semée de kamon).
export const MOMENTS = Object.freeze(['matin', 'jour', 'soir', 'nuit']);
export const SAISONS = Object.freeze(['printemps', 'ete', 'automne', 'hiver']);

/** Moment de la journée et saison d'une date (heure locale). Juin est la saison des pluies (tsuyu). */
export function momentDe(t = Date.now()) {
  const d = new Date(t), hr = d.getHours(), m = d.getMonth() + 1;
  const moment = hr >= 5 && hr < 10 ? 'matin' : hr >= 10 && hr < 17 ? 'jour' : hr >= 17 && hr < 20 ? 'soir' : 'nuit';
  const saison = m >= 3 && m <= 5 ? 'printemps' : m >= 6 && m <= 8 ? 'ete' : m >= 9 && m <= 11 ? 'automne' : 'hiver';
  const salut = moment === 'matin' ? { ja: 'おはようございます', fr: 'Bonjour' } : moment === 'jour' ? { ja: 'こんにちは', fr: 'Bonjour' } : { ja: 'こんばんは', fr: 'Bonsoir' };
  return { moment, saison, pluie: m === 6, salut };
}
