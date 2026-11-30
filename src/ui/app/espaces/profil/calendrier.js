// KOTONOHA 2 · espace Calendrier (#/calendrier) : le koyomi, calendrier mural de papier. Vue du mois et de la semaine, historique
// des séances (séances et réponses par jour), planification (documents `seance` et `repos` : séance prévue, séance déplacée,
// jour de repos, pause sur plusieurs jours), date d'examen visée et rythme jusqu'à l'examen, périodes de travail et de pause.
// Jamais culpabilisant : un jour non fait ne se rattrape pas, il n'y a ni retard ni rouge d'alarme.
import { h } from '../../dom.js';
import { lien } from '../../composants-app.js';
import { lirePref } from '../../../../app/etude.js';
import { jourLocal } from '../../../../core/revision.js';
import { reglagesSeance, DUREES, JOURS } from '../../../../core/seance.js';
import { entete, remplir, chargement, erreur, carteConflit, jourComplet, jourLong, jourCourt, jourAbrege, moisAnnee, MOIS_KANJI, duree, pluriel, nomJour } from './commun.js';
import { mesures, activiteDuJour, joursActifs, grilleMois, semaineDe, decomposer, moisDecale, numeroDe, isoDe, indexerPlan, planDuJour, etatDuJour, ETATS_JOUR, estFaite, periodes, rythmeExamen, joursDepuisActivite, SEUIL_FAITE } from './calculs.js';

const GLYPHES = Object.freeze({ faite: '●', bonus: '+', prevue: '○', nonfaite: '–', reportee: '↷', repos: '≈', pause: '▤', libre: '' });
const ORDRE_LEGENDE = ['faite', 'bonus', 'prevue', 'nonfaite', 'reportee', 'repos', 'pause'];

export function vue(ctx) {
  const { journal } = ctx;
  const racine = h('div', { class: 'vue vue-calendrier esp-perso' });
  const zoneHaut = h('div', { class: 'cal-haut' }, chargement('Ouverture du calendrier…'));
  const koyomi = h('section', { class: 'koyomi', 'aria-labelledby': 'cal-titre' });
  const zoneJour = h('section', { class: 'cal-jour carte', 'aria-labelledby': 'cal-jour-titre', 'aria-live': 'polite' });
  const zoneBas = h('div', { class: 'cal-bas' });
  racine.append(entete('calendrier', { titre: 'Calendrier', kanji: '暦', chapeau: 'Un repère, pas une contrainte : prévoyez vos jours d’étude, reportez une séance, posez une pause. Un jour sans séance ne se rattrape pas et ne compte pas contre vous.' }), zoneHaut, koyomi, zoneJour, zoneBas);

  const aujourdhui = () => jourLocal(ctx.maintenant());
  const etat = { mode: typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches ? 'semaine' : 'mois', ref: aujourdhui(), choisi: aujourdhui(), docs: null };
  let actif = true;

  async function charger() {
    try {
      const [seance, repos, seanceC, reposC] = await Promise.all([ctx.docs.lister('seance'), ctx.docs.lister('repos'), ctx.docs.lister('seance', { corbeille: true }), ctx.docs.lister('repos', { corbeille: true })]);
      etat.docs = { seance, repos, corbeille: [...seanceC, ...reposC] };
      if (actif) dessiner();
    } catch (e) {
      if (actif) zoneHaut.replaceChildren(erreur(`Le calendrier n’a pas pu être lu : ${e.message}. Rien n’a été modifié.`, charger));
    }
  }
  const agir = async (fn, message) => { try { const r = await fn(); if (message) ctx.confirmer(r ?? { saved: true }, message); } catch (e) { ctx.echec(e); } await charger(); };

  function dessiner() {
    const jour = aujourdhui();
    const reglages = reglagesSeance((s, d) => lirePref(journal, s, d)).repos;
    const m = mesures(journal.ops), actifs = joursActifs(m);
    const plan = indexerPlan(etat.docs.seance, etat.docs.repos);
    const exam = numeroDe(lirePref(journal, 'profil.examen', null));
    const premiers = [...m.reponses.slice(0, 1).map((r) => r.jour), ...m.sessions.slice(-1).map((s) => s.jour), ...etat.docs.seance.map((d) => Math.floor((d.cree ?? 0) / 864e5)).filter((x) => x > 0)];
    const depuis = premiers.length ? Math.min(...premiers) : jour;
    const activite = (j) => activiteDuJour(m, j);
    const etatDe = (j) => etatDuJour(j, { plan, reposSemaine: reglages, activite: activite(j), aujourdhui: jour, depuis });
    const comptes = {};

    // ——— Haut : bon retour, rythme vers l'examen, temps et régularité ———
    const reposTous = new Set([...plan.repos.keys(), ...plan.pauses.keys()]);
    const rythme = rythmeExamen({ aujourdhui: jour, examen: exam, reposSemaine: reglages, repos: reposTous, actifs });
    const depuisDernier = joursDepuisActivite(actifs, jour);
    const retour = depuisDernier !== null && depuisDernier >= 7 && !actifs.has(jour) ? h('section', { class: 'carte cal-retour', 'aria-labelledby': 'cal-retour' }, h('h2', { id: 'cal-retour' }, 'Bon retour'),
      h('p', {}, `Votre dernière séance date d’il y a ${depuisDernier} jours. Pour reprendre en douceur : quelques révisions, puis la relecture de la dernière leçon ouverte. Rien n’est perdu : les intervalles de révision s’adaptent.`),
      h('p', {}, lien('#/revision', 'Réviser un peu', 'btn btn-principal'), ' ', lien('#/parcours', 'Revoir le parcours', 'btn btn-secondaire'))) : null;
    const rythmeTexte = !rythme.defini ? h('p', {}, 'Aucune date d’examen choisie : rien ne presse. ', lien('#/profil', 'Choisir une date dans le Profil'), ' si vous en avez une en tête.')
      : rythme.passe ? h('p', {}, 'La date d’examen choisie est passée. ', lien('#/profil', 'Choisir une nouvelle date'), ' si vous préparez une autre session.')
        : h('p', {}, `Examen visé : ${jourLong(exam)}. Il reste ${pluriel(rythme.jours, 'jour')} (${pluriel(rythme.semaines, 'semaine')} entière${rythme.semaines > 1 ? 's' : ''}), dont ${pluriel(rythme.joursEtude, 'jour')} d’étude selon vos jours de repos et vos pauses.`);
    const min = (n) => m.sessions.filter((s) => s.jour > jour - n && s.jour <= jour).reduce((s, x) => s + x.active, 0) / 60000;
    let prevues30 = 0, faites30 = 0, etude30 = 0;
    for (let j = jour - 29; j <= jour; j++) { const e = etatDe(j); if (estFaite(activite(j))) etude30++; if (e === 'faite' || e === 'nonfaite') { prevues30++; if (e === 'faite') faites30++; } }
    const stats = h('dl', { class: 'pf-faits' }, h('dt', {}, 'Temps actif, 7 jours'), h('dd', {}, m.sessions.length ? duree(min(7)) : 'pas encore mesuré'), h('dt', {}, 'Temps actif, 30 jours'), h('dd', {}, m.sessions.length ? duree(min(30)) : 'pas encore mesuré'),
      h('dt', {}, 'Jours d’étude sur 30'), h('dd', {}, `${etude30}`), h('dt', {}, 'Séances prévues faites, 30 jours'), h('dd', {}, prevues30 ? `${faites30} sur ${prevues30}` : '—'),
      h('dt', {}, 'Rythme des 4 dernières semaines'), h('dd', {}, `${String(rythme.parSemaine).replace('.', ',')} jour${rythme.parSemaine >= 2 ? 's' : ''} d’étude par semaine`));
    remplir(zoneHaut, retour, h('div', { class: 'cal-haut-grille' },
      h('section', { class: 'carte', 'aria-labelledby': 'cal-rythme' }, h('h2', { id: 'cal-rythme' }, 'Rythme jusqu’à l’examen'), rythmeTexte),
      h('section', { class: 'carte', 'aria-labelledby': 'cal-stats' }, h('h2', { id: 'cal-stats' }, 'Temps et régularité'), stats,
        h('p', { class: 'aide-courte' }, `Un jour compte comme « fait » à partir de ${SEUIL_FAITE.minutes} minutes actives ou ${SEUIL_FAITE.reponses} réponses.`))));

    // ——— Koyomi : mois ou semaine ———
    const cible = decomposer(etat.ref);
    const titreTexte = etat.mode === 'mois' ? moisAnnee(cible.annee, cible.mois) : `Semaine du ${jourCourt(semaineDe(etat.ref)[0])} au ${jourCourt(semaineDe(etat.ref)[6])}`;
    const decaler = (d) => { if (etat.mode === 'mois') { const x = moisDecale(cible.annee, cible.mois, d); etat.ref = Date.UTC(x.annee, x.mois, 1) / 864e5; } else etat.ref += 7 * d; dessiner(); focaliser('cal-titre'); };
    const bouton = (texte, label, run, extra = {}) => h('button', { type: 'button', class: 'btn btn-secondaire cal-nav', 'aria-label': label, on: { click: run }, ...extra }, texte);
    const jourBouton = (j, dansMois = true) => {
      const e = etatDe(j), a = activite(j), pl = planDuJour(j, plan);
      comptes[e] = (comptes[e] ?? 0) + (dansMois ? 1 : 0);
      const parts = [jourComplet(j), ETATS_JOUR[e]];
      if (a.minutes) parts.push(`${a.minutes} minutes actives`);
      if (a.reponses) parts.push(`${pluriel(a.reponses, 'réponse')}`);
      if (pl.seances.length && e !== 'faite') parts.push(`séance de ${pl.seances[0].data.minutes ?? '?'} minutes`);
      if (exam === j) parts.push('examen visé');
      const b = h('button', { type: 'button', class: `jour etat-${e}${dansMois ? '' : ' hors-mois'}${exam === j ? ' jour-examen' : ''}${etat.choisi === j ? ' jour-choisi' : ''}`, 'aria-label': parts.join(', '), 'aria-pressed': etat.choisi === j ? 'true' : 'false', 'aria-current': j === jour ? 'date' : false,
        dataset: { jour: isoDe(j) }, on: { click: () => { etat.choisi = j; dessiner(); focaliser(`jour-${isoDe(j)}`, true); } } },
      h('span', { class: 'jour-num', 'aria-hidden': 'true' }, String(decomposer(j).jour)),
      h('span', { class: 'jour-marque', 'aria-hidden': 'true' }, GLYPHES[e], exam === j ? ' ★' : ''),
      a.minutes ? h('span', { class: 'jour-min', 'aria-hidden': 'true' }, `${a.minutes} min`) : null);
      b.id = `jour-${isoDe(j)}`;
      return b;
    };
    let grille;
    if (etat.mode === 'mois') {
      const sem = grilleMois(cible.annee, cible.mois);
      grille = h('table', { class: 'koyomi-grille' }, h('caption', { class: 'sr-seul' }, `Jours de ${moisAnnee(cible.annee, cible.mois)}`),
        h('thead', {}, h('tr', {}, semaineDe(sem[0][0]).map((j) => h('th', { scope: 'col', abbr: nomJour(j) }, jourAbrege(j))))),
        h('tbody', {}, sem.map((s) => h('tr', {}, s.map((j) => h('td', {}, jourBouton(j, decomposer(j).mois === cible.mois)))))));
    } else {
      grille = h('ul', { class: 'koyomi-semaine' }, semaineDe(etat.ref).map((j) => {
        const e = etatDe(j), a = activite(j);
        return h('li', {}, jourBouton(j), h('div', { class: 'semaine-texte' }, h('strong', {}, jourComplet(j)), h('span', {}, ` : ${ETATS_JOUR[e]}`), a.minutes || a.reponses ? h('span', { class: 'aide-courte' }, ` · ${a.minutes ? `${a.minutes} min actives` : ''}${a.minutes && a.reponses ? ', ' : ''}${a.reponses ? pluriel(a.reponses, 'réponse') : ''}`) : null, exam === j ? h('span', { class: 'marque-examen' }, ' · examen visé') : null));
      }));
    }
    const legende = h('ul', { class: 'legende' }, ORDRE_LEGENDE.map((e) => h('li', {}, h('span', { class: `leg-marque etat-${e}`, 'aria-hidden': 'true' }, GLYPHES[e]), `${ETATS_JOUR[e]}${comptes[e] ? ` · ${comptes[e]}` : ''}`)), exam !== null ? h('li', {}, h('span', { class: 'leg-marque', 'aria-hidden': 'true' }, '★'), 'Examen visé') : null);
    remplir(koyomi, h('div', { class: 'koyomi-cordon', 'aria-hidden': 'true' }),
      h('div', { class: 'koyomi-planche' }, h('span', { class: 'koyomi-kanji', lang: 'ja', 'aria-hidden': 'true' }, MOIS_KANJI[cible.mois]),
        h('h2', { id: 'cal-titre', tabindex: '-1' }, titreTexte)),
      h('div', { class: 'koyomi-barre' }, bouton('‹', etat.mode === 'mois' ? 'Mois précédent' : 'Semaine précédente', () => decaler(-1)), bouton('Aujourd’hui', 'Revenir à aujourd’hui', () => { etat.ref = jour; etat.choisi = jour; dessiner(); }), bouton('›', etat.mode === 'mois' ? 'Mois suivant' : 'Semaine suivante', () => decaler(1)),
        h('div', { class: 'cal-modes', role: 'group', 'aria-label': 'Affichage' }, ['mois', 'semaine'].map((x) => h('button', { type: 'button', class: 'btn btn-secondaire cal-mode', 'aria-pressed': etat.mode === x ? 'true' : 'false', on: { click: () => { etat.mode = x; dessiner(); } } }, x === 'mois' ? 'Mois' : 'Semaine')))),
      h('div', { class: 'koyomi-feuille' }, grille, legende));

    // ——— Détail du jour ———
    dessinerJour(etat.choisi, { m, plan, etatDe, activite, exam, jour });

    // ——— Bas : périodes, jours habituels, pauses ———
    const de = jour - 83, per = periodes(actifs, { de, a: jour });
    const ruban = h('div', { class: 'ruban', 'aria-hidden': 'true' }, Array.from({ length: 84 }, (_, i) => { const j = de + i; return h('span', { class: `ruban-jour${actifs.has(j) ? ' travail' : plan.pauses.has(j) ? ' pause' : ''}` }); }));
    const periodesTexte = per.length ? h('ul', { class: 'periodes' }, per.map((p) => h('li', {}, h('strong', {}, p.type === 'travail' ? 'Travail' : 'Pause'), ` du ${jourCourt(p.de)} au ${jourCourt(p.a)}`, p.type === 'travail' ? ` : ${pluriel(p.jours, 'jour')} avec une activité` : ` : ${pluriel(p.a - p.de + 1, 'jour')} sans séance, c’est normal`))) : h('p', {}, 'Aucune période à montrer : elles se dessinent à partir de votre activité.');
    const pauses = [...new Map([...plan.pauses.values()].map((d) => [d.id, d])).values()].sort((a, b) => (a.data.jour < b.data.jour ? -1 : 1));
    const jourPause = h('input', { id: 'cal-pause-de', type: 'date', class: 'champ-date', required: true }), finPause = h('input', { id: 'cal-pause-fin', type: 'date', class: 'champ-date', required: true }), nomPause = h('input', { id: 'cal-pause-nom', type: 'text', class: 'champ-texte', maxlength: 40, placeholder: 'Nom (facultatif)' });
    const formPause = h('form', { class: 'cal-pause-form', novalidate: true, on: { submit: (ev) => {
      ev.preventDefault();
      const a = numeroDe(jourPause.value), b = numeroDe(finPause.value);
      if (a === null || b === null || b < a) { ctx.signaler('La fin de la pause doit venir après son début.'); return; }
      agir(() => ctx.docs.creer('repos', { jour: jourPause.value, fin: finPause.value, label: nomPause.value.trim().slice(0, 40) }), 'Pause ajoutée.');
    } } }, h('div', { class: 'champ' }, h('label', { for: 'cal-pause-de' }, 'Du'), jourPause), h('div', { class: 'champ' }, h('label', { for: 'cal-pause-fin' }, 'Au'), finPause), h('div', { class: 'champ' }, h('label', { for: 'cal-pause-nom' }, 'Nom'), nomPause), h('button', { type: 'submit', class: 'btn btn-secondaire' }, 'Ajouter la pause'));
    remplir(zoneBas, 
      h('section', { class: 'carte', 'aria-labelledby': 'cal-periodes' }, h('h2', { id: 'cal-periodes' }, 'Périodes de travail et de pause'), ruban, h('p', { class: 'aide-courte' }, 'Les 12 dernières semaines, un trait par jour : plein = activité, hachuré = pause déclarée. Une pause commence après trois jours sans activité.'), periodesTexte),
      h('section', { class: 'carte', 'aria-labelledby': 'cal-habitude' }, h('h2', { id: 'cal-habitude' }, 'Jours d’étude habituels'),
        h('p', {}, reglages.length ? `Jours de repos habituels : ${reglages.map((x) => JOURS[x]).join(', ')}.` : 'Aucun jour de repos habituel : tous les jours sont des jours d’étude possibles.'), h('p', {}, lien('#/reglages', 'Régler la séance quotidienne et les jours de repos'), '.')),
      h('section', { class: 'carte', 'aria-labelledby': 'cal-pauses' }, h('h2', { id: 'cal-pauses' }, 'Pauses'), h('p', { class: 'aide-courte' }, 'Vacances, examens, période chargée : les jours de pause ne sont pas prévus.'),
        pauses.length ? h('ul', { class: 'pf-liste' }, pauses.map((d) => h('li', {}, h('span', {}, `${d.data.label || 'Pause'} · du ${jourCourt(numeroDe(d.data.jour))} au ${jourCourt(numeroDe(d.data.fin))}`), h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', 'aria-label': `Retirer la pause ${d.data.label || ''} du ${d.data.jour}`, on: { click: () => agir(() => ctx.docs.corbeille(d.id), 'Pause retirée.') } }, 'Retirer')))) : h('p', {}, 'Aucune pause.'), formPause));
    if (etat.docs.corbeille.length) zoneBas.append(h('details', { class: 'carte cal-corbeille' }, h('summary', {}, `Éléments retirés (${etat.docs.corbeille.length})`), h('ul', { class: 'pf-liste' }, etat.docs.corbeille.map((d) => h('li', {}, h('span', {}, `${d.type === 'seance' ? 'Séance' : d.data.fin ? 'Pause' : 'Repos'} du ${d.data.jour ? jourCourt(numeroDe(d.data.jour) ?? 0) : '?'}`), h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', on: { click: () => agir(() => ctx.docs.restaurer(d.id), 'Élément restauré.') } }, 'Restaurer'))))));
  }

  function focaliser(id, bouton) { const el = document.getElementById(id); if (el && (bouton || el.tagName === 'H2')) el.focus({ preventScroll: !!bouton }); }

  function dessinerJour(j, { m, plan, etatDe, activite, exam }) {
    const e = etatDe(j), a = activite(j), pl = planDuJour(j, plan), iso = isoDe(j);
    const enfants = [h('h2', { id: 'cal-jour-titre' }, jourComplet(j)), h('p', { class: 'cal-jour-etat' }, h('strong', {}, ETATS_JOUR[e]), exam === j ? ' · examen visé' : '')];
    // conflits sur les documents de ce jour
    for (const d of [...pl.seances, ...(pl.repos ? [pl.repos] : []), ...(pl.pause ? [pl.pause] : [])]) {
      if (!d.conflits.length) continue;
      enfants.push(carteConflit({ doc: d, titre: d.type === 'seance' ? 'séance prévue' : 'repos', decrire: (x) => h('p', {}, `${x.fin ? 'Pause' : d.type === 'seance' ? `Séance${x.minutes ? ` de ${x.minutes} min` : ''}` : 'Repos'} le ${x.jour ? jourCourt(numeroDe(x.jour) ?? 0) : '?'}${x.fin ? ` au ${jourCourt(numeroDe(x.fin) ?? 0)}` : ''}`), choisir: (x) => agir(() => ctx.docs.resoudre(d.id, x), 'Version gardée.') }));
    }
    // historique du jour
    const hist = h('div', { class: 'cal-hist' }, h('h3', {}, 'Ce jour-là'),
      a.sessions.length || a.reponses ? h('ul', {}, a.sessions.map((s) => h('li', {}, `Séance de ${duree(s.active / 60000)} actives, ${new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(s.start))}.`)), a.reponses ? h('li', {}, `${pluriel(a.reponses, 'réponse')}, dont ${a.justes} juste${a.justes > 1 ? 's' : ''}.`) : null) : h('p', {}, j > aujourdhui() ? 'Ce jour n’est pas encore venu.' : 'Aucune activité enregistrée ce jour-là.'));
    enfants.push(hist);
    // planification
    const actions = h('div', { class: 'cal-actions' }, h('h3', {}, 'Planifier'));
    const minutes = h('select', { id: 'cal-minutes', class: 'champ-select' }, DUREES.map((d) => h('option', { value: d, selected: d === 20 }, `${d} min`)));
    if (!pl.seances.length) actions.append(h('div', { class: 'champ-rang' }, h('label', { for: 'cal-minutes', class: 'sr-seul' }, 'Durée de la séance'), minutes,
      h('button', { type: 'button', class: 'btn btn-principal', on: { click: () => agir(() => ctx.docs.creer('seance', { jour: iso, minutes: Number(minutes.value) }), 'Séance planifiée.') } }, 'Planifier une séance ce jour')));
    for (const d of pl.seances) {
      const dest = h('input', { type: 'date', class: 'champ-date', id: `cal-dep-${d.id.slice(-6)}`, value: iso });
      actions.append(h('div', { class: 'cal-seance' }, h('p', {}, `Séance prévue${d.data.minutes ? ` : ${d.data.minutes} min` : ''}${d.data.depuis ? `, reportée depuis le ${jourCourt(numeroDe(d.data.depuis) ?? 0)}` : ''}.`),
        h('div', { class: 'champ-rang' }, h('label', { for: dest.id, class: 'sr-seul' }, 'Déplacer au'), dest,
          h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => { const n = numeroDe(dest.value); if (n === null || n === j) { ctx.signaler('Choisissez un autre jour pour déplacer la séance.'); return; } agir(() => ctx.docs.modifier(d.id, { ...d.data, jour: dest.value, depuis: d.data.depuis ?? iso }, { depuis: d.obj }), 'Séance déplacée.'); } } }, 'Déplacer la séance'),
          h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', on: { click: () => agir(() => ctx.docs.corbeille(d.id), 'Séance retirée.') } }, 'Retirer'))));
    }
    if (e === 'prevue' && !pl.seances.length) {
      const dest = h('input', { type: 'date', class: 'champ-date', id: 'cal-report', min: isoDe(j + 1) });
      actions.append(h('div', { class: 'cal-seance' }, h('p', {}, 'La séance habituelle de ce jour peut être reportée.'), h('div', { class: 'champ-rang' }, h('label', { for: 'cal-report', class: 'sr-seul' }, 'Reporter au'), dest,
        h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => { const n = numeroDe(dest.value); if (n === null || n === j) { ctx.signaler('Choisissez le jour où reporter la séance.'); return; } agir(() => ctx.docs.creer('seance', { jour: dest.value, minutes: 20, depuis: iso }), 'Séance reportée.'); } } }, 'Reporter la séance'))));
    }
    if (pl.repos) actions.append(h('p', {}, h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => agir(() => ctx.docs.corbeille(pl.repos.id), 'Jour de repos retiré.') } }, 'Retirer le jour de repos')));
    else if (!pl.pause) actions.append(h('p', {}, h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => agir(() => ctx.docs.creer('repos', { jour: iso }), 'Jour de repos posé.') } }, 'Poser un jour de repos')));
    if (pl.pause) actions.append(h('p', { class: 'aide-courte' }, 'Ce jour fait partie d’une pause (voir « Pauses » plus bas).'));
    enfants.push(actions);
    zoneJour.replaceChildren(...enfants);
  }

  charger();
  return { titre: 'Calendrier', element: racine, fin() { actif = false; }, maj() { if (actif) charger(); } };
}
