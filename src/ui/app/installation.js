// KOTONOHA 2 · « Installer l'application » (V1 index.html : installCard, beforeinstallprompt, consigne iOS). L'évènement est capté
// dès le chargement du module (importé par la coquille avant le démarrage) ; rien n'est installé sans un appui de l'apprenant.
import { h } from './dom.js';

let invite = null;
const ecouteurs = new Set();
const prevenir = () => { for (const f of ecouteurs) { try { f(); } catch { /* un écouteur fautif n'arrête pas les autres */ } } };
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; prevenir(); });
  window.addEventListener('appinstalled', () => { invite = null; prevenir(); });
}

/** Ouvert comme une application (écran d'accueil, bureau). */
export const estInstallee = () => (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
/** iPhone, iPad (y compris iPadOS qui se présente comme un Mac tactile). */
export const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** État de l'installation : `installee`, `possible` (invite du navigateur disponible), `ios` (consigne manuelle) ou `navigateur`. */
export const etatInstallation = () => (estInstallee() ? 'installee' : invite ? 'possible' : estIOS() ? 'ios' : 'navigateur');
/** Prévient quand l'état change ; rend la fonction de désabonnement. */
export const surInstallation = (f) => { ecouteurs.add(f); return () => ecouteurs.delete(f); };

/** Ouvre l'invite d'installation du navigateur. @returns {Promise<'accepted'|'dismissed'|null>} */
export async function installer() {
  const e = invite;
  if (!e) return null;
  invite = null;
  e.prompt();
  let choix = null;
  try { choix = (await e.userChoice)?.outcome ?? null; } catch { /* choix inconnu */ }
  prevenir();
  return choix;
}

/** Bouton « Installer l'application », présent seulement quand le navigateur propose l'installation. */
export function boutonInstallation(ctx, { classe = 'btn btn-secondaire', id = null } = {}) {
  const b = h('button', { type: 'button', class: classe, id, hidden: etatInstallation() !== 'possible' }, 'Installer l’application');
  b.addEventListener('click', async () => {
    const r = await installer();
    if (r === 'accepted') ctx.notifier('KOTONOHA est installé : il s’ouvre comme une application.', 'succes');
  });
  const maj = () => { b.hidden = etatInstallation() !== 'possible'; };
  return { element: b, fin: surInstallation(maj) };
}

/** Carte « Application » (Réglages) : installer, consigne iOS, ou ce que fait déjà le navigateur. Textes de la V1, adaptés. */
export function carteInstallation(ctx) {
  const corps = h('div', { id: 'reg-app-corps' });
  const bouton = boutonInstallation(ctx, { classe: 'btn btn-principal', id: 'reg-installer' });
  const dessiner = () => {
    const e = etatInstallation();
    corps.replaceChildren(
      e === 'installee' ? h('p', {}, 'KOTONOHA est ouvert comme une application. Les pages déjà ouvertes restent disponibles hors connexion.')
        : e === 'possible' ? h('p', {}, 'Ajoutez KOTONOHA à votre écran d’accueil ou à votre bureau : il s’ouvre comme une application et fonctionne hors connexion (la synchronisation reprend au retour du réseau).')
          : e === 'ios' ? h('p', { id: 'reg-app-ios' }, 'Sur iPhone ou iPad, dans Safari : touchez le bouton Partager, puis « Sur l’écran d’accueil ». KOTONOHA s’ouvrira comme une application et fonctionnera hors connexion.')
            : h('p', {}, 'Une fois une page chargée, KOTONOHA fonctionne aussi sans réseau. Selon votre navigateur, une icône « Installer » dans la barre d’adresse permet de l’ajouter comme une application.'),
      bouton.element);
  };
  dessiner();
  const fin = surInstallation(dessiner);
  return { element: h('section', { class: 'carte', 'aria-labelledby': 'reg-app' }, h('h2', { id: 'reg-app' }, 'Application'), corps), fin: () => { fin(); bouton.fin(); } };
}
