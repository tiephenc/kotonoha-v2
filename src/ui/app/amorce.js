// KOTONOHA 2.0 · point d'entrée de v2/index.html : démarre l'application réelle (aucun jeu de test, aucun serveur distant).
import { demarrer } from './coquille.js';
import { activerHorsLigne } from '../../app/hors-ligne.js';

// Une nouvelle version publiée n'est jamais appliquée d'office : l'apprenant choisit le moment (aucune activité interrompue).
const proposerMiseAJour = (appliquer) => window.KDS?.banniere(document.getElementById('bannieres'), {
  id: 'banniere-version', type: 'info', fermable: true, retour: document.getElementById('contenu'),
  texte: 'Une nouvelle version de KOTONOHA est prête. Elle s’appliquera à la prochaine ouverture, ou dès maintenant (la page se recharge ; vos données ne sont pas touchées).',
  actions: [{ libelle: 'Mettre à jour maintenant', run: appliquer }],
});

// un échec du hors-ligne ne doit jamais passer pour un échec de démarrage
demarrer().then(() => { activerHorsLigne({ proposerMiseAJour }).catch(() => {}); }, (e) => {
  const vue = document.getElementById('vue');
  vue.replaceChildren();
  const t = document.createElement('h1'); t.tabIndex = -1; t.textContent = 'KOTONOHA ne peut pas démarrer';
  const p = document.createElement('p'); p.textContent = `Le démarrage a échoué : ${e.message}. Rechargez la page ; vos données ne sont pas touchées.`;
  vue.append(t, p); vue.removeAttribute('aria-busy'); document.documentElement.dataset.pret = 'erreur'; t.focus();
});
