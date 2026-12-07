// KOTONOHA 2 · le DVD ou le livre en 3D (cinéma et bibliothèque de la maison). On le tourne à la souris, au doigt ou aux flèches ;
// on ouvre le boîtier (ou la couverture) ; on touche le disque : il tourne, et le lecteur lance la bande-annonce (YouTube, chargé
// seulement après ce geste) avec, toujours, un résumé et la page Wikipédia de l'œuvre. Rendu en CSS 3D (aucun style en ligne :
// les angles passent par des propriétés CSS posées avec le CSSOM). Mouvement réduit : pas d'animation, on bascule directement.
import { PL, PH, peindrePochette } from './pochettes.js';
import { BANDES_ANNONCES, adresseVideo, pageVideo } from './bandes-annonces.js';

const borne = (v, a, b) => Math.max(a, Math.min(b, v));

/** Une pochette en canvas (pixels nets). */
export function pochetteEl(h, titre, type = '', classe = 'b3-toile') {
  const c = h('canvas', { class: classe, width: PL, height: PH, 'aria-hidden': 'true' });
  const g = c.getContext('2d'); if (g) peindrePochette(g, titre, type, 1.3);
  return c;
}

/**
 * Ouvre la visionneuse par-dessus `hote` (la fenêtre du jeu). `oeuvre` : { titre, ja?, auteur?, annee?, genre?, type? } ;
 * `sorte` : 'dvd' | 'livre'. Rend une fonction qui la ferme.
 * @param {{ h: Function, jaFurigana: Function, hote: HTMLElement, oeuvre: any, sorte: 'dvd'|'livre', reduit: () => boolean, dire: (t: string) => void, son?: (n: string) => void, retour?: HTMLElement|null }} o
 */
export function ouvrirBoitier({ h, jaFurigana, hote, oeuvre, sorte, reduit, dire, son, retour = null }) {
  const dvd = sorte === 'dvd', ba = dvd ? BANDES_ANNONCES[oeuvre.titre] : null;
  let rx = 8, ry = -28, ouvert = false, lance = false, glisse = null;
  const meta = [oeuvre.genre, oeuvre.auteur, oeuvre.annee].filter(Boolean).join(' · ');
  const titreJa = oeuvre.ja ? jaFurigana(oeuvre.ja, 'span', { class: 'b3-ja' }) : null;

  const objet = h('div', { class: `b3-objet ${dvd ? 'b3-dvd' : 'b3-livre'}`, tabindex: '0', role: 'img',
    'aria-label': `${dvd ? 'Le DVD' : 'Le livre'} « ${oeuvre.titre} », en 3D. Flèches : le tourner ; Entrée : ${dvd ? 'ouvrir le boîtier' : 'ouvrir la couverture'}.` });
  const majAngles = () => { objet.style.setProperty('--rx', `${rx}deg`); objet.style.setProperty('--ry', `${ry}deg`); };

  const recto = h('div', { class: 'b3-face b3-recto' }, pochetteEl(h, oeuvre.titre, oeuvre.type),
    h('span', { class: 'b3-bandeau' }, h('span', { class: 'b3-bandeau-titre' }, oeuvre.titre), titreJa ? [' ', titreJa.cloneNode(true)] : null));
  const verso = h('div', { class: 'b3-face b3-verso' }, h('p', { class: 'b3-petit' }, dvd ? 'Livret' : 'Page de garde'),
    h('p', { class: 'b3-verso-titre' }, oeuvre.titre), meta ? h('p', { class: 'b3-petit' }, meta) : null,
    !dvd && oeuvre.resume ? h('p', { class: 'b3-petit' }, oeuvre.resume) : null);
  const porte = h('div', { class: 'b3-porte' }, recto, verso);
  const disque = dvd ? h('button', { type: 'button', class: 'b3-disque', 'data-action': 'b3-disque', 'aria-label': `Lancer le disque « ${oeuvre.titre} »`, on: { click: () => lancer() } },
    h('span', { class: 'b3-disque-art' }, pochetteEl(h, oeuvre.titre, oeuvre.type, 'b3-toile b3-toile-disque')), h('span', { class: 'b3-disque-trou', 'aria-hidden': 'true' })) : null;
  const interieur = h('div', { class: 'b3-face b3-interieur' }, dvd ? [h('span', { class: 'b3-plateau', 'aria-hidden': 'true' }), disque]
    : h('div', { class: 'b3-page' }, h('p', { class: 'b3-verso-titre' }, oeuvre.titre), titreJa ? titreJa.cloneNode(true) : null, meta ? h('p', { class: 'b3-petit' }, meta) : null));
  const dos = h('div', { class: 'b3-face b3-dos' }, h('p', { class: 'b3-dos-titre' }, oeuvre.titre),
    h('p', { class: 'b3-petit' }, ba?.resume ?? oeuvre.resume ?? oeuvre.pourquoi ?? ''), meta ? h('p', { class: 'b3-petit' }, meta) : null);
  const tranche = h('div', { class: 'b3-face b3-tranche' }, h('span', {}, oeuvre.titre));
  objet.append(dos, interieur, porte, tranche, h('div', { class: 'b3-face b3-cote' }), h('div', { class: 'b3-face b3-haut' }), h('div', { class: 'b3-face b3-bas' }));
  majAngles();

  const bOuvrir = h('button', { type: 'button', class: 'btn btn-principal', 'data-action': 'b3-ouvrir', on: { click: () => basculer() } }, dvd ? 'Ouvrir le boîtier' : 'Ouvrir la couverture');
  const lecteur = h('section', { class: 'b3-lecteur', 'aria-label': 'Lecteur', hidden: true });
  const fermerBtn = h('button', { type: 'button', class: 'mai-fen-fermer', 'data-action': 'b3-fermer', 'aria-label': 'Fermer la vue en 3D', on: { click: () => fermer() } }, '×');
  const voile = h('div', { class: `b3-voile${reduit() ? ' b3-reduit' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': `${dvd ? 'DVD' : 'Livre'} : ${oeuvre.titre}` },
    h('div', { class: 'b3-tete' }, h('h3', { class: 'b3-titre' }, oeuvre.titre, titreJa ? [' · ', titreJa] : null), fermerBtn),
    h('div', { class: 'b3-scene' }, objet),
    h('p', { class: 'b3-aide' }, dvd ? 'Faites-le tourner du doigt ou aux flèches, ouvrez le boîtier, puis touchez le disque.' : 'Faites-le tourner du doigt ou aux flèches, ouvrez la couverture.'),
    h('div', { class: 'b3-actions' }, bOuvrir),
    lecteur);

  function basculer() {
    ouvert = !ouvert; objet.classList.toggle('ouvert', ouvert);
    if (ouvert && Math.abs(ry) > 40) { ry = -12; rx = 6; majAngles(); }
    bOuvrir.textContent = ouvert ? (dvd ? 'Refermer le boîtier' : 'Refermer la couverture') : (dvd ? 'Ouvrir le boîtier' : 'Ouvrir la couverture');
    son?.(dvd ? 'coulisse' : 'page');
    dire(ouvert ? (dvd ? 'Le boîtier s’ouvre : le disque est là.' : 'La couverture s’ouvre.') : 'Refermé.');
    if (ouvert && dvd) disque.focus();
  }
  function lancer() {
    if (!ouvert || lance) return;
    lance = true; objet.classList.add('lance'); son?.('lanterne');
    dire('Le disque tourne…');
    setTimeout(montrerLecteur, reduit() ? 0 : 1400);
  }
  function montrerLecteur() {
    if (!voile.isConnected) return;
    const liens = h('p', { class: 'b3-liens' },
      ba ? h('a', { class: 'lnk', href: pageVideo(ba.yt), target: '_blank', rel: 'noopener noreferrer' }, 'Ouvrir la vidéo sur YouTube') : null,
      ba ? h('a', { class: 'lnk', href: ba.wiki, target: '_blank', rel: 'noopener noreferrer' }, 'Le résumé complet sur Wikipédia') : null);
    const enLigne = navigator.onLine !== false;
    lecteur.replaceChildren(
      ba && enLigne ? h('div', { class: 'b3-ecran' }, h('iframe', { src: adresseVideo(ba.yt), title: `Bande-annonce : ${oeuvre.titre}`, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin', loading: 'lazy' })) : null,
      ba ? h('p', { class: 'b3-petit' }, enLigne ? `Vidéo : ${ba.version}, publiée par ${ba.chaine} et servie par YouTube (chargée seulement maintenant, après votre geste).` : 'Hors connexion : la vidéo ne peut pas se charger. Voici le résumé.') : null,
      h('p', { class: 'b3-resume' }, h('strong', {}, 'Résumé : '), ba?.resume ?? oeuvre.pourquoi ?? ''),
      liens);
    lecteur.hidden = false;
    lecteur.querySelector('iframe, a')?.focus();
  }

  // tourner : glisser (souris, doigt) ou flèches
  objet.addEventListener('pointerdown', (e) => { if (e.target.closest('.b3-disque')) return; glisse = { x: e.clientX, y: e.clientY, rx, ry }; try { objet.setPointerCapture(e.pointerId); } catch { /* sans capture */ } objet.classList.add('glisse'); });
  objet.addEventListener('pointermove', (e) => { if (!glisse) return; ry = glisse.ry + (e.clientX - glisse.x) * 0.6; rx = borne(glisse.rx - (e.clientY - glisse.y) * 0.4, -50, 50); majAngles(); });
  const finGlisse = () => { glisse = null; objet.classList.remove('glisse'); };
  objet.addEventListener('pointerup', finGlisse); objet.addEventListener('pointercancel', finGlisse);
  objet.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [0, -15], ArrowRight: [0, 15], ArrowUp: [8, 0], ArrowDown: [-8, 0] }[e.key];
    if (d) { e.preventDefault(); rx = borne(rx + d[0], -50, 50); ry += d[1]; majAngles(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); basculer(); }
  });
  // Échap : la vue se ferme au tour suivant, pour que la fenêtre (qui reçoit aussi « cancel ») sache encore qu'elle était ouverte
  voile.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setTimeout(fermer, 0); } });

  function fermer() {
    if (!voile.isConnected) return;
    lecteur.replaceChildren(); voile.remove(); // l'iframe disparaît avec la vue : la vidéo s'arrête
    retour?.focus?.();
  }
  hote.append(voile);
  objet.focus();
  return fermer;
}
