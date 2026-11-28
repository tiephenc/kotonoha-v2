// KOTONOHA 2.0 · enregistrement du service worker (hors ligne, 07 §7 et §8). Les données de l'apprenant (journal, IndexedDB)
// ne passent jamais par le cache : le service worker ne garde que les fichiers de l'application d'une version donnée.
// Mise à jour : jamais imposée pendant une activité. Une nouvelle version installée attend ; l'apprenant est prévenu et
// choisit quand l'appliquer (rechargement de la page). Sans action de sa part, elle s'applique à la prochaine ouverture.
import { HORS_LIGNE_ACTIF } from './hors-ligne-config.js';

/**
 * @param {{proposerMiseAJour: (appliquer: () => void) => void}} o
 * @returns {Promise<{etat: 'inactif'|'echec'|'actif'}>}
 */
export async function activerHorsLigne({ proposerMiseAJour }) {
  if (!HORS_LIGNE_ACTIF || !('serviceWorker' in navigator)) return { etat: 'inactif' };
  let reg;
  try { reg = await navigator.serviceWorker.register('./sw.js', { scope: './' }); } catch { return { etat: 'echec' }; }
  let demande = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (demande) { demande = false; location.reload(); } });
  const proposer = (w) => {
    // première installation (aucune version en service) : rien à proposer, la version courante est déjà affichée
    if (!w || !navigator.serviceWorker.controller) return;
    proposerMiseAJour(() => { demande = true; w.postMessage({ type: 'activer' }); });
  };
  if (reg.waiting) proposer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    w?.addEventListener('statechange', () => { if (w.state === 'installed') proposer(w); });
  });
  // une page restée ouverte longtemps vérifie de temps en temps si une version plus récente est publiée
  setInterval(() => { reg.update().catch(() => {}); }, 6 * 3600 * 1000);
  return { etat: 'actif' };
}
