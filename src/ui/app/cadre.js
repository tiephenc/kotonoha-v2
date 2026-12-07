// KOTONOHA 2 · outils de l'en-tête repris de la V1 (app/shell.js setupHeader, index.html focBtnHtml / focPill) : bouton Focus avec
// le compte à rebours du bloc en cours, pastille flottante quand un Focus tourne hors de son écran, lanterne du thème.
// Le Focus n'est que lu (`kotonoha2.focus.v1`, écrit par src/ui/focus.js) ; le thème est une préférence du journal (`affichage.theme`).
// Bulle Focus : le bouton et la pastille ouvrent le minuteur dans une petite bulle, sans quitter la page. Le module du minuteur y est
// monté à l'ouverture et démonté à la fermeture (l'état enregistré est repris, le bloc continue) ; jamais deux minuteurs à la fois :
// sur l'écran Focus ou la pause, le bouton mène à l'écran, et la bulle se ferme si l'on y va.
import { h } from './dom.js';
import { svg } from './art/svg.js';
import { renard } from './art/renard.js';
import { CLE_STOCKAGE, monterFocus } from '../focus.js';
import { hashPour } from './routeur.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { THEME_DEFAUT, appliquerTheme } from './theme.js';
import { pastilleJeu } from './jeu.js';
import { focusAffiche, poseFocus, prochainTheme, libelleLanterne, NOM_THEME } from './cadre-logique.js';

const ICONE_FOCUS = '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>';
const ICONE_LANTERNE = '<path d="M12 2v2.5"/><path d="M8.5 4.5h7"/><path d="M7.2 7.5C7.2 6 9.3 4.5 12 4.5s4.8 1.5 4.8 3v8c0 1.5-2.1 3-4.8 3s-4.8-1.5-4.8-3z"/><path d="M7.4 10h9.2M7.4 13.5h9.2"/><path d="M8.5 18.5h7M12 18.5V21"/>';
const icone = (m) => svg(m, { viewBox: '0 0 24 24', classe: 'cadre-icone' });

const lireFocus = () => { try { return localStorage.getItem(CLE_STOCKAGE); } catch { return null; } };
const surFocus = (hash) => /^#\/(focus|pause)(\/|$)/.test(hash || '');

/** Installe les outils de l'en-tête. @returns {{maj: () => void}} */
export function installerCadre(ctx) {
  if (!document.querySelector('link[data-cadre]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./cadre.css', import.meta.url).href; l.dataset.cadre = '1';
    document.head.insertBefore(l, document.querySelector('link[data-visage]'));
  }
  const texte = h('span', { class: 'btn-focus-texte' }, 'Focus');
  // Nom accessible = texte visible + précision masquée (WCAG 2.5.3 : le nom commence par ce qui est affiché).
  const precision = h('span', { class: 'kds-masque' }, ' (minuteur de concentration)');
  const btnFocus = h('a', { href: '#/focus', id: 'btn-focus', class: 'btn-focus', 'aria-controls': 'focus-bulle', 'aria-expanded': 'false' }, icone(ICONE_FOCUS), texte, precision);
  const lanterne = h('button', { type: 'button', id: 'btn-lanterne', class: 'btn-lanterne' }, icone(ICONE_LANTERNE));
  const pastilleRenard = h('span', { class: 'focus-pastille-renard', 'aria-hidden': 'true' });
  const pastillePhase = h('small', { class: 'focus-pastille-phase', lang: 'ja', 'aria-hidden': 'true' });
  const pastilleTemps = h('b', { class: 'focus-pastille-temps' }), pastillePrecision = h('span', { class: 'kds-masque' });
  const pastille = h('a', { href: '#/focus', id: 'focus-pastille', class: 'focus-pastille', hidden: true }, pastilleRenard, h('span', {}, pastillePhase, pastilleTemps, pastillePrecision));
  const jeu = pastilleJeu(ctx);
  const zone = h('div', { class: 'cadre-outils' }, jeu.element, btnFocus, lanterne);
  const ancre = document.getElementById('btn-recherche') ?? document.querySelector('.sync-zone');
  if (ancre) ancre.before(zone); else document.querySelector('.entete-rangee')?.append(zone);

  // ——— Bulle Focus ———
  const zoneBulle = h('div', { class: 'focus-bulle-zone' });
  const fermer = h('button', { type: 'button', class: 'focus-bulle-fermer', 'aria-label': 'Fermer la bulle du minuteur' }, '×');
  const bulle = h('section', { id: 'focus-bulle', class: 'focus-bulle', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'bul-titre', hidden: true },
    fermer, zoneBulle,
    h('p', { class: 'focus-bulle-pied' }, h('a', { class: 'lnk', href: hashPour('focus') }, 'Durées, sons et musiques : écran Focus')));
  let instance = null, ouvreur = null;
  const bulleOuverte = () => !bulle.hidden;
  function ouvrirBulle(depuis) {
    if (bulleOuverte()) { bulle.querySelector('#bul-titre')?.focus(); return; }
    ouvreur = depuis ?? null;
    if (!bulle.isConnected) document.body.append(bulle);
    instance = monterFocus(zoneBulle, { prefixe: 'bul', baseSons: new URL('../../../sons/', import.meta.url).href, ouvrirPause: () => { location.hash = hashPour('pause'); } });
    const t = bulle.querySelector('#bul-titre'); if (t) t.tabIndex = -1;
    bulle.hidden = false;
    btnFocus.setAttribute('aria-expanded', 'true');
    dernier = ''; majFocus();
    t?.focus();
  }
  function fermerBulle({ rendreFocus = true } = {}) {
    if (!bulleOuverte()) return;
    instance?.detruire(); instance = null;
    bulle.hidden = true; bulle.remove();
    btnFocus.setAttribute('aria-expanded', 'false');
    dernier = ''; majFocus();
    if (rendreFocus) (ouvreur?.isConnected ? ouvreur : btnFocus).focus();
    ouvreur = null;
  }
  const basculer = (e, depuis) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // nouvel onglet, etc. : le lien fait son office
    if (surFocus(location.hash)) return; // déjà sur l'écran Focus : pas de second minuteur
    e.preventDefault();
    if (bulleOuverte() && depuis === btnFocus) fermerBulle(); else ouvrirBulle(depuis);
  };
  btnFocus.addEventListener('click', (e) => basculer(e, btnFocus));
  pastille.addEventListener('click', (e) => basculer(e, btnFocus));
  fermer.addEventListener('click', () => fermerBulle());
  bulle.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fermerBulle(); } });
  bulle.querySelector('.focus-bulle-pied a').addEventListener('click', () => fermerBulle({ rendreFocus: false }));
  window.addEventListener('hashchange', () => { if (surFocus(location.hash)) fermerBulle({ rendreFocus: false }); });

  // ——— Focus : bouton et pastille, recalculés chaque seconde sur l'heure de fin enregistrée ———
  let dernier = '', pose = '';
  function majFocus() {
    const a = focusAffiche(lireFocus(), Date.now());
    const cle = `${a.phase}|${a.suspendu}|${a.texte}|${location.hash}`;
    if (cle === dernier) return;
    dernier = cle;
    texte.textContent = a.texte;
    precision.textContent = a.actif ? ` (${a.libelle})` : ' (minuteur de concentration)';
    btnFocus.dataset.phase = a.phase;
    btnFocus.classList.toggle('en-cours', a.actif);
    btnFocus.classList.toggle('suspendu', a.suspendu);
    // La pastille n'est dans la page que lorsqu'elle se voit : pas de lien masqué en double de #btn-focus.
    const montrer = a.actif && !surFocus(location.hash) && bulle.hidden;
    pastille.hidden = !montrer;
    if (montrer && !pastille.isConnected) document.body.append(pastille);
    else if (!montrer && pastille.isConnected) pastille.remove();
    pastille.dataset.phase = a.phase;
    pastillePrecision.textContent = ` (${a.libelle}. Ouvrir le minuteur)`;
    pastillePhase.textContent = a.court;
    pastilleTemps.textContent = a.phase === 'wdone' || a.phase === 'bdone' ? '→' : a.texte;
    const p = poseFocus(a.phase);
    if (p !== pose) { pose = p; pastilleRenard.replaceChildren(renard(p)); }
    document.documentElement.dataset.focusPhase = a.phase;
  }
  majFocus();
  setInterval(majFocus, 1000);
  window.addEventListener('hashchange', majFocus);
  window.addEventListener('storage', (e) => { if (e.key === CLE_STOCKAGE) majFocus(); });

  // ——— Lanterne : jour → nuit → selon l'heure (V1), préférence du journal ———
  const pref = () => lirePref(ctx.journal, 'affichage.theme', THEME_DEFAUT);
  const majLanterne = () => { const l = libelleLanterne(pref()); lanterne.setAttribute('aria-label', l); lanterne.title = l; lanterne.dataset.theme = pref(); };
  majLanterne();
  lanterne.addEventListener('click', async () => {
    const suivant = prochainTheme(pref());
    appliquerTheme(suivant);
    try { ctx.confirmer(await reglerPref(ctx.journal, 'affichage.theme', suivant), `Ambiance ${NOM_THEME[suivant]}.`); } catch (e) { ctx.echec(e); appliquerTheme(pref()); }
    majLanterne();
  });
  ctx.journal.on?.(() => { majLanterne(); jeu.maj(); });
  return { maj: () => { majFocus(); majLanterne(); } };
}
