// KOTONOHA 2.0 · écran Compte (PX-05, 04 §15.4 ; ET-20 à ET-27). Compte KOTONOHA 2 (projet dédié, distinct de la V1, Q-36) :
// connexion, création, mot de passe oublié, reconnexion après expiration, déconnexion, état de la synchronisation.
// Aucun champ de mot de passe n'est affiché tant que l'apprenant ne l'a pas demandé ; rien n'est envoyé avant sa validation.
// Sans service de comptes (configuration absente) : l'écran le dit. Avec un port distant fourni par un test : état du module.
import { h, fr } from './dom.js';
import { bouton, note, lien } from './composants-app.js';
import { hashPour } from './routeur.js';
import { serviceCompte, MIN_PASSWORD, checkPassword } from '../../infra/compte.js';

const NB = ' ';
const ADRESSE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
let n = 0;
const champ = (type, libelle, auto, aide = '') => {
  const id = `compte-${type}-${++n}`;
  const input = h('input', { type, id, name: auto, autocomplete: auto, class: 'champ-select', required: true, ...(type === 'email' ? { inputmode: 'email', spellcheck: 'false', autocapitalize: 'none' } : {}), ...(aide ? { 'aria-describedby': `${id}-aide` } : {}) });
  input.style.setProperty('width', '100%'); input.style.setProperty('max-width', '28rem'); input.style.setProperty('box-sizing', 'border-box');
  const bloc = h('p', {}, h('label', { for: id }, libelle), h('br'), input, aide ? h('span', { class: 'aide-courte', id: `${id}-aide` }, h('br'), fr(aide)) : '');
  return { input, bloc };
};

export function vueCompte(ctx) {
  const racine = h('div', { class: 'vue vue-compte' });
  const etat = h('p', { class: 'etat-compte', id: 'compte-etat', role: 'status' });
  const zone = h('div', {});
  const message = h('p', { id: 'compte-message', class: 'aide-courte', role: 'status' });
  racine.append(h('h1', { tabindex: '-1' }, 'Compte et second appareil'),
    h('p', {}, 'Votre compte de la version précédente n’est pas utilisé ici ; vos données sont reprises par la migration.'),
    h('p', {}, 'Aucune donnée locale n’est effacée à la connexion.'), etat, zone, message);
  const svc = serviceCompte();
  const dire = (t) => { message.textContent = fr(t); };
  const recharger = () => { location.hash = hashPour('compte'); location.reload(); };

  /** Formulaire de connexion ou de création, ouvert à la demande. */
  function formulaire(mode) {
    dire('');
    const creer = mode === 'creer';
    const email = champ('email', 'Adresse électronique', 'email');
    const mdp = champ('password', 'Mot de passe', creer ? 'new-password' : 'current-password', creer ? `Au moins ${MIN_PASSWORD} caractères. Une phrase de plusieurs mots est plus simple à retenir.` : '');
    const mdp2 = creer ? champ('password', 'Confirmer le mot de passe', 'new-password') : null;
    const nLocal = ctx.journal?.account ? 0 : ctx.journal?.ops?.length || 0;
    const rattacher = h('input', { type: 'checkbox', id: 'compte-rattacher', class: 'chk-input' });
    rattacher.checked = nLocal > 0;
    const zoneRatt = nLocal ? h('p', {}, h('label', { class: 'chk chk-case', for: 'compte-rattacher' }, rattacher, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }),
      h('span', {}, fr(`Ajouter au compte le travail fait sur cet appareil (${nLocal} actions). Il reste aussi sur cet appareil.`)))) : '';
    const erreur = h('p', { id: 'compte-erreur', class: 'aide-courte', role: 'alert' });
    const titre = h('h2', { id: 'compte-form-titre', tabindex: '-1' }, creer ? 'Créer un compte' : 'Se connecter');
    const envoyer = h('button', { type: 'submit', class: 'btn btn-principal' }, creer ? 'Créer le compte' : 'Valider la connexion');
    const form = h('form', { 'aria-labelledby': 'compte-form-titre', novalidate: true }, titre, email.bloc, mdp.bloc, mdp2?.bloc ?? '', zoneRatt, erreur,
      h('div', { class: 'barre-actions' }, envoyer, bouton('Annuler', 'btn-secondaire', () => { maj(); })),
      creer ? '' : h('p', {}, bouton('Mot de passe oublié ?', 'btn-secondaire', () => oublie(email.input.value))));
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); erreur.textContent = '';
      const adr = email.input.value.trim(), p = mdp.input.value;
      if (!ADRESSE.test(adr)) { erreur.textContent = 'Indiquez une adresse électronique valide.'; email.input.focus(); return; }
      if (creer) {
        const pb = checkPassword(p); if (pb) { erreur.textContent = pb; mdp.input.focus(); return; }
        if (p !== mdp2.input.value) { erreur.textContent = 'Les deux mots de passe diffèrent.'; mdp2.input.focus(); return; }
      } else if (!p) { erreur.textContent = fr('Indiquez votre mot de passe.'); mdp.input.focus(); return; }
      envoyer.disabled = true; envoyer.setAttribute('aria-busy', 'true');
      try {
        await svc[creer ? 'creer' : 'connecter'](adr, p, { rattacher: nLocal > 0 && rattacher.checked });
        dire('Connexion réussie. La page se recharge sur votre compte…');
        recharger();
      } catch (x) {
        erreur.textContent = fr(x.code === 'offline' ? 'Le service de comptes est injoignable. Vérifiez votre connexion puis réessayez.' : x.message || 'Opération refusée.');
        envoyer.disabled = false; envoyer.removeAttribute('aria-busy');
      } finally { mdp.input.value = ''; if (mdp2) mdp2.input.value = ''; }
    });
    zone.replaceChildren(form); titre.focus();
  }

  function oublie(adresse) {
    const email = champ('email', 'Adresse du compte', 'email');
    email.input.value = adresse || '';
    const titre = h('h2', { id: 'compte-oubli-titre', tabindex: '-1' }, 'Mot de passe oublié');
    const form = h('form', { 'aria-labelledby': 'compte-oubli-titre', novalidate: true }, titre,
      h('p', {}, 'Un courriel de réinitialisation vous est envoyé par le service de comptes (Firebase). Son lien ouvre une page où choisir un nouveau mot de passe ; reconnectez-vous ensuite ici.'),
      email.bloc, h('div', { class: 'barre-actions' }, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Envoyer le courriel'), bouton('Annuler', 'btn-secondaire', () => { maj(); })));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const adr = email.input.value.trim();
      if (!ADRESSE.test(adr)) { dire('Indiquez une adresse électronique valide.'); return; }
      try { await svc.oublie(adr); await maj(false); dire('Si un compte existe pour cette adresse, un courriel de réinitialisation vient d’être envoyé. Pensez à regarder dans les indésirables.'); } catch (x) { dire(x.code === 'offline' ? 'Le service de comptes est injoignable. Réessayez plus tard.' : x.message); }
    });
    zone.replaceChildren(form); titre.focus();
  }

  function reconnexion(adresse) {
    const mdp = champ('password', 'Mot de passe', 'current-password');
    const erreur = h('p', { class: 'aide-courte', role: 'alert' });
    const form = h('form', { 'aria-label': 'Se reconnecter', novalidate: true, id: 'compte-reconnexion' },
      note({ type: 'avertissement', texte: `La session a expiré. Vos actions restent enregistrées sur cet appareil ; reconnectez-vous (${adresse}) pour les envoyer.` }),
      mdp.bloc, erreur, h('div', { class: 'barre-actions' }, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Se reconnecter')));
    form.addEventListener('submit', async (e) => {
      e.preventDefault(); erreur.textContent = '';
      try { await svc.reconnecter(mdp.input.value); mdp.input.value = ''; await ctx.sync?.cycle({ force: true }); await ctx.cycle?.(); await maj(false); dire('Reconnecté. Vos actions sont envoyées.'); } catch (x) { mdp.input.value = ''; erreur.textContent = fr(x.code === 'offline' ? 'Le service de comptes est injoignable.' : x.message); }
    });
    return form;
  }

  const maj = async (effacer = true) => {
    if (effacer) dire('');
    const s = ctx.sync, e = svc?.etat;
    if (!ctx.remote || !s) {
      etat.replaceChildren(h('strong', {}, 'Sur cet appareil uniquement'));
      if (!svc?.configure) {
        zone.replaceChildren(note({ type: 'info', texte: 'La connexion à un compte n’est pas disponible : le service de comptes n’est pas configuré. Aucun mot de passe n’est demandé ni envoyé. Votre travail est enregistré sur cet appareil ; créez une sauvegarde dans les réglages pour ne pas dépendre d’un seul appareil.' }),
          h('p', {}, lien(hashPour('reglages'), 'Aller aux réglages', 'btn btn-secondaire')));
        return;
      }
      zone.replaceChildren(h('p', {}, 'Un compte KOTONOHA 2 garde votre travail sur plusieurs appareils (ordinateur, téléphone) : réponses, révisions, réglages, notes et textes. Il est distinct du compte de la version précédente.'),
        h('div', { class: 'barre-actions' }, bouton('Se connecter', 'btn-principal', () => formulaire('connecter')), bouton('Créer un compte', 'btn-secondaire', () => formulaire('creer'))),
        h('p', { class: 'aide-courte' }, 'Rien n’est envoyé tant que vous n’avez pas validé le formulaire.'));
      return;
    }
    etat.replaceChildren(h('strong', {}, await s.label()));
    const lignes = [];
    if (e?.email) lignes.push(h('p', { id: 'compte-adresse' }, `Compte${NB}: ${e.email}`));
    if (s.state === 'session-expiree' && svc?.etat?.connecte) lignes.push(reconnexion(e.email));
    lignes.push(h('p', {}, 'Votre travail sur cet appareil est envoyé au compte en arrière-plan : regroupé (deux minutes au plus) pendant l’étude, tout de suite quand vous quittez ou masquez la page, au retour en ligne, ou avec « Synchroniser maintenant » ; sur un second appareil connecté au même compte, il apparaît après la réception. Un conflit de texte est toujours présenté côte à côte, jamais résolu en silence.'),
      h('div', { class: 'barre-actions' }, bouton('Synchroniser maintenant', 'btn-principal', async () => { await s.cycle({ force: true, flush: true }); await ctx.cycle(); await maj(); }),
        svc?.etat?.connecte ? bouton('Se déconnecter de cet appareil', 'btn-secondaire', async () => {
          if ((await ctx.journal.store.pendingIds()).length && !window.confirm('Des actions ne sont pas encore envoyées. Elles restent sur cet appareil et partiront à la prochaine connexion. Se déconnecter quand même ?')) return;
          await svc.deconnecter(); dire('Déconnecté. La page se recharge…'); recharger();
        }) : ''),
      svc?.etat?.connecte ? h('p', { class: 'aide-courte' }, 'Se déconnecter oublie la session sur cet appareil ; les données du compte y restent et réapparaissent à la reconnexion.') : '',
      h('p', {}, lien(hashPour('reglages'), 'Sauvegardes du compte (réglages)')),
      h('p', {}, lien(hashPour('effacement'), 'Effacement définitif des textes')));
    zone.replaceChildren(...lignes);
  };
  maj();
  const off = ctx.sync?.on(() => { if (!zone.querySelector('form')) maj(false); });
  return { titre: 'Compte', element: racine, maj: () => { if (!zone.querySelector('form')) maj(false); }, fin: () => off?.() };
}
