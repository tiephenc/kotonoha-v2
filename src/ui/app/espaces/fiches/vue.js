// KOTONOHA 2 · espace Fiches (#/fiches…), rubrique de l'onglet Pratiquer : la révision « au niveau d'Anki » de TOUTES les fiches,
// celles de KOTONOHA (tirées du corpus des leçons) et les paquets Anki importés. Une seule entrée pour l'apprenant ; l'import Anki,
// les imports et leur journal restent dans « Paquets Anki » (#/anki), accessible d'ici.
// Adresses : #/fiches (tableau du jour) · /personnalisee · /difficiles · /parcourir · /statistiques · /options
// Tout l'état (file, échéances, statistiques) est DÉRIVÉ du journal par le domaine (core/fiches, core/planif) ; cette vue ne fait
// qu'afficher et écrire des opérations (`answer`, `card.*`, `fiches.opt`).
import { h, brut, NB, ajouter } from '../../dom.js';
const remplacer = (el, ...enfants) => { el.replaceChildren(); ajouter(el, enfants); };
import { note } from '../../composants-app.js';
import { enteteVue } from '../../art/ornements.js';
import { bandeauJeu } from '../../jeu.js';
import { MURE_JOURS } from '../../../../core/fiches/index.js';
import { hashPour, etiquetteLecon } from '../../routeur.js';
import {
  fileDuJour, seancePersonnalisee, chercher, statistiquesFiches, reglagesEffectifs, REGLAGES_DEFAUT, FAMILLES, fuseauLocal, cartesAnki,
} from '../../../../core/fiches/index.js';
import { optionsPourCarteAnki } from '../../../../core/planif/index.js';
import { OPTIONS_FICHES } from '../../../../core/ops.js';
import { charger, paquets, jourActuel, FACETTES, TYPES_NATIFS, DRAPEAUX } from './donnees.js';
import { seance, heure, LIBELLES_NOTES } from './seance.js';
import { faces, apercu, nature } from './rendu.js';
import { barres, frise } from './graphiques.js';
import { fichesDifficiles, REQUETE_DIFFICILES } from './difficiles.js';
import { arbrePaquets, emblemeDe, etapeSuivante, ancetres } from './arbre.js';
import { carteCorpus, carteEtape, entetePaquet, resumePaquet } from '../../paquets.js';

const fmt = (n) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(n);
const pl = (n, s, p = `${s}s`) => `${fmt(n)}${NB}${n > 1 ? p : s}`;
const pct = (x) => (x === null || x === undefined ? '—' : `${fmt(Math.round(x * 1000) / 10)}${NB}%`);
const dateCourte = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const dateJour = (jour, D) => { const t = (jour * 86400 + D.generaux.jour.heureDebut * 3600 + 12 * 3600) * 1000; return new Date(t - fuseauLocal(t) * 60000).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); };
const bouton = (texte, classe, run, extra = {}) => h('button', { type: 'button', class: `btn ${classe}`, on: { click: run }, ...extra }, texte);
const sr = (t) => h('span', { class: 'fi-sr' }, t);
const SOUS_VUES = [['', 'Mes paquets'], ['jour', 'File du jour'], ['personnalisee', 'Séance personnalisée'], ['difficiles', 'Fiches difficiles'], ['parcourir', 'Parcourir'], ['statistiques', 'Statistiques'], ['options', 'Options']];
const ETAT_TYPE = { nouvelle: 'Nouvelle', apprentissage: 'En apprentissage', revision: 'En révision', reapprentissage: 'En réapprentissage' };
const TYPE_REVLOG = { 0: 'Apprentissage', 1: 'Révision', 2: 'Réapprentissage', 3: 'Anticipée' };
const PAGE = 50;
let idUnique = 0;

/** Champ de formulaire étiqueté. */
function champ(label, controle, aide = null) {
  const id = controle.id || `fi-ch-${++idUnique}`; controle.id = id;
  if (aide) controle.setAttribute('aria-describedby', `${id}-aide`);
  return h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: id }, label), controle, aide ? h('p', { class: 'fld-aide', id: `${id}-aide` }, aide) : null);
}
const choix = (id, options, valeur = '') => { const s = h('select', { id, class: 'fld-input' }, ...options.map(([v, t]) => { const o = h('option', { value: v }, t); if (String(v) === String(valeur)) o.selected = true; return o; })); return s; };
const nombre = (id, { min, max, valeur = '', pas = 1 } = {}) => h('input', { id, type: 'number', class: 'fld-input fi-nombre', inputmode: 'numeric', min, max, step: pas, value: valeur });

export function vue(ctx, r) {
  const sousVue = r?.args?.[0] ?? '';
  const racine = h('div', { class: 'vue vue-fiches' });
  const corps = h('div', { class: 'fi-corps' });
  let vivant = true, enSeance = null, rafraichir = null;
  const titre = h('h1', { tabindex: '-1' }, 'Fiches');
  const nav = h('nav', { class: 'fi-nav', 'aria-label': 'Fiches' }, h('ul', {}, ...SOUS_VUES.map(([seg, t]) => h('li', {}, h('a', { href: seg ? `#/fiches/${seg}` : '#/fiches', ...(seg === (sousVue === 'paquet' ? '' : sousVue) ? { 'aria-current': 'page' } : {}) }, t)))));
  racine.append(enteteVue('札', titre, h('p', { class: 'chapeau' }, 'Révisez comme dans Anki : vos fiches KOTONOHA, tirées du corpus des leçons, et vos paquets Anki importés, avec leurs échéances.')), nav, corps);
  const attente = (texte = 'Préparation des fiches…') => corps.replaceChildren(h('p', { role: 'status', class: 'chargement' }, h('span', { class: 'chargement-trait', 'aria-hidden': 'true' }), texte));

  const ecrire = async (type, sujet, payload) => { const res = await ctx.journal.record(type, sujet, payload); if (!res.saved) ctx.signaler?.('Votre action n’a pas pu être enregistrée sur cet appareil ; elle est gardée en attente (voir le bandeau).'); return res; };
  const dansPaquet = (c, p) => !p || c.paquet === p || c.paquets.includes(p) || c.paquet.startsWith(`${p}.`);

  // ——— Séance (tableau et séances personnalisées) ———
  function lancer({ titre: t, paquet = null, perso = null, retour }) {
    nav.hidden = true; racine.classList.add('fi-en-seance');
    enSeance = seance(ctx, { titre: t, paquet, perso, surQuitter: () => { enSeance = null; nav.hidden = false; racine.classList.remove('fi-en-seance'); retour(); } });
    corps.replaceChildren(enSeance.element);
    enSeance.focus();
  }

  // ——— 1. File du jour (présentation d'Anki : nouvelles, apprentissage, à revoir par paquet) ———
  async function fileJour(focusSur = null) {
    attente();
    const D = await charger(ctx); if (!vivant) return;
    const maintenant = ctx.maintenant(), liste = paquets(D);
    const ligne = (p, nom, classe = '', nomComplet = nom) => {
      const f = fileDuJour(D.cartes, { maintenant, ...D.generaux, paquet: p });
      const c = f.compteurs, vide = !c.nouvelles && !c.apprentissage && !c.aRevoir;
      const btn = bouton(['Étudier', sr(` : ${nomComplet}`)], vide ? 'btn-secondaire' : 'btn-principal', () => lancer({ titre: `Étude${NB}: ${nomComplet}`, paquet: p, retour: () => fileJour(p ?? '*') }), { 'data-paquet': p ?? '*' });
      return h('li', { class: `fi-paquet ${classe}`, 'data-paquet': p ?? '*' },
        h('span', { class: 'fi-paquet-nom' }, brut(nom)),
        h('span', { class: 'fi-paquet-compteurs' },
          h('span', { class: 'fi-compteur', 'data-genre': 'nouvelle' }, h('span', { class: 'fi-compteur-nom' }, 'Nouvelles'), h('strong', {}, fmt(c.nouvelles))),
          h('span', { class: 'fi-compteur', 'data-genre': 'apprentissage' }, h('span', { class: 'fi-compteur-nom' }, 'Apprentissage'), h('strong', {}, fmt(c.apprentissage))),
          h('span', { class: 'fi-compteur', 'data-genre': 'revision' }, h('span', { class: 'fi-compteur-nom' }, 'À revoir'), h('strong', {}, fmt(c.aRevoir)))),
        f.prochainApprentissage !== null && !c.apprentissage ? h('span', { class: 'fi-paquet-suite' }, `Apprentissage à ${heure(f.prochainApprentissage)} (dans ${pl(Math.max(1, Math.ceil((f.prochainApprentissage - maintenant) / 60000)), 'minute')})`) : vide ? h('span', { class: 'fi-paquet-suite' }, 'Terminé pour aujourd’hui') : null,
        btn);
    };
    const blocs = [];
    if (D.erreurAnki) blocs.push(note({ type: 'erreur', texte: `Vos paquets Anki n’ont pas pu être lus sur cet appareil${NB}: ${D.erreurAnki.message}.` }));
    if (!ctx.journal.canStartActivity()) blocs.push(note({ type: 'avertissement', texte: 'Des actions précédentes ne sont pas encore enregistrées. Exportez-les ou réessayez depuis le bandeau avant d’étudier.' }));
    const anki = liste.filter((p) => p.source === 'anki'), natifs = liste.filter((p) => p.source === 'natif');
    const tete = h('div', { class: 'fi-paquets-tete', 'aria-hidden': 'true' }, h('span', {}, 'Paquet'), h('span', {}, 'Nouvelles'), h('span', {}, 'Apprentissage'), h('span', {}, 'À revoir'), h('span', {}));
    if (anki.length && natifs.length) blocs.push(h('ul', { class: 'fi-paquets fi-paquets-tout', 'aria-label': 'Toutes les fiches' }, ligne(null, 'Toutes les fiches', 'fi-paquet-tout')));
    blocs.push(h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-natifs-titre' }, h('h2', { id: 'fi-natifs-titre' }, 'Fiches KOTONOHA'),
      natifs.length ? [tete.cloneNode(true), h('ul', { class: 'fi-paquets' }, ...natifs.map((p) => ligne(p.id, p.parent ? 'Toutes les fiches KOTONOHA' : p.nom, p.parent ? 'fi-paquet-parent' : 'fi-paquet-enfant')))] : h('p', {}, 'Les fiches KOTONOHA n’ont pas pu être préparées : le contenu des leçons n’est pas chargé.'),
      h('p', { class: 'aide-courte' }, 'Les fiches « en contexte » (une phrase réelle du corpus) exercent le sens d’un mot ou la compréhension d’une construction : elles sont présentées dans Vocabulaire et Grammaire, avec la même échéance que la fiche du mot ou de la construction. Une réponse ici compte aussi dans les espaces Vocabulaire et Kanji, et inversement.')));
    blocs.push(h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-anki-titre' }, h('h2', { id: 'fi-anki-titre' }, 'Paquets Anki'),
      anki.length ? [tete.cloneNode(true), h('ul', { class: 'fi-paquets' }, ...anki.map((p) => (p.tranche ? ligne(p.id, p.nom, 'fi-paquet-enfant fi-paquet-tranche', `${p.parentNom} · ${p.nom}`) : ligne(p.id, p.nom))))] : h('p', {}, 'Aucun paquet Anki importé sur cet appareil.'),
      h('p', {}, h('a', { class: 'lnk', href: hashPour('anki') }, anki.length ? 'Importer ou gérer vos paquets Anki' : 'Importer vos fiches Anki'))));
    blocs.push(h('p', { class: 'aide-courte' }, 'Nouvelles, apprentissage, à revoir : comme dans Anki, dans les limites du jour de chaque paquet (Options). Une fiche notée « À revoir » revient quelques minutes plus tard dans la même journée.'));
    corps.replaceChildren(...blocs);
    if (focusSur) corps.querySelector(`button[data-paquet="${CSS.escape(focusSur)}"]`)?.focus();
  }

  // ——— 0. Mes paquets (présentation de la V1) : corpus en grandes cartes, puis la page d'un paquet et ses étapes ———
  const preparer = async () => {
    const D = await charger(ctx), F = fileDuJour(D.cartes, { maintenant: ctx.maintenant(), ...D.generaux });
    return { D, F, A: arbrePaquets(D, F, FAMILLES) };
  };
  const notesEtat = (D) => [
    D.erreurAnki ? note({ type: 'erreur', texte: `Vos paquets Anki n’ont pas pu être lus sur cet appareil${NB}: ${D.erreurAnki.message}.` }) : null,
    ctx.journal.canStartActivity() ? null : note({ type: 'avertissement', texte: 'Des actions précédentes ne sont pas encore enregistrées. Exportez-les ou réessayez depuis le bandeau avant d’étudier.' }),
  ];
  /** Bouton qui lance une séance sur une liste fixe de fiches (dans l'ordre de la file du jour). */
  const boutonListe = (texte, vide, classe, titreSeance, sujets, retour, statut) => bouton(sujets.length ? texte : vide, classe, () => {
    if (!ctx.journal.canStartActivity()) { statut.textContent = 'Des actions précédentes ne sont pas encore enregistrées : exportez-les ou réessayez depuis le bandeau.'; return; }
    lancer({ titre: `${titreSeance}${NB}: ${pl(sujets.length, 'fiche')}`, perso: { sujets }, retour });
  }, sujets.length ? {} : { disabled: true });
  const lienBtn = (href, texte, classe = 'btn-secondaire') => h('a', { class: `btn ${classe}`, href }, texte);
  const adressePaquet = (x) => `#/fiches/paquet/${x.cle}`;
  const descDe = (x) => (x.source === 'natif' ? 'Tirées des leçons : vocabulaire, kanji et grammaire, avec leurs échéances.'
    : x.enfants.length ? `Paquet Anki importé, en ${pl(x.enfants.length, 'sous-paquet')}.` : 'Paquet Anki importé.');
  const embl = (x) => (x.source === 'natif' ? '言葉' : emblemeDe(x.nom));

  async function tableau() {
    attente();
    const { D, F, A } = await preparer(); if (!vivant) return;
    const statut = h('p', { role: 'status', class: 'fi-statut', id: 'fi-statut' });
    const revs = F.file.filter((e) => e.genre !== 'nouvelle').map((e) => e.sujet), neuves = F.file.filter((e) => e.genre === 'nouvelle').map((e) => e.sujet);
    const ankiPresent = A.racines.some((x) => x.source === 'anki');
    // Bandeau de jeu : fiches mûres (intervalle de 21 jours ou plus), comme le trophée des fiches.
    const actives = D.cartes.filter((c) => !c.suspendue), mures = actives.filter((c) => c.etat?.type === 'revision' && (c.etat.intervalle ?? 0) >= MURE_JOURS).length;
    const jeu = bandeauJeu(ctx, () => ({ titre: 'Fiches mûres', valeur: `${mures.toLocaleString('fr-FR')} / ${actives.length.toLocaleString('fr-FR')}`, detail: `intervalle de ${MURE_JOURS}${NB}jours ou plus`, part: actives.length ? mures / actives.length : 0 }));
    corps.replaceChildren(...[
      jeu.element,
      ...notesEtat(D),
      h('div', { class: 'pq-actions-tete' },
        boutonListe(`Réviser ${pl(revs.length, 'carte')}`, 'Aucune carte à réviser', 'btn-principal', 'Révision', revs, () => tableau(), statut),
        boutonListe(`Apprendre ${pl(neuves.length, 'nouvelle carte', 'nouvelles cartes')}`, 'Nouvelles cartes du jour : fait', 'btn-secondaire', 'Nouvelles cartes', neuves, () => tableau(), statut),
        lienBtn('#/fiches/statistiques', 'Tableau de bord'), lienBtn('#/fiches/parcourir', 'Toutes les cartes')),
      statut,
      A.racines.length ? h('div', { class: 'pq-corpus-grille' }, ...A.racines.map((x) => carteCorpus({ k: embl(x), titre: x.nom, desc: descDe(x), href: adressePaquet(x), bilan: x.bilan, unite: 'carte' })))
        : h('p', {}, 'Aucune fiche à présenter pour l’instant.'),
      h('p', {}, h('a', { class: 'lnk', href: hashPour('anki') }, ankiPresent ? 'Importer ou gérer vos paquets Anki' : 'Importer vos paquets Anki')),
      h('p', { class: 'aide-courte' }, 'Une carte est « maîtrisée » quand son intervalle atteint 21 jours, « en cours » avant. « À réviser » suit la file du jour et ses limites (Options). Détail par paquet, comme dans Anki : ', h('a', { class: 'lnk', href: '#/fiches/jour' }, 'la file du jour'), '.'),
    ].filter(Boolean));
  }

  async function pagePaquet() {
    attente();
    const { D, F, A } = await preparer(); if (!vivant) return;
    const x = A.parCle.get(r?.args?.[1] ?? '');
    if (!x) { corps.replaceChildren(note({ type: 'avertissement', texte: 'Ce paquet n’existe pas, ou plus, sur cet appareil.' }), h('p', {}, h('a', { class: 'lnk', href: '#/fiches' }, 'Revenir à mes paquets'))); return; }
    const maintenant = ctx.maintenant(), o = { maintenant, jour: D.generaux.jour };
    const cartes = chercher(D.cartes, x.requete, o);
    const st = statistiquesFiches(cartes, { ...o, periode: 365, prevision: 1 });
    const bilan = { ...x.bilan, reussite: st.vraieRetention.total.taux };
    const dif = fichesDifficiles(cartes, o).slice(0, PAGE).map((c) => c.sujet);
    const suite = etapeSuivante(x), statut = h('p', { role: 'status', class: 'fi-statut', id: 'fi-statut' });
    const retour = () => pagePaquet();
    const fil = [['Mes paquets', '#/fiches'], ...ancetres(x, A.parCle).map((y) => [y.nom, y === x ? null : adressePaquet(y)])];
    const actions = [
      boutonListe(`Réviser ${fmt(x.bilan.revisionsJour.length)}`, 'Rien à réviser', 'btn-principal', `Révision · ${x.nom}`, x.bilan.revisionsJour, retour, statut),
      suite ? boutonListe(suite === x ? `Apprendre ${pl(suite.bilan.nouvellesJour.length, 'nouvelle carte', 'nouvelles cartes')}` : `Apprendre la suite · ${suite.nom}`, '', 'btn-secondaire', `Nouvelles cartes · ${suite.nom}`, suite.bilan.nouvellesJour, retour, statut)
        : x.bilan.nouveaux ? bouton('Nouvelles cartes du jour : fait', 'btn-secondaire', () => {}, { disabled: true }) : null,
      dif.length ? boutonListe(`Cartes difficiles (${fmt(dif.length)})`, '', 'btn-secondaire', `Cartes difficiles · ${x.nom}`, dif, retour, statut) : null,
      bouton('Parcourir les cartes', 'btn-secondaire', () => { ctx._fichesRecherche = x.requete; location.hash = '#/fiches/parcourir'; }),
    ].filter(Boolean);
    const etapes = x.enfants.length && x.enfants.every((e) => /\d/.test(e.nom)) ? 'Étapes' : x.source === 'natif' ? 'Familles' : 'Paquets';
    corps.replaceChildren(...[
      ...notesEtat(D),
      entetePaquet({ fil, k: embl(ancetres(x, A.parCle)[0]), titre: x.nom, desc: x.parent ? null : descDe(x) }),
      resumePaquet(bilan, actions, { unite: 'carte' }), statut,
      x.enfants.length ? h('section', { 'aria-labelledby': 'pq-etapes-t' }, h('h2', { class: 'pq-h2', id: 'pq-etapes-t' }, etapes),
        h('ul', { class: 'pq-etapes' }, ...x.enfants.map((e) => h('li', {}, carteEtape({ titre: e.nom, href: adressePaquet(e), bilan: e.bilan, unite: 'carte' }))))) : null,
      h('a', { class: 'carte pq-perso', href: '#/fiches/personnalisee' }, h('span', {}, h('b', {}, 'Séance personnalisée'), ' mode, cartes, nombre, filtres, recherche')),
    ].filter(Boolean));
    poser(x.nom);
  }
  const poser = (nom) => { if (vivant) document.title = `${nom} · Fiches · KOTONOHA`; };

  // ——— 2. Séance personnalisée ———
  async function personnalisee() {
    attente();
    const D = await charger(ctx); if (!vivant) return;
    const liste = paquets(D);
    const types = [...new Set(D.cartes.flatMap((c) => c.types || [c.type]))].sort((a, b) => a.localeCompare(b, 'fr'));
    const niveaux = ['N5', 'N4', 'N3', 'N2', 'N1'].filter((n) => D.natives.some((c) => c.niveau === n));
    const MODES = [['dues', 'Fiches dues, sans limite du jour'], ['avance', 'Réviser en avance'], ['oubliees', 'Oubliées récemment (notées « À revoir »)'], ['nouvelles', 'Nouvelles fiches en plus'], ['toutes', 'Toutes les fiches du filtre']];
    const radios = MODES.map(([v, t], i) => { const inp = h('input', { type: 'radio', name: 'fi-mode', id: `fi-mode-${v}`, value: v, class: 'chk-input' }); if (!i) inp.checked = true; return h('label', { class: 'chk chk-radio', for: `fi-mode-${v}` }, inp, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, t)); });
    const jours = nombre('fi-perso-jours', { min: 1, max: 365, valeur: 7 });
    const paquet = choix('fi-perso-paquet', [['', 'Tous les paquets'], ...liste.map((p) => [p.id, p.parent ? 'Fiches KOTONOHA (toutes)' : p.tranche ? `${p.parentNom} · ${p.nom}` : p.nom])]);
    const etiquettes = h('input', { id: 'fi-perso-etiquettes', type: 'text', class: 'fld-input', autocomplete: 'off' });
    const type = choix('fi-perso-type', [['', 'Tous les types'], ...types.map((t) => [t, TYPES_NATIFS[t] ?? `Anki : ${t}`])]);
    const facette = choix('fi-perso-facette', [['', 'Toutes les facettes'], ...Object.entries(FACETTES).map(([k, v]) => [k, `${v} (${k})`])]);
    const niveau = choix('fi-perso-niveau', [['', 'Tous les niveaux'], ...niveaux.map((n) => [n, n])]);
    const lecon = nombre('fi-perso-lecon', { min: 1, max: 999 });
    const etat = choix('fi-perso-etat', [['', 'Tous les états'], ['nouvelle', 'Nouvelles'], ['apprentissage', 'En apprentissage'], ['revision', 'En révision'], ['due', 'Dues maintenant']]);
    const drapeau = choix('fi-perso-drapeau', [['', 'Indifférent'], ...DRAPEAUX.map((d, i) => [String(i), i ? `Drapeau ${d.toLowerCase()}` : 'Sans drapeau'])]);
    const requete = h('input', { id: 'fi-perso-requete', type: 'search', class: 'fld-input', autocomplete: 'off', spellcheck: 'false' });
    const combien = nombre('fi-perso-nombre', { min: 1, max: 9999, valeur: 50 });
    const etatForm = h('p', { role: 'status', id: 'fi-perso-etat-form', class: 'fi-statut' });
    const lire = () => {
      const mode = racine.querySelector('input[name="fi-mode"]:checked').value;
      const f = {};
      if (paquet.value) f.paquet = paquet.value;
      const et = etiquettes.value.trim().split(/\s+/).filter(Boolean); if (et.length) f.etiquettes = et;
      if (type.value) f.type = type.value;
      if (facette.value) f.facette = facette.value;
      if (niveau.value) f.niveau = niveau.value;
      if (lecon.value) f.lecon = Number(lecon.value);
      if (etat.value) f.etat = etat.value;
      if (drapeau.value !== '') f.drapeau = Number(drapeau.value);
      const j = Math.min(365, Math.max(1, Math.round(Number(jours.value) || 1)));
      const n = Math.min(9999, Math.max(1, Math.round(Number(combien.value) || 50)));
      return { mode, jours: j, filtre: Object.keys(f).length ? f : null, requete: requete.value.trim(), nombre: n };
    };
    const calculer = async () => { const D2 = await charger(ctx); const o = lire(); return { o, s: seancePersonnalisee(D2.cartes, { maintenant: ctx.maintenant(), jour: D2.generaux.jour, ...o }) }; };
    const form = h('form', { class: 'fi-form', id: 'fi-perso', novalidate: true, on: { submit: async (e) => {
      e.preventDefault();
      if (!ctx.journal.canStartActivity()) { etatForm.textContent = 'Des actions précédentes ne sont pas encore enregistrées : exportez-les ou réessayez depuis le bandeau.'; return; }
      const { s } = await calculer();
      if (!s.file.length) { etatForm.textContent = 'Aucune fiche ne correspond à ces critères.'; return; }
      lancer({ titre: `Séance personnalisée${NB}: ${pl(s.file.length, 'fiche')}`, perso: { sujets: s.file.map((x) => x.sujet) }, retour: () => personnalisee() });
    } } },
      h('fieldset', { class: 'chk-groupe fi-modes' }, h('legend', { class: 'fld-label' }, 'Quelles fiches ?'), ...radios),
      champ('Nombre de jours (en avance, ou depuis l’oubli)', jours, 'Réviser en avance : fiches dont l’échéance tombe dans ces jours. Oubliées : notées « À revoir » pendant ces jours.'),
      h('fieldset', { class: 'fi-filtres' }, h('legend', { class: 'fld-label' }, 'Filtrer'),
        h('div', { class: 'fi-grille' }, champ('Paquet', paquet), champ('Type', type), champ('Facette (fiches KOTONOHA)', facette), champ('Niveau', niveau), champ('Leçon', lecon), champ('État', etat), champ('Drapeau', drapeau), champ('Étiquettes (paquets Anki)', etiquettes, 'Séparées par des espaces ; toutes doivent être présentes.'))),
      champ('Recherche (syntaxe d’Anki, facultatif)', requete, 'Par exemple : deck:Japonais is:review prop:ivl>30. Voir l’aide de « Parcourir ».'),
      champ('Nombre de fiches au plus', combien),
      h('div', { class: 'barre-actions' }, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Commencer la séance'),
        bouton('Compter les fiches', 'btn-secondaire', async () => { const { s } = await calculer(); etatForm.textContent = s.total ? `${pl(s.total, 'fiche')} répond${s.total > 1 ? 'ent' : ''} à ces critères${s.total > s.file.length ? ` ; la séance en prendra ${fmt(s.file.length)}` : ''}.` : 'Aucune fiche ne correspond à ces critères.'; })),
      etatForm);
    corps.replaceChildren(h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-perso-titre' }, h('h2', { id: 'fi-perso-titre' }, 'Séance personnalisée'),
      h('p', {}, 'Étudier en dehors de la file du jour, comme l’« étude personnalisée » d’Anki. Les réponses comptent normalement : elles déplacent les échéances. Les fiches suspendues et enfouies ne sont pas proposées.'), form));
  }

  // ——— 3. Navigateur ———
  let recherche = { q: ctx._fichesRecherche ?? '', page: 0, tri: 'echeance', choisis: new Set() };
  async function parcourir() {
    attente();
    const D0 = await charger(ctx); if (!vivant) return;
    const champQ = h('input', { id: 'fi-recherche', type: 'search', class: 'fld-input', autocomplete: 'off', spellcheck: 'false', value: recherche.q, 'aria-describedby': 'fi-aide-syntaxe-court' });
    const tri = choix('fi-tri', [['echeance', 'Échéance'], ['paquet', 'Paquet'], ['ajout', 'Ordre des nouvelles'], ['intervalle', 'Intervalle (décroissant)']], recherche.tri);
    const resultats = h('div', { id: 'fi-resultats' });
    const statut = h('p', { role: 'status', id: 'fi-recherche-statut', class: 'fi-statut' });
    const detail = h('div', { id: 'fi-detail' });
    const formulaire = h('form', { class: 'fi-recherche', role: 'search', on: { submit: (e) => { e.preventDefault(); recherche = { ...recherche, q: champQ.value.trim(), page: 0, choisis: new Set() }; ctx._fichesRecherche = recherche.q; afficher(); } } },
      h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'fi-recherche' }, 'Rechercher des fiches'),
        h('div', { class: 'fi-ligne-recherche' }, champQ, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Rechercher')),
        h('p', { class: 'fld-aide', id: 'fi-aide-syntaxe-court' }, 'Mots, ou syntaxe d’Anki : deck:, tag:, is:due, flag:1, prop:ivl>30… Vide : toutes les fiches.')),
      champ('Trier par', tri));
    tri.addEventListener('change', () => { recherche.tri = tri.value; recherche.page = 0; afficher(); });
    const aide = h('details', { class: 'fi-aide' }, h('summary', {}, 'Aide de la recherche'),
      h('ul', { class: 'fi-aide-liste' },
        h('li', {}, h('code', {}, 'chien'), ' : le texte de la fiche contient « chien » ; plusieurs mots : tous requis ; ', h('code', {}, '"phrase exacte"'), ', jokers ', h('code', {}, '*'), ' et ', h('code', {}, '_'), '.'),
        h('li', {}, h('code', {}, '-mot'), ' : exclut ; ', h('code', {}, 'a or b'), ' : l’un ou l’autre ; parenthèses pour grouper.'),
        h('li', {}, h('code', {}, 'deck:Japonais'), ' (sous-paquets compris), ', h('code', {}, 'tag:verbe'), ', ', h('code', {}, 'source:anki'), ' ou ', h('code', {}, 'source:natif'), '.'),
        h('li', {}, h('code', {}, 'is:new'), ', ', h('code', {}, 'is:learn'), ', ', h('code', {}, 'is:review'), ', ', h('code', {}, 'is:due'), ', ', h('code', {}, 'is:suspended'), ', ', h('code', {}, 'is:buried'), ', ', h('code', {}, 'flag:1'), ' (0 à 7).'),
        h('li', {}, h('code', {}, 'prop:ivl>30'), ', ', h('code', {}, 'prop:due=1'), ' (demain), ', h('code', {}, 'prop:lapses>=3'), ', ', h('code', {}, 'prop:s<7'), ' (stabilité), ', h('code', {}, 'prop:d>0.7'), ' (difficulté) ; ', h('code', {}, 'rated:7'), ', ', h('code', {}, 'rated:7:1'), ' (répondues, notées « À revoir », ces 7 derniers jours).'),
        h('li', {}, 'Fiches KOTONOHA : ', h('code', {}, 'type:kanji'), ', ', h('code', {}, 'facette:V-SEN'), ', ', h('code', {}, 'niveau:N4'), ', ', h('code', {}, 'lecon:12'), '.')));

    function afficher() {
      const D = ctx._fichesCartes ?? D0, maintenant = ctx.maintenant();
      let l;
      try { l = chercher(D.cartes, recherche.q, { maintenant, jour: D.generaux.jour }); } catch (e) { statut.textContent = `Recherche impossible${NB}: ${e.message}.`; resultats.replaceChildren(); return; }
      const cmp = {
        echeance: (a, b) => (a.genre === 'nouvelle') - (b.genre === 'nouvelle') || (a.echeance ?? Infinity) - (b.echeance ?? Infinity) || a.position - b.position,
        paquet: (a, b) => a.paquetNom.localeCompare(b.paquetNom, 'fr') || a.position - b.position,
        ajout: (a, b) => a.position - b.position || (a.sujet < b.sujet ? -1 : 1),
        intervalle: (a, b) => (b.etat.intervalle || 0) - (a.etat.intervalle || 0) || a.position - b.position,
      }[recherche.tri];
      l = [...l].sort(cmp);
      const pages = Math.max(1, Math.ceil(l.length / PAGE));
      recherche.page = Math.min(recherche.page, pages - 1);
      const tranche = l.slice(recherche.page * PAGE, (recherche.page + 1) * PAGE);
      for (const s of [...recherche.choisis]) if (!D.parSujet.has(s)) recherche.choisis.delete(s);
      statut.textContent = l.length ? `${pl(l.length, 'fiche trouvée', 'fiches trouvées')}${pages > 1 ? ` ; page ${fmt(recherche.page + 1)} sur ${fmt(pages)}` : ''}.` : 'Aucune fiche trouvée.';
      const nbChoisis = h('p', { class: 'fi-selection', id: 'fi-selection', 'aria-live': 'polite' });
      const majChoisis = () => { nbChoisis.textContent = recherche.choisis.size ? `${pl(recherche.choisis.size, 'fiche sélectionnée', 'fiches sélectionnées')}.` : 'Aucune fiche sélectionnée.'; for (const b of groupe.querySelectorAll('button, select')) b.disabled = !recherche.choisis.size; toutCocher.disabled = !tranche.length; };
      const lignes = tranche.map((c) => {
        const id = `fi-ch-${c.sujet.replace(/[^A-Za-z0-9_-]/g, '_')}`;
        const cb = h('input', { type: 'checkbox', class: 'chk-input', id, 'data-sujet': c.sujet });
        cb.checked = recherche.choisis.has(c.sujet);
        cb.addEventListener('change', () => { if (cb.checked) recherche.choisis.add(c.sujet); else recherche.choisis.delete(c.sujet); majChoisis(); });
        const texte = apercu(c);
        return h('li', { class: 'fi-trouve', 'data-sujet': c.sujet },
          h('label', { class: 'chk chk-case fi-trouve-choix', for: id }, cb, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', { class: 'fi-trouve-texte', lang: /[぀-ヿ㐀-鿿]/u.test(texte) ? 'ja' : null }, brut(texte))),
          h('p', { class: 'fi-trouve-meta' }, brut(c.paquetNom), ` · ${nature(c)} · ${resumeEtat(c, D, maintenant)}`, c.drapeau ? ` · drapeau ${DRAPEAUX[c.drapeau].toLowerCase()}` : ''),
          bouton(['Détail', sr(` : ${texte}`)], 'btn-tertiaire fi-trouve-detail', () => montrerDetail(c.sujet)));
      });
      const toutCocher = bouton('Sélectionner cette page', 'btn-tertiaire', () => { for (const c of tranche) recherche.choisis.add(c.sujet); afficher(); resultats.querySelector('#fi-selection')?.focus?.(); });
      const drapeauGroupe = choix('fi-groupe-drapeau', DRAPEAUX.map((d, i) => [String(i), i ? `Drapeau ${d.toLowerCase()}` : 'Retirer le drapeau']));
      const appliquer = async (type, payload, msg) => {
        const sujets = [...recherche.choisis];
        try { for (const s of sujets) await ecrire(type, s, payload(s)); } catch (e) { ctx.echec?.(e); return; }
        ctx.notifier?.(`${msg} : ${pl(sujets.length, 'fiche')}.`, 'succes');
        await charger(ctx); afficher(); resultats.querySelector('#fi-selection')?.focus?.();
      };
      const groupe = h('div', { class: 'fi-groupe', role: 'group', 'aria-label': 'Actions sur la sélection' },
        bouton('Suspendre', 'btn-secondaire', () => appliquer('card.suspend', () => ({ on: true }), 'Suspendues')),
        bouton('Réactiver', 'btn-secondaire', () => appliquer('card.suspend', () => ({ on: false }), 'Réactivées')),
        h('div', { class: 'fi-groupe-drapeau' }, h('label', { class: 'fi-sr', for: 'fi-groupe-drapeau' }, 'Drapeau à poser'), drapeauGroupe,
          bouton('Poser', 'btn-secondaire', () => appliquer('card.flag', () => ({ f: Number(drapeauGroupe.value) }), Number(drapeauGroupe.value) ? `Drapeau ${DRAPEAUX[Number(drapeauGroupe.value)].toLowerCase()}` : 'Drapeau retiré'), { 'aria-label': 'Poser le drapeau choisi' })),
        bouton('Vider la sélection', 'btn-tertiaire', () => { recherche.choisis.clear(); afficher(); }));
      const pagination = pages > 1 ? h('nav', { class: 'fi-pages', 'aria-label': 'Pages de résultats' },
        bouton('Page précédente', 'btn-secondaire', () => { recherche.page--; afficher(); statut.focus?.(); }, recherche.page === 0 ? { disabled: true } : {}),
        h('span', {}, `Page ${fmt(recherche.page + 1)} sur ${fmt(pages)}`),
        bouton('Page suivante', 'btn-secondaire', () => { recherche.page++; afficher(); }, recherche.page >= pages - 1 ? { disabled: true } : {})) : null;
      nbChoisis.tabIndex = -1;
      remplacer(resultats, 
        tranche.length ? h('div', { class: 'fi-barre-selection' }, nbChoisis, toutCocher, groupe) : null,
        tranche.length ? h('ul', { class: 'fi-trouves' }, ...lignes) : null, pagination);
      majChoisis();
    }

    async function montrerDetail(sujet) {
      const D = await charger(ctx), c = D.parSujet.get(sujet);
      if (!c) { detail.replaceChildren(note({ type: 'info', texte: 'Cette fiche n’est plus disponible (import annulé ?).' })); return; }
      const maintenant = ctx.maintenant(), f = faces(c), e = c.etat, o = c.options;
      const t = h('h2', { tabindex: '-1', id: 'fi-detail-titre' }, 'Détail de la fiche');
      const ligneDl = (k, v) => [h('dt', {}, k), h('dd', {}, v)];
      const echeance = c.genre === 'nouvelle' ? 'Aucune (nouvelle fiche)' : c.echeance === null ? '—' : c.intrajour ? `${dateCourte(c.echeance)} à ${heure(c.echeance)}` : dateCourte(c.echeance);
      const memoire = e.memoire;
      const conf = h('div', { class: 'fi-confirmer', id: 'fi-detail-oublier', hidden: true }, h('p', { id: 'fi-detail-oublier-q' }, 'Oublier cette fiche ? Elle redeviendra nouvelle ; ses révisions passées restent dans l’historique.'),
        h('div', { class: 'barre-actions', role: 'group', 'aria-labelledby': 'fi-detail-oublier-q' },
          bouton('Oublier la fiche', 'btn-principal', async () => { try { await ecrire('card.forget', sujet, {}); } catch (x) { ctx.echec?.(x); return; } ctx.notifier?.('Fiche remise à neuf : elle redevient nouvelle.', 'succes'); await montrerDetail(sujet); afficher(); }),
          bouton('Ne pas oublier', 'btn-secondaire', () => { conf.hidden = true; detail.querySelector('#fi-detail-oublier-btn')?.focus(); })));
      const drapeauSel = choix('fi-detail-drapeau', DRAPEAUX.map((d, i) => [String(i), i ? d : 'Aucun']), c.drapeau);
      const action = async (type, payload, msg) => { try { await ecrire(type, sujet, payload); } catch (x) { ctx.echec?.(x); return; } ctx.notifier?.(msg, 'succes'); await montrerDetail(sujet); afficher(); };
      detail.replaceChildren(h('section', { class: 'fi-detail papier', 'aria-labelledby': 'fi-detail-titre' }, t,
        h('div', { class: 'fi-detail-faces' }, h('div', {}, h('p', { class: 'fi-sous-titre' }, 'Recto'), f.invite ? h('p', { class: 'fi-invite' }, f.invite) : null, f.recto), h('div', {}, h('p', { class: 'fi-sous-titre' }, 'Verso'), f.verso())),
        h('dl', { class: 'fi-proprietes' },
          ligneDl('Paquet', brut(c.paquetNom)), ligneDl('Nature', nature(c)),
          c.source === 'natif' ? ligneDl('Niveau et leçon', `${c.niveau ?? '—'}${c.lecon ? ` · leçon ${etiquetteLecon(c.lecon)}` : ''}`) : ligneDl('Étiquettes', c.etiquettes.length ? brut(c.etiquettes.join(' ')) : 'aucune'),
          ligneDl('État', `${ETAT_TYPE[e.type] ?? e.type}${c.suspendue ? ' · suspendue' : ''}${c.enfouieJour === jourActuel(D, maintenant) ? ' · enfouie jusqu’à demain' : ''}`),
          ligneDl('Échéance', `${echeance}${c.autorite === 'consolidation' ? ' (fixée par vos autres activités, au jour près)' : ''}`),
          ligneDl('Intervalle', e.type === 'revision' || e.type === 'reapprentissage' ? pl(e.intervalle, 'jour') : '—'),
          ligneDl('Planificateur', o.planificateur === 'fsrs' ? `FSRS, rétention visée ${fmt(Math.round(o.fsrs.retention * 100))}${NB}%` : 'SM-2 (FSRS désactivé dans Anki)'),
          memoire ? ligneDl('Stabilité', `${fmt(Math.round(memoire.stabilite * 10) / 10)}${NB}j`) : null,
          memoire ? ligneDl('Difficulté', pct((memoire.difficulte - 1) / 9)) : null,
          e.facilite > 0 ? ligneDl('Facilité', `${fmt(Math.round(e.facilite * 100))}${NB}%`) : null,
          ligneDl('Révisions et oublis', `${pl(e.repetitions, 'révision')}, ${pl(e.oublis, 'oubli')}`),
          ligneDl('Drapeau', DRAPEAUX[c.drapeau] ?? 'Aucun')),
        h('h3', {}, 'Historique des révisions'),
        c.historique.length ? h('div', { class: 'fi-table-cadre' }, h('table', { class: 'fi-table fi-historique' },
          h('thead', {}, h('tr', {}, ...['Date', 'Note', 'Type', 'Intervalle', 'Durée', 'Source'].map((x) => h('th', { scope: 'col' }, x)))),
          h('tbody', {}, ...[...c.historique].sort((a, b) => b.t - a.t).map((x) => h('tr', {},
            h('td', {}, `${dateCourte(x.t)} ${heure(x.t)}`), h('td', {}, LIBELLES_NOTES[x.g] ?? String(x.g)), h('td', {}, TYPE_REVLOG[x.type] ?? '—'),
            h('td', {}, x.ivl > 0 ? pl(x.ivl, 'jour') : x.ivl < 0 ? `${fmt(Math.round(-x.ivl / 60))}${NB}min` : '—'),
            h('td', {}, Number.isFinite(x.ms) ? `${fmt(Math.round(x.ms / 100) / 10)}${NB}s` : '—'), h('td', {}, x.source === 'anki' ? 'Anki' : 'KOTONOHA')))))) : h('p', {}, 'Aucune révision pour l’instant.'),
        h('h3', {}, 'Actions'),
        h('div', { class: 'barre-actions' },
          c.suspendue ? bouton('Réactiver', 'btn-secondaire', () => action('card.suspend', { on: false }, 'Fiche réactivée.')) : bouton('Suspendre', 'btn-secondaire', () => action('card.suspend', { on: true }, 'Fiche suspendue.')),
          bouton('Oublier…', 'btn-secondaire', () => { conf.hidden = false; conf.querySelector('.btn-secondaire').focus(); }, { id: 'fi-detail-oublier-btn', 'aria-controls': 'fi-detail-oublier' }),
          bouton('Fermer le détail', 'btn-tertiaire', () => { detail.replaceChildren(); resultats.querySelector(`li[data-sujet="${CSS.escape(sujet)}"] .fi-trouve-detail`)?.focus(); })),
        conf,
        h('div', { class: 'fi-ligne-drapeau' }, champ('Drapeau', drapeauSel), bouton('Changer le drapeau', 'btn-secondaire', () => action('card.flag', { f: Number(drapeauSel.value) }, 'Drapeau changé.')))));
      t.focus();
    }

    corps.replaceChildren(h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-parcourir-titre' }, h('h2', { id: 'fi-parcourir-titre' }, 'Parcourir les fiches'), formulaire, aide, statut, resultats), detail);
    statut.tabIndex = -1;
    afficher();
  }

  function resumeEtat(c, D, maintenant) {
    if (c.suspendue) return 'suspendue';
    if (c.genre === 'nouvelle') return 'nouvelle';
    if (c.enfouieJour === jourActuel(D, maintenant)) return 'enfouie';
    if (c.echeance === null) return ETAT_TYPE[c.etat.type]?.toLowerCase() ?? '';
    const j = c.echeanceJour - jourActuel(D, maintenant);
    const quand = c.intrajour ? (c.echeance <= maintenant ? 'due maintenant' : `due à ${heure(c.echeance)}`) : j <= 0 ? 'à revoir aujourd’hui' : j === 1 ? 'demain' : `dans ${pl(j, 'jour')}`;
    return `${(ETAT_TYPE[c.etat.type] ?? '').toLowerCase()}, ${quand}`;
  }

  // ——— 4. Statistiques ———
  let choixStats = { paquet: '', periode: 30 };
  async function statistiques() {
    attente('Calcul des statistiques…');
    const D = await charger(ctx); if (!vivant) return;
    const liste = paquets(D);
    const selPaquet = choix('fi-stats-paquet', [['', 'Toutes les fiches'], ...liste.map((p) => [p.id, p.parent ? 'Fiches KOTONOHA (toutes)' : p.tranche ? `${p.parentNom} · ${p.nom}` : p.nom])], choixStats.paquet);
    const selPeriode = choix('fi-stats-periode', [['7', '7 derniers jours'], ['30', '30 derniers jours'], ['90', '3 derniers mois'], ['365', 'Dernière année']], choixStats.periode);
    const zone = h('div', { class: 'fi-stats', id: 'fi-stats' });
    const majStats = () => {
      const maintenant = ctx.maintenant(), cartes = D.cartes.filter((c) => dansPaquet(c, choixStats.paquet || null));
      const s = statistiquesFiches(cartes, { maintenant, jour: D.generaux.jour, periode: choixStats.periode, prevision: 30 });
      const vr = s.vraieRetention, e = s.cartesParEtat;
      const ligneVr = (nom, x) => h('tr', {}, h('th', { scope: 'row' }, nom), h('td', {}, fmt(x.reussies)), h('td', {}, fmt(x.echouees)), h('td', {}, pct(x.taux)));
      const totalRev = s.revisionsParJour.reduce((a, d) => a + d.n, 0);
      const joursActifs = s.revisionsParJour.filter((d) => d.n).length;
      const prevTotal = s.prevision.reduce((a, d) => a + d.n, 0);
      const etiquetteIvl = (b) => (b.max === null ? `${fmt(b.min)}${NB}j et plus` : b.max - b.min === 1 ? `${fmt(b.min)}${NB}j` : `${fmt(b.min)} à ${fmt(b.max - 1)}${NB}j`);
      remplacer(zone, 
        h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-st-vr' }, h('h2', { id: 'fi-st-vr' }, 'Rétention réelle'),
          h('p', { class: 'aide-courte' }, `Part des révisions réussies (note autre que « À revoir ») sur la période. Jeunes : intervalle précédent de moins de 21${NB}jours ; mûres : 21${NB}jours ou plus. L’apprentissage n’y entre pas.`),
          h('div', { class: 'fi-table-cadre' }, h('table', { class: 'fi-table', id: 'fi-table-retention' }, h('caption', { class: 'fi-sr' }, 'Rétention réelle'),
            h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Fiches'), h('th', { scope: 'col' }, 'Réussies'), h('th', { scope: 'col' }, 'Échouées'), h('th', { scope: 'col' }, 'Rétention'))),
            h('tbody', {}, ligneVr('Jeunes', vr.jeunes), ligneVr('Mûres', vr.mures), ligneVr('Ensemble', vr.total))))),
        h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-st-rev' }, h('h2', { id: 'fi-st-rev' }, 'Révisions par jour'),
          barres({ id: 'fi-gr-revisions', titre: 'Révisions par jour', resume: totalRev ? `${pl(totalRev, 'révision')} sur ${pl(choixStats.periode, 'jour')}, ${pl(joursActifs, 'jour')} d’étude.` : 'Aucune révision sur la période.', enTete: 'Jour',
            series: [{ cle: 'apprentissage', nom: 'Apprentissage' }, { cle: 'revision', nom: 'Révision' }, { cle: 'reapprentissage', nom: 'Réapprentissage' }, { cle: 'avance', nom: 'Anticipée' }],
            points: s.revisionsParJour.map((d) => ({ etiquette: dateJour(d.jour, D), valeurs: d })), debut: dateJour(s.revisionsParJour[0].jour, D), fin: 'aujourd’hui' })),
        h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-st-prev' }, h('h2', { id: 'fi-st-prev' }, 'Prévision sur 30 jours'),
          barres({ id: 'fi-gr-prevision', titre: 'Fiches à revoir chaque jour', resume: `${pl(prevTotal, 'fiche')} à revoir dans les 30 prochains jours (retards comptés aujourd’hui), sans les nouvelles.`, enTete: 'Jour',
            series: [{ cle: 'n', nom: 'Fiches à revoir' }], points: s.prevision.map((d) => ({ etiquette: dateJour(d.jour, D), valeurs: { n: d.n } })), debut: 'aujourd’hui', fin: dateJour(s.prevision.at(-1).jour, D) })),
        h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-st-ivl' }, h('h2', { id: 'fi-st-ivl' }, 'Intervalles'),
          barres({ id: 'fi-gr-intervalles', titre: 'Répartition des intervalles', resume: s.intervalles.n ? `${pl(s.intervalles.n, 'fiche')} en révision ; intervalle moyen ${fmt(Math.round(s.intervalles.moyenne))}${NB}j, médian ${fmt(Math.round(s.intervalles.mediane))}${NB}j.` : 'Aucune fiche en révision.', enTete: 'Intervalle',
            series: [{ cle: 'n', nom: 'Fiches' }], points: s.intervalles.histogramme.map((b) => ({ etiquette: etiquetteIvl(b), valeurs: { n: b.n } })), debut: `0${NB}j`, fin: `1${NB}an et plus` })),
        s.difficulte.n ? h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-st-dif' }, h('h2', { id: 'fi-st-dif' }, 'Difficulté (FSRS)'),
          barres({ id: 'fi-gr-difficulte', titre: 'Répartition de la difficulté', resume: `${pl(s.difficulte.n, 'fiche')} suivie${s.difficulte.n > 1 ? 's' : ''} par FSRS ; difficulté moyenne ${pct(s.difficulte.moyenne)}.`, enTete: 'Difficulté',
            series: [{ cle: 'n', nom: 'Fiches' }], points: s.difficulte.histogramme.map((b) => ({ etiquette: `${fmt(b.min * 100)} à ${fmt((b.max ?? 1) * 100)}${NB}%`, valeurs: { n: b.n } })), debut: 'facile', fin: 'difficile' })) : null,
        h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-st-etats' }, h('h2', { id: 'fi-st-etats' }, 'Fiches par état'),
          frise({ id: 'fi-gr-etats', titre: `${pl(e.total, 'fiche')}`, parts: [{ cle: 'nouvelle', nom: 'Nouvelles', n: e.nouvelles }, { cle: 'apprentissage', nom: 'Apprentissage', n: e.apprentissage }, { cle: 'reapprentissage', nom: 'Réapprentissage', n: e.reapprentissage }, { cle: 'jeune', nom: 'Jeunes', n: e.jeunes }, { cle: 'mure', nom: 'Mûres', n: e.mures }, { cle: 'suspendue', nom: 'Suspendues', n: e.suspendues }] })),
        h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-st-temps' }, h('h2', { id: 'fi-st-temps' }, 'Temps'),
          h('p', { id: 'fi-temps' }, s.temps.avecDuree ? `${fmt(Math.round(s.temps.totalMs / 60000))}${NB}min de révision sur la période (${pl(s.temps.avecDuree, 'révision')} chronométrée${s.temps.avecDuree > 1 ? 's' : ''}), soit ${fmt(Math.round(s.temps.moyenneParRevisionMs / 100) / 10)}${NB}s par fiche en moyenne.` : 'Aucune durée de révision connue sur la période.')));
    };
    selPaquet.addEventListener('change', () => { choixStats.paquet = selPaquet.value; majStats(); });
    selPeriode.addEventListener('change', () => { choixStats.periode = Number(selPeriode.value); majStats(); });
    corps.replaceChildren(h('div', { class: 'fi-grille fi-stats-choix' }, champ('Fiches', selPaquet), champ('Période', selPeriode)), zone);
    majStats();
  }

  // ——— 5. Options ———
  async function options() {
    attente();
    const D = await charger(ctx); if (!vivant) return;
    const R = D.reglages;
    const minutesTexte = (l) => l.map((m) => (m % 1440 === 0 ? `${m / 1440}j` : m % 60 === 0 && m >= 60 ? `${m / 60}h` : `${m}m`)).join(' ');
    const lireMinutes = (s) => { const t = s.trim(); if (!t) return []; const out = []; for (const x of t.split(/[\s,;]+/)) { const m = /^(\d+(?:[.,]\d+)?)(m|min|h|j|d)?$/i.exec(x); if (!m) return null; const v = Number(m[1].replace(',', '.')) * ({ h: 60, j: 1440, d: 1440 }[m[2]?.toLowerCase()] ?? 1); out.push(v); } return out; };
    const CLES = {
      nouvellesJour: { nom: 'Nouvelles fiches par jour', type: 'n', min: 0, max: 9999 },
      revisionsJour: { nom: 'Révisions au plus par jour', type: 'n', min: 0, max: 99999 },
      retention: { nom: 'Rétention visée (FSRS)', type: 'n', min: 70, max: 99, unite: '%' },
      etapes: { nom: 'Étapes d’apprentissage', type: 'm' },
      etapesReapprentissage: { nom: 'Étapes de réapprentissage', type: 'm' },
      intervalleMax: { nom: 'Intervalle maximal (jours)', type: 'n', min: 1, max: 36500 },
      heureDebut: { nom: 'Le jour commence à (heure)', type: 'n', min: 0, max: 23 },
      apprendreEnAvance: { nom: 'Apprendre en avance (minutes)', type: 'n', min: 0, max: 1440 },
      enfouirSoeurs: { nom: 'Enfouir les fiches sœurs jusqu’au lendemain', type: 'b' },
      melange: { nom: 'Ordre des nouvelles fiches', type: 's', options: [['mele', 'Mêlées aux révisions'], ['apres', 'Après les révisions'], ['avant', 'Avant les révisions']] },
    };
    const valeurTexte = (k, v) => (CLES[k].type === 'm' ? (v.length ? minutesTexte(v) : 'aucune') : CLES[k].type === 'b' ? (v ? 'oui' : 'non') : CLES[k].type === 's' ? CLES[k].options.find((x) => x[0] === v)?.[1] ?? v : `${fmt(v)}${CLES[k].unite ? `${NB}${CLES[k].unite}` : ''}`);

    /** Formulaire d'une portée : `effectif` (valeur appliquée), `reference` (valeur sans réglage : défaut ou Anki) et sa provenance. */
    function formulaire(portee, titreF, cles, reference, provenance, aide = null, repliable = true) {
      const propres = R[portee] || {};
      const idp = portee.replace(/[^A-Za-z0-9]/g, '-');
      const champs = cles.map((k) => {
        const def = CLES[k], id = `fi-opt-${idp}-${k}`, ref = reference[k], v = propres[k] ?? ref;
        let ctl;
        if (def.type === 'b') { ctl = h('input', { type: 'checkbox', id, class: 'chk-input' }); ctl.checked = !!v; }
        else if (def.type === 's') ctl = choix(id, def.options, v);
        else if (def.type === 'm') ctl = h('input', { type: 'text', id, class: 'fld-input', value: minutesTexte(v), autocomplete: 'off', spellcheck: 'false' });
        else ctl = nombre(id, { min: def.min, max: def.max, valeur: v });
        ctl.dataset.cle = k;
        const origine = h('p', { class: 'fld-aide', id: `${id}-aide` }, Object.hasOwn(propres, k) ? `Votre réglage. ${provenance}${NB}: ${valeurTexte(k, ref)}.` : `${provenance}${NB}: ${valeurTexte(k, ref)}.`, def.type === 'm' ? ' En minutes, séparées par des espaces (1h, 1j acceptés).' : '');
        const err = h('p', { class: 'fld-erreur', id: `${id}-err`, hidden: true });
        ctl.setAttribute('aria-describedby', `${id}-aide ${id}-err`);
        if (def.type === 'b') return h('div', { class: 'fld fi-opt' }, h('label', { class: 'chk chk-case', for: id }, ctl, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, def.nom)), origine, err);
        return h('div', { class: 'fld fi-opt' }, h('label', { class: 'fld-label', for: id }, def.nom), ctl, origine, err);
      });
      const statut = h('p', { role: 'status', class: 'fi-statut', id: `fi-opt-${idp}-statut` });
      const form = h('form', { class: 'fi-form fi-options', novalidate: true, 'aria-labelledby': `fi-opt-${idp}-titre`, on: { submit: async (e) => {
        e.preventDefault();
        const ecritures = []; let faute = false;
        for (const ctl of form.querySelectorAll('[data-cle]')) {
          const k = ctl.dataset.cle, def = CLES[k], err = form.querySelector(`#${ctl.id}-err`);
          let v = def.type === 'b' ? ctl.checked : def.type === 's' ? ctl.value : def.type === 'm' ? lireMinutes(ctl.value) : ctl.value === '' ? null : Number(ctl.value);
          const ok = v !== null && OPTIONS_FICHES[k](v);
          err.hidden = ok; ctl.setAttribute('aria-invalid', String(!ok));
          if (!ok) { err.textContent = def.type === 'm' ? 'Durées en minutes séparées par des espaces (au plus 10 étapes), par exemple « 1 10 ».' : `Valeur entière de ${fmt(def.min ?? 0)} à ${fmt(def.max ?? 0)} attendue.`; if (!faute) ctl.focus(); faute = true; continue; }
          const actuel = Object.hasOwn(propres, k) ? propres[k] : reference[k];
          // Revenir à la valeur de référence retire le réglage (`null`) : la valeur d'Anki ou par défaut reprend la main.
          if (JSON.stringify(v) !== JSON.stringify(actuel)) ecritures.push([k, JSON.stringify(v) === JSON.stringify(reference[k]) ? null : v]);
        }
        if (faute) { statut.textContent = 'Corrigez les valeurs signalées : rien n’a été enregistré.'; return; }
        if (!ecritures.length) { statut.textContent = 'Aucun changement.'; return; }
        try { for (const [k, v] of ecritures) await ecrire('fiches.opt', portee, { k, v }); } catch (x) { ctx.echec?.(x); return; }
        ctx.notifier?.(`Options enregistrées (${titreF}).`, 'succes');
        await options(); corps.querySelector(`#fi-opt-${idp}-statut`)?.replaceChildren(`${pl(ecritures.length, 'réglage')} enregistré${ecritures.length > 1 ? 's' : ''}.`);
      } } },
        h('div', { class: 'fi-grille-options' }, ...champs),
        h('div', { class: 'barre-actions' }, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Enregistrer'),
          Object.keys(propres).some((k) => cles.includes(k)) ? bouton(provenance.startsWith('Valeur d’Anki') ? 'Revenir aux valeurs d’Anki' : 'Revenir aux valeurs par défaut', 'btn-tertiaire', async () => {
            try { for (const k of cles) if (Object.hasOwn(propres, k)) await ecrire('fiches.opt', portee, { k, v: null }); } catch (x) { ctx.echec?.(x); return; }
            ctx.notifier?.(`Réglages retirés (${titreF}).`, 'succes'); await options();
          }) : null),
        statut);
      const perso = cles.filter((k) => Object.hasOwn(propres, k)).length;
      if (!repliable) return h('section', { class: 'fi-bloc', 'aria-labelledby': `fi-opt-${idp}-titre` }, h('h3', { id: `fi-opt-${idp}-titre` }, brut(titreF)), aide ? h('p', { class: 'aide-courte' }, aide) : null, form);
      // Portées secondaires (familles, paquets Anki) : repliées, sauf si l'apprenant y a déjà fait un réglage.
      const d = h('details', { class: 'fi-bloc fi-bloc-repli', 'data-portee': portee }, h('summary', { id: `fi-opt-${idp}-titre` }, h('span', { class: 'fi-repli-titre' }, brut(titreF)), h('span', { class: 'fi-repli-etat' }, perso ? `${pl(perso, 'réglage personnel', 'réglages personnels')}` : provenance === 'Valeur d’Anki' ? 'valeurs d’Anki' : 'comme le réglage général')), aide ? h('p', { class: 'aide-courte' }, aide) : null, form);
      d.open = perso > 0;
      return d;
    }

    const blocs = [];
    blocs.push(h('h2', {}, 'Fiches KOTONOHA et réglages généraux'));
    blocs.push(formulaire('fiches', 'Général', ['heureDebut', 'apprendreEnAvance', 'enfouirSoeurs', 'melange', 'nouvellesJour', 'revisionsJour', 'retention', 'etapes', 'etapesReapprentissage', 'intervalleMax'], REGLAGES_DEFAUT, 'Par défaut',
      'Début du jour, apprentissage en avance, sœurs et ordre des nouvelles valent pour toutes les fiches. Les limites et la mémoire (FSRS) valent pour les fiches KOTONOHA ; chaque paquet Anki garde les siennes.', false));
    const generalEff = reglagesEffectifs(R, ['fiches']);
    for (const [k, nom] of Object.entries(FAMILLES)) {
      if (!D.natives.some((c) => c.paquet === `fiches.${k}`)) continue;
      blocs.push(formulaire(`fiches.${k}`, nom, ['nouvellesJour', 'revisionsJour', 'retention', 'etapes', 'etapesReapprentissage', 'intervalleMax'], generalEff, 'Comme le réglage général',
        'Une limite propre s’ajoute à la limite générale : la plus restrictive s’applique.'));
    }
    const ankiPaquets = paquets(D).filter((p) => p.source === 'anki' && !p.tranche); // une tranche suit les options de son paquet
    if (ankiPaquets.length) blocs.push(h('h2', {}, 'Paquets Anki'));
    for (const p of ankiPaquets) {
      const c = D.anki.find((x) => x.paquet === p.id), it = c.item;
      const limites = cartesAnki([it], { reglages: {} })[0].limites[0];
      const opt = optionsPourCarteAnki(it.version?.options ?? null, it.carte, { decalageMinutes: fuseauLocal });
      const reference = { nouvellesJour: limites.nouvelles, revisionsJour: limites.revisions, retention: Math.round(opt.fsrs.retention * 100), etapes: [...opt.etapes], etapesReapprentissage: [...opt.etapesReapprentissage], intervalleMax: opt.intervalleMax };
      const fsrs = opt.planificateur === 'fsrs';
      blocs.push(formulaire(p.id, p.nom, ['nouvellesJour', 'revisionsJour', ...(fsrs ? ['retention'] : []), 'etapes', 'etapesReapprentissage', 'intervalleMax'], reference, 'Valeur d’Anki',
        `${fsrs ? 'Planificateur FSRS, comme dans Anki.' : 'Planificateur SM-2 : FSRS était désactivé dans Anki pour ce paquet, la rétention visée ne s’applique donc pas.'} Les valeurs d’Anki viennent de l’import ; vos réglages les remplacent ici sans modifier le paquet importé.`));
    }
    corps.replaceChildren(h('div', { class: 'fi-options-corps' }, ...blocs));
  }

  // ——— Fiches difficiles (V1 : cartes difficiles) : une recherche, puis la séance personnalisée existante ———
  async function difficiles() {
    attente();
    const D = await charger(ctx); if (!vivant) return;
    const l = fichesDifficiles(D.cartes, { maintenant: ctx.maintenant(), jour: D.generaux.jour });
    const gardees = l.slice(0, PAGE);
    const etat = h('p', { role: 'status', class: 'fi-statut', id: 'fi-dif-etat' });
    const intro = h('p', {}, 'Les fiches que vous oubliez souvent : oubliées au moins quatre fois, ou de facilité très basse (150', NB, '% au plus), ou jugées très difficiles par FSRS après un oubli. Les fiches suspendues sont écartées. Une courte séance dédiée, sans changer leur planification : les réponses comptent comme d’habitude.');
    const aide = h('p', { class: 'aide-courte' }, 'Recherche équivalente dans « Parcourir » : ', h('code', {}, REQUETE_DIFFICILES), '.');
    if (!l.length) { corps.replaceChildren(h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-dif-titre' }, h('h2', { id: 'fi-dif-titre' }, 'Fiches difficiles'), intro, h('p', { id: 'fi-dif-vide' }, 'Aucune fiche difficile pour l’instant.'), aide)); return; }
    const liste = h('ul', { class: 'fi-trouves fi-difficiles' }, ...gardees.map((c) => {
      const texte = apercu(c), e = c.etat;
      const detailEtat = [`oubliée ${pl(e.oublis, 'fois', 'fois')}`, e.facilite > 0 ? `facilité ${fmt(Math.round(e.facilite * 100))}${NB}%` : null, e.memoire ? `difficulté ${pct((e.memoire.difficulte - 1) / 9)}` : null].filter(Boolean).join(' · ');
      return h('li', { class: 'fi-trouve', 'data-sujet': c.sujet }, h('p', { class: 'fi-trouve-texte', lang: /[぀-ヿ㐀-鿿]/u.test(texte) ? 'ja' : null }, brut(texte)), h('p', { class: 'fi-trouve-meta' }, brut(c.paquetNom), ` · ${nature(c)} · ${detailEtat}`));
    }));
    const go = bouton(`Réviser ${gardees.length > 1 ? `ces ${pl(gardees.length, 'fiche')}` : 'cette fiche'}`, 'btn-principal', () => {
      if (!ctx.journal.canStartActivity()) { etat.textContent = 'Des actions précédentes ne sont pas encore enregistrées : exportez-les ou réessayez depuis le bandeau.'; return; }
      lancer({ titre: `Fiches difficiles${NB}: ${pl(gardees.length, 'fiche')}`, perso: { sujets: gardees.map((c) => c.sujet) }, retour: () => difficiles() });
    });
    corps.replaceChildren(h('section', { class: 'fi-bloc', 'aria-labelledby': 'fi-dif-titre' }, h('h2', { id: 'fi-dif-titre' }, 'Fiches difficiles'), intro,
      h('p', { id: 'fi-dif-total' }, `${pl(l.length, 'fiche difficile', 'fiches difficiles')}${l.length > PAGE ? `, les ${PAGE} premières ci-dessous` : ''}.`),
      h('div', { class: 'barre-actions' }, go), etat, liste, aide));
  }

  const ouvrir = { '': tableau, jour: fileJour, paquet: pagePaquet, personnalisee, difficiles, parcourir, statistiques, options }[sousVue];
  rafraichir = () => { if (enSeance) return; if (sousVue === '') tableau(); else if (sousVue === 'jour') fileJour(); else if (sousVue === 'paquet') pagePaquet(); };
  if (!ouvrir) corps.replaceChildren(h('p', {}, 'Cette page des fiches n’existe pas. ', h('a', { class: 'lnk', href: '#/fiches' }, 'Revenir à mes paquets'), '.'));
  else ouvrir().catch((e) => { if (vivant) corps.replaceChildren(note({ type: 'erreur', texte: `Les fiches n’ont pas pu être préparées${NB}: ${e.message}.` })); });
  return { titre: 'Fiches', element: racine, fin: () => { vivant = false; enSeance?.fin(); }, maj: () => { if (vivant) rafraichir?.(); } };
}
