// KOTONOHA 2.0 · point d'entrée de v2/index.html : démarre l'application réelle (aucun jeu de test).
// Compte : si un compte est actif sur cet appareil (session trouvée dans sa base), la coquille démarre avec le port Firestore du
// projet V2 (`kotonoha-v2-sync`) et la synchronisation tourne en arrière-plan ; sinon, « sur cet appareil uniquement », sans
// aucune requête réseau. Sauvegardes : chaîne locale (coquille), sauvegarde distante quotidienne (compte connecté), dossier local
// choisi (navigateurs qui le permettent).
import { demarrer } from './coquille.js';
import { activerHorsLigne } from '../../app/hors-ligne.js';
import { preparerCompte, serviceCompte, prendreRattachement } from '../../infra/compte.js';
import { rattacherTravailLocal } from '../../app/sync-rattachement.js';
import { planifierSauvegardeDistante } from '../../app/sauvegarde-distante.js';
import { ecrireDansDossier, dossierPossible } from '../../app/sauvegarde-dossier.js';
import { sauvegardeComplete } from './sauvegarde.js';
import { ankiDe } from './anki-etat.js';

// Une nouvelle version publiée n'est jamais appliquée d'office : l'apprenant choisit le moment (aucune activité interrompue).
const proposerMiseAJour = (appliquer) => window.KDS?.banniere(document.getElementById('bannieres'), {
  id: 'banniere-version', type: 'info', fermable: true, retour: document.getElementById('contenu'),
  texte: 'Une nouvelle version de KOTONOHA est prête. Elle s’appliquera à la prochaine ouverture, ou dès maintenant (la page se recharge ; vos données ne sont pas touchées).',
  actions: [{ libelle: 'Mettre à jour maintenant', run: appliquer }],
});
const signaler = (nom, detail) => window.dispatchEvent(new CustomEvent(nom, { detail }));

async function lancer() {
  let o = { account: null, remote: null };
  try { o = await preparerCompte(); } catch { /* service de comptes indisponible : sur cet appareil */ }
  const app = await demarrer(o.remote ? { remote: o.remote, account: o.account } : {});
  if (!app) return app; // contexte non sécurisé : la coquille l'a dit
  const { ctx, sync } = app;
  ctx.compte = serviceCompte();
  const visible = () => document.visibilityState === 'visible';

  if (o.remote) {
    // Rattachement demandé à la connexion : le travail fait sans compte est ajouté au compte (union vérifiée), une seule fois.
    if (prendreRattachement(o.account)) {
      rattacherTravailLocal({ journal: ctx.journal, now: ctx.maintenant }).then((r) => {
        ctx.rattachement = r;
        if (r.etat === 'fait') ctx.notifier(`Travail de cet appareil ajouté au compte : ${r.ajoutees} opérations${r.cartes ? `, ${r.cartes} cartes Anki` : ''}.`, 'succes');
        else if (r.etat === 'refuse') ctx.signaler(`Le travail fait sans compte n’a pas été ajouté : ${r.message}. Il reste intact sur cet appareil.`);
        signaler('kx:rattachement', r);
      }, (e) => ctx.signaler(`Le travail fait sans compte n’a pas été ajouté : ${e.message}. Il reste intact sur cet appareil.`));
    }
    // Arrière-plan : page masquée → tout ce qui attend part (sans regroupement) ; retour au premier plan et toutes les 5 minutes
    // tant que la page est visible → réception de ce que les autres appareils ont envoyé.
    document.addEventListener('visibilitychange', () => { if (visible()) ctx.cycle(); else sync.flush(); });
    setInterval(() => { if (visible() && navigator.onLine !== false) ctx.cycle(); }, 300_000);
    // Sauvegarde distante quotidienne (distincte de la synchronisation).
    ctx.sauvegardeDistante = { etat: 'en-attente' };
    ctx.planSauvegardeDistante = planifierSauvegardeDistante({ journal: ctx.journal, remote: o.remote, corpus: () => ankiDe(ctx).pourSauvegarde(), now: ctx.maintenant,
      rapport: (r) => { ctx.sauvegardeDistante = r; signaler('kx:sauvegarde-distante', r); } });
  }

  // Dossier de sauvegarde local choisi par l'apprenant (si le navigateur le permet et qu'un dossier a été choisi).
  if (dossierPossible()) {
    const dossier = (force = false) => ecrireDansDossier({ account: ctx.journal.account, construire: () => sauvegardeComplete(ctx), now: ctx.maintenant, force })
      .then((r) => { ctx.sauvegardeDossier = r; signaler('kx:sauvegarde-dossier', r); return r; });
    ctx.sauvegardeDossierMaintenant = () => dossier(true);
    setTimeout(() => { if (ctx.journal.ops.length) dossier(); }, 20_000);
    setInterval(() => { if (ctx.journal.ops.length) dossier(); }, 3600_000);
    document.addEventListener('visibilitychange', () => { if (!visible() && ctx.journal.ops.length) dossier(); });
  }
  return app;
}

// un échec du hors-ligne ne doit jamais passer pour un échec de démarrage
lancer().then(() => { activerHorsLigne({ proposerMiseAJour }).catch(() => {}); }, (e) => {
  const vue = document.getElementById('vue');
  vue.replaceChildren();
  const t = document.createElement('h1'); t.tabIndex = -1; t.textContent = 'KOTONOHA ne peut pas démarrer';
  const p = document.createElement('p'); p.textContent = `Le démarrage a échoué : ${e.message}. Rechargez la page ; vos données ne sont pas touchées.`;
  vue.append(t, p); vue.removeAttribute('aria-busy'); document.documentElement.dataset.pret = 'erreur'; t.focus();
});
