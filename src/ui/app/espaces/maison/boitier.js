// KOTONOHA 2 · le DVD en 3D (cinéma de la maison ; les livres, eux, se lisent dans livre.js). On le tourne à la souris, au doigt
// ou aux flèches ; on ouvre le boîtier ; on touche le disque : il tourne, et le lecteur lance la bande-annonce (YouTube, chargé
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

/** L'affiche : l'image en pixel art et, par-dessus, le texte d'une affiche (auteur, titre japonais vertical, titre, année). */
export function afficheEl(h, oeuvre, classe = 'b3-affiche') {
  const jaNu = (oeuvre.ja ?? '').replace(/{[^}]*}/g, '');
  return h('div', { class: classe }, pochetteEl(h, oeuvre.titre, oeuvre.type),
    oeuvre.auteur ? h('span', { class: 'aff-credit' }, oeuvre.auteur) : null,
    jaNu ? h('span', { class: 'aff-ja', lang: 'ja' }, jaNu) : null,
    h('span', { class: 'aff-bas' }, h('span', { class: 'aff-titre' }, oeuvre.titre), [oeuvre.genre, oeuvre.annee].some(Boolean) ? h('span', { class: 'aff-annee' }, [oeuvre.genre, oeuvre.annee].filter(Boolean).join(' · ')) : null));
}

/**
 * Ouvre la visionneuse par-dessus `hote` (la fenêtre du jeu). `oeuvre` : { titre, ja?, auteur?, annee?, genre?, type? }.
 * Rend une fonction qui la ferme.
 * @param {{ h: Function, jaFurigana: Function, hote: HTMLElement, oeuvre: any, reduit: () => boolean, dire: (t: string) => void, son?: (n: string) => void, retour?: HTMLElement|null }} o
 */
export function ouvrirBoitier({ h, jaFurigana, hote, oeuvre, reduit, dire, son, retour = null }) {
  const ba = BANDES_ANNONCES[oeuvre.titre];
  let rx = 8, ry = -28, ouvert = false, lance = false, glisse = null;
  const meta = [oeuvre.genre, oeuvre.auteur, oeuvre.annee].filter(Boolean).join(' · ');
  const titreJa = oeuvre.ja ? jaFurigana(oeuvre.ja, 'span', { class: 'b3-ja' }) : null;

  const objet = h('div', { class: 'b3-objet b3-dvd', tabindex: '0', role: 'img',
    'aria-label': `Le DVD « ${oeuvre.titre} », en 3D. Flèches : le tourner ; Entrée : ouvrir le boîtier.` });
  const majAngles = () => { objet.style.setProperty('--rx', `${rx}deg`); objet.style.setProperty('--ry', `${ry}deg`); };

  const recto = h('div', { class: 'b3-face b3-recto' }, afficheEl(h, oeuvre));
  const verso = h('div', { class: 'b3-face b3-verso' }, h('p', { class: 'b3-petit' }, 'Livret'),
    h('p', { class: 'b3-verso-titre' }, oeuvre.titre), meta ? h('p', { class: 'b3-petit' }, meta) : null);
  const porte = h('div', { class: 'b3-porte' }, recto, verso);
  const disque = h('button', { type: 'button', class: 'b3-disque', 'data-action': 'b3-disque', 'aria-label': `Lancer le disque « ${oeuvre.titre} »`, on: { click: () => lancer() } },
    h('span', { class: 'b3-disque-art' }, pochetteEl(h, oeuvre.titre, oeuvre.type, 'b3-toile b3-toile-disque')), h('span', { class: 'b3-disque-trou', 'aria-hidden': 'true' }));
  const interieur = h('div', { class: 'b3-face b3-interieur' }, h('span', { class: 'b3-plateau', 'aria-hidden': 'true' }), disque);
  const dos = h('div', { class: 'b3-face b3-dos' }, h('p', { class: 'b3-dos-titre' }, oeuvre.titre),
    h('p', { class: 'b3-dos-texte' }, ba?.resume ?? oeuvre.resume ?? oeuvre.pourquoi ?? ''), meta ? h('p', { class: 'b3-petit' }, meta) : null);
  const tranche = h('div', { class: 'b3-face b3-tranche' }, h('span', {}, oeuvre.titre));
  objet.append(dos, interieur, porte, tranche, h('div', { class: 'b3-face b3-cote' }), h('div', { class: 'b3-face b3-haut' }), h('div', { class: 'b3-face b3-bas' }));
  majAngles();

  const bOuvrir = h('button', { type: 'button', class: 'btn btn-principal', 'data-action': 'b3-ouvrir', on: { click: () => basculer() } }, 'Ouvrir le boîtier');
  const lecteur = h('section', { class: 'b3-lecteur', 'aria-label': 'Lecteur', hidden: true });
  const fermerBtn = h('button', { type: 'button', class: 'mai-fen-fermer', 'data-action': 'b3-fermer', 'aria-label': 'Fermer la vue en 3D', on: { click: () => fermer() } }, '×');
  const voile = h('div', { class: `b3-voile${reduit() ? ' b3-reduit' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': `DVD : ${oeuvre.titre}` },
    h('div', { class: 'b3-tete' }, h('h3', { class: 'b3-titre' }, oeuvre.titre, titreJa ? [' · ', titreJa] : null), fermerBtn),
    h('div', { class: 'b3-scene' }, objet),
    h('p', { class: 'b3-aide' }, 'Faites-le tourner du doigt ou aux flèches (le résumé est au dos), ouvrez le boîtier, puis touchez le disque.'),
    h('div', { class: 'b3-actions' }, bOuvrir),
    lecteur);

  function basculer() {
    ouvert = !ouvert; objet.classList.toggle('ouvert', ouvert);
    if (ouvert && Math.abs(ry) > 40) { ry = -12; rx = 6; majAngles(); }
    bOuvrir.textContent = ouvert ? 'Refermer le boîtier' : 'Ouvrir le boîtier';
    son?.('coulisse');
    dire(ouvert ? 'Le boîtier s’ouvre : le disque est là.' : 'Refermé.');
    if (ouvert) disque.focus();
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
