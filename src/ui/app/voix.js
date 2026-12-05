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
/**
 * Lit des phrases à la suite. `phrases` : textes, ou {texte, hauteur} (hauteur de voix par locuteur, 0,5 à 2).
 * @param {(string|{texte: string, hauteur?: number})[]} phrases @param {{fin?: () => void, erreur?: () => void, vitesse?: number}} o @returns {() => void} arrêt
 */
export function lire(phrases, { fin = () => {}, erreur = () => {}, vitesse = 1 } = {}) {
  const s = synthese(), voix = voixJaponaise();
  if (!s || !voix) { erreur(); return () => {}; }
  s.cancel();
  let arrete = false;
  phrases.forEach((t, i) => {
    const p = typeof t === 'string' ? { texte: t } : t;
    const u = new SpeechSynthesisUtterance(p.texte);
    u.lang = 'ja-JP'; u.rate = vitesse; if (p.hauteur) u.pitch = p.hauteur; try { u.voice = voix; } catch { /* voix simulée : la langue suffit */ }
    if (i === phrases.length - 1) u.onend = () => { if (!arrete) fin(); };
    u.onerror = () => { if (!arrete) { arrete = true; erreur(); } };
    s.speak(u);
  });
  return () => { arrete = true; s.cancel(); };
}
