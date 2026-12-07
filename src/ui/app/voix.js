// KOTONOHA 2.0 · synthèse vocale du navigateur : seulement sur action, désactivable, état « indisponible » sans voix japonaise.
export const synthese = () => globalThis.speechSynthesis ?? null;
/** Voix japonaises installées sur cet appareil (la liste se remplit de façon asynchrone). */
export function voixJaponaises() {
  const s = synthese();
  if (!s || typeof s.getVoices !== 'function') return [];
  return s.getVoices().filter((v) => /^ja\b/i.test(v.lang));
}
/** Voix choisie par l'apprenant : mémorisée sur cet appareil seulement (les voix installées diffèrent d'un appareil à l'autre). */
export const CLE_VOIX = 'kotonoha2.voix';
export function voixChoisie() { try { return globalThis.localStorage?.getItem(CLE_VOIX) || null; } catch { return null; } }
export function choisirVoix(nom) { try { if (nom) globalThis.localStorage?.setItem(CLE_VOIX, String(nom)); else globalThis.localStorage?.removeItem(CLE_VOIX); return true; } catch { return false; } }
/** Voix japonaise à utiliser : celle choisie si elle est toujours installée, sinon la première ; null sans voix japonaise. */
export function voixJaponaise() {
  const toutes = voixJaponaises(), nom = voixChoisie();
  return (nom && toutes.find((v) => v.name === nom)) || toutes[0] || null;
}
/** Prévient quand la liste des voix change (elle se remplit de façon asynchrone). */
export function surVoix(f) {
  const s = synthese();
  if (!s || !s.addEventListener) return () => {};
  s.addEventListener('voiceschanged', f);
  return () => s.removeEventListener('voiceschanged', f);
}
export const VITESSE_LENTE = 0.7;

// ——— Une voix par locuteur ———
// Les dialogues notent leurs locuteurs F, M, F2, M2 (femme, homme, deuxième femme, deuxième homme). Une question peut demander
// ce qu'a dit la femme : la femme doit donc avoir une voix de femme. Si l'appareil a une voix japonaise féminine et une
// masculine, chacun a la sienne ; sinon la même voix, plus aiguë pour les femmes, plus grave pour les hommes.
const FEMININES = /haruka|ayumi|sayaka|nanami|kyoko|mizuki|shiori|mayu|aoi|o-ren|nozomi|misaki|yuna|female|女性|女/i;
const MASCULINES = /ichiro|otoya|keita|daichi|naoki|hattori|kenta|takumi|\bmale\b|男性|男/i;
/** Genre d'une voix installée, d'après son nom : 'f', 'm' ou null (inconnu). La voix « Google 日本語 » est féminine. */
export function genreVoix(v) {
  const n = String(v?.name ?? '');
  if (MASCULINES.test(n) && !/female/i.test(n)) return 'm';
  if (FEMININES.test(n) || /^google /i.test(n)) return 'f';
  return null;
}
/** Genre d'un locuteur de dialogue : 'f' (F, F2, Femme), 'm' (M, M2, Homme) ou null. */
export const genreLocuteur = (loc) => (/^(F\d*|Femme)$/i.test(String(loc ?? '')) ? 'f' : /^(M\d*|Homme)$/i.test(String(loc ?? '')) ? 'm' : null);
/**
 * La voix et la hauteur d'un locuteur. `toutes` : voix japonaises installées ; `defaut` : la voix choisie.
 * Deux personnes du même genre (F et F2) gardent la même voix mais pas la même hauteur.
 * @returns {{voix: any, hauteur: number}}
 */
export function voixLocuteur(loc, toutes = voixJaponaises(), defaut = voixJaponaise()) {
  const g = genreLocuteur(loc), second = /2$/.test(String(loc ?? ''));
  if (!g) return { voix: defaut, hauteur: 1 };
  const propre = genreVoix(defaut) === g ? defaut : toutes.find((v) => genreVoix(v) === g);
  if (propre) return { voix: propre, hauteur: second ? (g === 'f' ? 1.12 : 0.9) : 1 };
  // une seule sorte de voix : on la tire vers l'aigu ou vers le grave
  const gd = genreVoix(defaut);
  const hauteur = g === 'f' ? (gd === 'm' ? 1.45 : 1.25) : (gd === 'f' || gd === null ? 0.62 : 0.8);
  return { voix: defaut, hauteur: second ? hauteur * (g === 'f' ? 1.1 : 1.12) : hauteur };
}
/**
 * Lit des phrases à la suite. `phrases` : textes, ou {texte, loc, hauteur} (`loc` : locuteur du dialogue, F, M, F2, M2 ;
 * sinon `hauteur`, 0,5 à 2).
 * @param {(string|{texte: string, loc?: string, hauteur?: number})[]} phrases @param {{fin?: () => void, erreur?: () => void, vitesse?: number}} o @returns {() => void} arrêt
 */
export function lire(phrases, { fin = () => {}, erreur = () => {}, vitesse = 1 } = {}) {
  const s = synthese(), voix = voixJaponaise();
  if (!s || !voix) { erreur(); return () => {}; }
  s.cancel();
  let arrete = false;
  phrases.forEach((t, i) => {
    const p = typeof t === 'string' ? { texte: t } : t;
    const u = new SpeechSynthesisUtterance(p.texte);
    const vl = p.loc ? voixLocuteur(p.loc, voixJaponaises(), voix) : { voix, hauteur: p.hauteur };
    u.lang = 'ja-JP'; u.rate = vitesse; if (vl.hauteur) u.pitch = vl.hauteur; try { u.voice = vl.voix ?? voix; } catch { /* voix simulée : la langue suffit */ }
    if (i === phrases.length - 1) u.onend = () => { if (!arrete) fin(); };
    u.onerror = () => { if (!arrete) { arrete = true; erreur(); } };
    s.speak(u);
  });
  return () => { arrete = true; s.cancel(); };
}
