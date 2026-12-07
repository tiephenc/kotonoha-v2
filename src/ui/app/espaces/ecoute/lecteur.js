// KOTONOHA 2 · espace Écoute : lecteur du poste (synthèse vocale du navigateur, réplique par réplique) et état de la voix.
// Voix de synthèse seulement, sur action : aucun enregistrement n'est joué, aucune donnée n'est envoyée. Le lecteur enchaîne les
// répliques une à une (via voix.js) pour pouvoir allumer la ligne qui parle, répéter une réplique et boucler.
import { h } from '../../dom.js';
import { lire, voixJaponaise, voixJaponaises, choisirVoix, surVoix, synthese } from '../../voix.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { lirePref, reglerPref } from '../../../../app/etude.js';

const NB = ' ';
export const VITESSES = Object.freeze([['v60', 0.6], ['v75', 0.75], ['v90', 0.9], ['v100', 1], ['v115', 1.15], ['v130', 1.3]]);
export const libelleVitesse = (x) => `${String(x).replace('.', ',')}${NB}×`;
export const vitesseCourante = (journal) => { const t = lirePref(journal, 'ecoute.vitesse', 'v100'); return (VITESSES.find((v) => v[0] === t) ?? VITESSES[3])[1]; };

/** Hauteur de voix par locuteur (une seule voix japonaise suffit) : on distingue les personnages par la hauteur. */
export function hauteurs(lignes) {
  const ordre = [...new Set(lignes.map((l) => l.loc))];
  return (loc) => [0.85, 1.2, 1][ordre.indexOf(loc) % 3];
}
export const nomLocuteur = (loc) => (loc === 'F' ? 'Femme' : loc === 'M' ? 'Homme' : loc);

/** État de la voix : { actif (réglage), voix (japonaise ou null), possible }. */
export const etatVoix = (journal) => { const actif = lirePref(journal, 'voix.active', true) !== false, voix = voixJaponaise(); return { actif, voix, possible: actif && !!voix, existe: !!synthese() }; };

/** Phrase d'état de la voix, honnête. */
export function phraseVoix(e) {
  if (!e.actif) return 'La synthèse vocale est désactivée dans les réglages : aucune lecture n’est proposée. Le texte reste lisible.';
  if (!e.existe) return 'Ce navigateur n’offre pas la synthèse vocale : l’écoute est indisponible ici. Le texte reste lisible.';
  if (!e.voix) return 'Aucune voix japonaise n’est installée sur cet appareil : l’écoute est indisponible pour l’instant. Le texte reste lisible ; l’aide ci-dessous explique comment ajouter une voix.';
  return `Voix japonaise disponible : ${e.voix.name || 'voix du système'}. C’est une voix de synthèse, pas un enregistrement : l’intonation peut être imparfaite.`;
}

/** Aide pour installer une voix japonaise. */
export const aideInstallation = () => h('details', { class: 'ec-aide-voix' }, h('summary', {}, 'Ajouter une voix japonaise'),
  h('ul', {},
    h('li', {}, 'Windows : Paramètres, Heure et langue, Voix, Ajouter des voix, japonais.'),
    h('li', {}, 'macOS : Réglages Système, Accessibilité, Contenu énoncé, Voix du système, Gérer les voix, japonais.'),
    h('li', {}, 'Android : Paramètres, Accessibilité, Synthèse vocale, moteur Google, Installer les données vocales, japonais.'),
    h('li', {}, 'iPhone et iPad : Réglages, Accessibilité, Contenu énoncé, Voix, japonais.'),
    h('li', {}, 'Rechargez ensuite la page.')));

/**
 * Bandeau d'état de la voix : texte vivant, aide d'installation si besoin, mise à jour quand les voix se chargent.
 * @returns {{element: HTMLElement, maj: () => void, fin: () => void}}
 */
export function bandeauVoix(ctx) {
  const phrase = h('p', { class: 'ec-voix-etat', role: 'status' });
  const aide = aideInstallation();
  // Choix de la voix japonaise (V1 : renderVoiceSel) : seulement s'il y en a plusieurs ; mémorisé sur cet appareil.
  const choix = h('select', { id: 'ec-choix-voix', class: 'fld-input ec-choix-voix' });
  const champVoix = h('div', { class: 'fld ec-voix-choix' }, h('label', { class: 'fld-label', for: 'ec-choix-voix' }, 'Voix de synthèse'), choix);
  choix.addEventListener('change', () => { choisirVoix(choix.value); maj(); ctx.notifier?.(`Voix choisie${NB}: ${choix.value}.`, 'succes'); });
  const element = h('div', { class: 'ec-voix' }, phrase, champVoix, aide);
  const maj = () => {
    const e = etatVoix(ctx.journal); phrase.textContent = phraseVoix(e).replace(/ ([:;?!])/g, `${NB}$1`); aide.hidden = e.possible || !e.actif; element.dataset.voix = e.possible ? 'oui' : 'non';
    const toutes = voixJaponaises(), courante = voixJaponaise();
    champVoix.hidden = toutes.length < 2;
    choix.replaceChildren(...toutes.map((v) => { const o = h('option', { value: v.name }, v.name); if (courante && v.name === courante.name) o.selected = true; return o; }));
  };
  maj();
  const off = surVoix(maj);
  return { element, maj, fin: off };
}

/** Choix de la vitesse : groupe de boutons radio mémorisé dans le journal (préférence `ecoute.vitesse`). */
export function choixVitesse(ctx, id, surChangement = () => {}) {
  const groupe = h('fieldset', { class: 'ec-vitesse' }, h('legend', {}, 'Vitesse de la voix'));
  const radios = VITESSES.map(([t, x]) => {
    const input = h('input', { type: 'radio', name: `${id}-vitesse`, id: `${id}-${t}`, value: t, class: 'ec-radio' });
    input.checked = vitesseCourante(ctx.journal) === x;
    input.addEventListener('change', async () => {
      if (!input.checked) return;
      try { const r = await reglerPref(ctx.journal, 'ecoute.vitesse', t); ctx.confirmer?.(r, `Vitesse : ${libelleVitesse(x)}.`); surChangement(x); } catch (e) { input.checked = false; radios.find((i) => i.value === lirePref(ctx.journal, 'ecoute.vitesse', 'v100')).checked = true; ctx.echec?.(e); }
    });
    groupe.append(h('label', { class: 'ec-plaque', for: input.id }, input, h('span', {}, libelleVitesse(x))));
    return input;
  });
  return groupe;
}

/**
 * Lecteur de répliques. `jouer(plan)` : plan = suite d'indices de lignes à dire dans l'ordre ; `boucle` recommence à la fin.
 * @param {{lignes: {loc: string, texte: string}[], vitesse: () => number, surLigne?: (k: number) => void, surFin?: () => void, surErreur?: () => void}} o
 */
export function creerLecteur({ lignes, vitesse, surLigne = () => {}, surFin = () => {}, surErreur = () => {} }) {
  const hauteur = hauteurs(lignes);
  const phrases = lignes.map((l) => ({ texte: sansFurigana(l.texte), loc: l.loc, hauteur: hauteur(l.loc) }));
  let arret = null, jeton = 0, enCours = false;
  const arreter = () => { jeton++; if (arret) { try { arret(); } catch { /* voix déjà arrêtée */ } arret = null; } if (enCours) { enCours = false; surLigne(-1); } };
  function jouer(plan, { boucle = false } = {}) {
    arreter();
    if (!plan.length) return;
    const mon = ++jeton; enCours = true;
    let i = 0;
    const suite = () => {
      if (mon !== jeton) return;
      if (i >= plan.length) { if (boucle) i = 0; else { enCours = false; arret = null; surLigne(-1); surFin(); return; } }
      const k = plan[i++];
      surLigne(k);
      arret = lire([phrases[k]], { vitesse: vitesse(), fin: () => { if (mon === jeton) { arret = null; suite(); } }, erreur: () => { if (mon === jeton) { enCours = false; arret = null; surLigne(-1); surErreur(); } } });
    };
    suite();
  }
  return { jouer, arreter, get enCours() { return enCours; }, phrases };
}
