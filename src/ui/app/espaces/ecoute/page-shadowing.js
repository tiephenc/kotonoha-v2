// KOTONOHA 2 · espace Écoute, mode « Shadowing » : pour chaque réplique, la voix du poste la dit, puis vient un temps de répétition
// minuté où l'apprenant la redit à voix haute en imitant le rythme. Enregistrement du micro facultatif : les prises restent en
// mémoire dans cet onglet (jamais écrites ni envoyées) et disparaissent en quittant la page. En fin de série, l'apprenant note
// lui-même l'exercice (fluide / à refaire) ; cette note est écrite au journal comme une réponse d'entraînement.
import { h, jaFurigana } from '../../dom.js';
import { bouton, caseACocher } from '../../composants-app.js';
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { creerLecteur, choixVitesse, vitesseCourante, etatVoix, nomLocuteur } from './lecteur.js';
import { dureeRepetition } from './ecoutes.js';
import { creerEnregistreur, microDisponible } from './enregistreur.js';
import { noter, idShadowing } from './commun.js';

const TEMPS = Object.freeze([['court', 'Court', 0.7], ['normal', 'Normal', 1], ['long', 'Long', 1.6]]);
const facteur = (journal) => (TEMPS.find((t) => t[0] === lirePref(journal, 'ecoute.repet', 'normal')) ?? TEMPS[1])[2];

/** @param {{ctx: any, e: any, voix: any}} env */
export function pageShadowing({ ctx, e, voix }) {
  const enr = creerEnregistreur();
  const statut = h('p', { class: 'ec-statut', role: 'status', id: 'ec-sh-statut' }, 'Prêt. Le shadowing alterne écoute et répétition, réplique par réplique.');
  const phase = h('p', { class: 'ec-sh-phase', 'aria-hidden': 'true' });
  const compteur = h('p', { class: 'ec-sh-compte' });
  const texte = h('p', { class: 'ec-sh-texte', hidden: true });
  const minuteur = h('progress', { class: 'ec-minuteur', max: '100', value: '0', 'aria-label': 'Temps de répétition écoulé', hidden: true });
  const prises = h('div', { class: 'ec-prises' });
  const bilan = h('div', { class: 'ec-bilan', hidden: true });
  let actif = false, tempsId = null, k = -1, afficherTexte = false, avecMicro = false, passer = null, debutSerie = 0;

  const lecteur = creerLecteur({ lignes: e.lignes, vitesse: () => vitesseCourante(ctx.journal), surFin: () => { if (actif) repetition(k); },
    surErreur: () => { statut.textContent = 'La lecture a échoué : la voix du navigateur n’a pas répondu.'; arreter(); } });

  const cTexte = caseACocher('ec-sh-texte', 'Afficher le texte de la réplique en cours', false, (v) => { afficherTexte = v; majTexte(); });
  const cMicro = microDisponible() ? caseACocher('ec-sh-micro', 'Enregistrer ma voix (reste dans cet onglet, jamais envoyée)', false, (v) => { avecMicro = v; }) : null;
  const groupeTemps = h('fieldset', { class: 'ec-vitesse' }, h('legend', {}, 'Temps de répétition'));
  TEMPS.forEach(([t, nom]) => {
    const input = h('input', { type: 'radio', name: 'ec-sh-temps', id: `ec-sh-${t}`, value: t, class: 'ec-radio' });
    input.checked = lirePref(ctx.journal, 'ecoute.repet', 'normal') === t;
    input.addEventListener('change', async () => { if (input.checked) { try { const r = await reglerPref(ctx.journal, 'ecoute.repet', t); ctx.confirmer?.(r, `Temps de répétition : ${nom.toLowerCase()}.`); } catch (err) { ctx.echec(err); } } });
    groupeTemps.append(h('label', { class: 'ec-plaque', for: input.id }, input, h('span', {}, nom)));
  });

  function majTexte() {
    texte.hidden = !(afficherTexte && k >= 0);
    if (k >= 0) { texte.replaceChildren(jaFurigana(e.lignes[k].texte)); }
  }
  function nettoyerMinuteur() { if (tempsId) { clearInterval(tempsId); tempsId = null; } passer = null; minuteur.hidden = true; }

  async function arreter(message) {
    if (!actif && !tempsId) return;
    actif = false; lecteur.arreter(); nettoyerMinuteur(); await enr.fin();
    k = -1; phase.textContent = ''; compteur.textContent = ''; majTexte();
    if (message) statut.textContent = message;
    demarrer.textContent = 'Recommencer le shadowing'; stop.hidden = true; passerBtn.hidden = true;
    montrerPrises();
  }

  function repetition(i) {
    if (!actif) return;
    const duree = dureeRepetition(e.lignes[i].texte, facteur(ctx.journal));
    phase.textContent = 'À vous : répétez à voix haute';
    statut.textContent = `Réplique ${i + 1} sur ${e.lignes.length} : à vous de répéter.`;
    minuteur.hidden = false; minuteur.value = 0; passerBtn.hidden = false;
    if (avecMicro && enr.actif) enr.debut(i);
    const t0 = performance.now();
    const fini = async () => { nettoyerMinuteur(); await enr.fin(); if (actif) suivante(i + 1); };
    passer = fini;
    tempsId = setInterval(() => { const p = Math.min(100, ((performance.now() - t0) / duree) * 100); minuteur.value = p; if (p >= 100) { const f = fini; clearInterval(tempsId); tempsId = null; f(); } }, 100);
  }

  function suivante(i) {
    if (!actif) return;
    if (i >= e.lignes.length) { terminer(); return; }
    k = i; majTexte();
    compteur.textContent = `Réplique ${i + 1} sur ${e.lignes.length} · ${nomLocuteur(e.lignes[i].loc)}`;
    phase.textContent = 'J’écoute';
    statut.textContent = `Réplique ${i + 1} sur ${e.lignes.length} : écoutez.`;
    minuteur.hidden = true; passerBtn.hidden = true;
    lecteur.jouer([i]); // la fin de la lecture lance la répétition (surFin du lecteur)
  }

  function terminer() {
    actif = false; nettoyerMinuteur(); lecteur.arreter();
    k = -1; phase.textContent = ''; compteur.textContent = ''; majTexte();
    statut.textContent = 'Shadowing terminé. Notez-le pour garder une trace de votre entraînement.';
    demarrer.textContent = 'Recommencer le shadowing'; stop.hidden = true; passerBtn.hidden = true;
    montrerPrises();
    const note1 = async (ok) => { const bon = await noter(ctx, idShadowing(e), ok, Math.round(performance.now() - debutSerie)); if (bon) { bilan.replaceChildren(h('p', { role: 'status' }, ok ? 'Noté : c’était fluide. Bien joué ; passez à la dictée pour fixer ce que vous avez entendu.' : 'Noté : à refaire. Recommencez à vitesse plus lente quand vous voulez.')); } };
    bilan.hidden = false;
    bilan.replaceChildren(h('p', {}, 'Comment s’est passée la répétition ?'),
      h('div', { class: 'barre-actions' }, bouton('C’était fluide', 'btn-principal', async () => note1(true)), bouton('À refaire', 'btn-secondaire', async () => note1(false))));
    enr.fin();
  }

  function montrerPrises() {
    prises.replaceChildren();
    if (!enr.prises.size) return;
    const liste = h('ul', { class: 'ec-prises-liste' });
    [...enr.prises.keys()].sort((a, b) => a - b).forEach((i) => {
      const audio = h('audio', { controls: true, src: enr.prises.get(i), 'aria-label': `Ma voix, réplique ${i + 1}` });
      liste.append(h('li', {}, h('span', {}, `Réplique ${i + 1}`), audio));
    });
    prises.append(h('h3', {}, 'Mes prises'), h('p', { class: 'aide-courte' }, 'Ces enregistrements restent dans cet onglet, en mémoire. Ils ne sont ni sauvegardés ni envoyés, et disparaissent quand vous quittez la page.'), liste);
  }

  const demarrer = bouton('Démarrer le shadowing', 'btn-principal', async () => {
    const v = etatVoix(ctx.journal);
    if (!v.possible) { statut.textContent = v.actif ? 'Shadowing indisponible : aucune voix japonaise n’est utilisable ici (voir l’aide plus bas).' : 'La synthèse vocale est désactivée dans les réglages.'; return; }
    if (actif) return;
    prises.replaceChildren(); bilan.hidden = true; enr.liberer();
    if (avecMicro) { const ok = await enr.demander(); if (!ok) { statut.textContent = 'Le micro n’est pas disponible ou a été refusé : le shadowing continue sans enregistrement.'; } }
    actif = true; debutSerie = performance.now(); stop.hidden = false;
    demarrer.textContent = 'Shadowing en cours';
    suivante(0);
  });
  const stop = bouton('Arrêter', 'btn-secondaire', async () => { await arreter('Shadowing arrêté.'); });
  stop.hidden = true;
  const passerBtn = bouton('Passer la répétition', 'btn-discret', async () => { if (passer) await passer(); });
  passerBtn.hidden = true;

  const poste = h('section', { class: 'ec-poste', 'aria-labelledby': 'ec-sh-t' },
    h('h2', { id: 'ec-sh-t' }, 'Shadowing'),
    h('p', { class: 'chapeau' }, 'Écoutez une réplique, puis redites-la tout de suite à voix haute, en imitant le rythme et l’intonation. Le temps de répétition est minuté ; vous pouvez le passer à tout moment.'),
    h('div', { class: 'ec-poste-corps' },
      choixVitesse(ctx, 'ec-shv'), groupeTemps,
      h('div', { class: 'ec-options' }, cTexte.element, cMicro?.element),
      h('div', { class: 'barre-actions' }, demarrer, stop, passerBtn),
      statut, voix.element));
  const scene = h('section', { class: 'ec-sh-scene', 'aria-label': 'Réplique en cours' }, compteur, phase, texte, minuteur);
  return { noeuds: [poste, scene, bilan, prises], fin: () => { actif = false; nettoyerMinuteur(); lecteur.arreter(); enr.liberer(); }, maj: () => {} };
}
