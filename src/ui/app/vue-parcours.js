// KOTONOHA 2.0 · vues Accueil et Parcours N4, N3, N2 (PX-01, PX-02 ; ET-01, ET-05). L'état de chaque leçon vient du journal.
// N4, N3 et N2 viennent du corpus V1 (210 unités) ; N5 et N1 sont rédigés pour la V2 (12 leçons chacun). Le niveau reste une estimation (Q-12), jamais un classement JLPT.
import { h } from './dom.js';
import { rappelExport, dernierExport } from '../../app/sauvegarde-auto.js';
import { barre, lien, note } from './composants-app.js';
import { etatLecon, groupesParModule, prochaineLecon, LIBELLES_ETAT } from '../../core/parcours.js';
import { hashPour, NIVEAU_PREM1, NB_LECONS_PREM1, NIVEAUX_OUVERTS, etiquetteLecon, etiquetteModule } from './routeur.js';
import { etatRevision, suivi, reglagesDe } from './revision-banque.js';
import { seanceDuJour, estRepos, JOURS } from '../../core/seance.js';
import { jourLocal } from '../../core/revision.js';
import { dateDuJour } from '../../core/revision.js';
import { leconVerifiee } from '../../core/suivi.js';
import { etatsRevision, phase, leconsAReviser, LIBELLES_PHASE, HORIZON_VALIDATION } from '../../core/revision-lecons.js';
import { momentDe } from './art/scene.js';
import { renard } from './art/renard.js';
import { enteteVue } from './art/ornements.js';
import { bandeau, journalSemaine, bienvenue, bienvenueAAfficher } from './accueil-cadre.js';
import { focusAffiche, poseFocus } from './cadre-logique.js';
import { mesures, activiteDuJour } from './espaces/profil/calculs.js';
import { CLE_STOCKAGE as CLE_FOCUS } from '../focus.js';
import { carteQuetes, bandeauJeu } from './jeu.js';
import { carteCadrage } from './cadrage-jlpt.js';

const NB = ' ';

/** Les pièces de la maison : accès aux espaces, présentés comme des lieux (kanji décoratif, nom, usage). */
const LIEUX = Object.freeze([
  { hash: '#/defi', k: '道場', nom: 'Le dōjō', titre: 'Défi du jour', desc: 'Une série courte, chaque jour.' },
  { hash: '#/vocab', k: '箪笥', nom: 'Le tansu', titre: 'Vocabulaire', desc: 'Le casier des mots, fiche par fiche.' },
  { hash: '#/kanji', k: '漢字', nom: 'L’écritoire', titre: 'Kanji', desc: 'Sens, lectures et tracés.' },
  { hash: '#/lire', k: '書見台', nom: 'Le pupitre', titre: 'Lire', desc: 'Des textes, avec le dictionnaire.' },
  { hash: '#/ecoute', k: '縁側', nom: 'L’engawa', titre: 'Écoute', desc: 'Des dialogues, au calme.' },
  { hash: '#/atelier', k: '文机', nom: 'Le bureau bas', titre: 'Atelier', desc: 'Écrire et comparer à un modèle.' },
  { hash: '#/voyage', k: '地図', nom: 'La carte', titre: 'Voyage', desc: 'Le carnet de route de vos efforts.' },
  { hash: '#/maison', k: '家', nom: 'La maison', titre: 'Maison et quartier', desc: 'Votre maison, le quartier, le train et l’avion.' },
]);

/** Espaces reconnus dans le journal (préfixe de l'élément répondu) pour « reprendre là où l'on était ». */
const PREFIXES = [['vocab:', 'Vocabulaire', '#/vocab'], ['kanji:', 'Kanji', '#/kanji'], ['ecoute:', 'Écoute', '#/ecoute'], ['lire:', 'Lire', '#/lire'], ['defi:', 'Défi du jour', '#/defi'], ['niv0', 'Kana', '#/kana']];

/** Dernière activité reconnaissable du journal : leçon (section étudiée) ou espace (réponse), avec sa date. */
function derniereActivite(ctx) {
  const ops = ctx.journal?.derived?.sorted ?? ctx.journal?.ops ?? [];
  for (let i = ops.length - 1, vus = 0; i >= 0 && vus < 600; i--, vus++) {
    const o = ops[i];
    if (!o || typeof o.subject !== 'string') continue;
    if (o.type === 'pref') {
      const m = /^etude\.l(\d+)/.exec(o.subject);
      const l = m && o.payload?.v === true ? ctx.cat?.lecon(Number(m[1])) : null;
      if (l && NIVEAUX_OUVERTS.includes(l.niveau)) return { titre: `Leçon ${etiquetteLecon(l.numero)} · ${l.titre}`, hash: hashPour('lecon', l.numero), t: o.t };
    } else if (o.type === 'answer') {
      const rl = /^kc:revlecon\.(\d+)$/.exec(o.subject), lr = rl ? ctx.cat?.lecon(Number(rl[1])) : null;
      if (lr) return { titre: `Révision de la leçon ${etiquetteLecon(lr.numero)} · ${lr.titre}`, hash: hashPour('lecon', lr.numero), t: o.t };
      const cle = `${o.payload?.item ?? ''} ${o.subject}`;
      const p = PREFIXES.find(([x]) => cle.includes(`kc:${x}`) || (x === 'niv0' && cle.includes('niv0')));
      if (p) return { titre: p[1], hash: p[2], t: o.t };
    }
  }
  return null;
}
const ilYa = (t, maintenant) => {
  const s = Math.max(0, Math.round((maintenant - t) / 1000)), rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
  return s < 3600 ? rtf.format(-Math.max(1, Math.round(s / 60)), 'minute') : s < 86400 ? rtf.format(-Math.round(s / 3600), 'hour') : rtf.format(-Math.round(s / 86400), 'day');
};
const jaugeI = (p) => { const i = h('i', {}); i.style.setProperty('--l', `${Math.round(Math.min(1, Math.max(0, p)) * 100)}%`); return i; };
const pastille = () => h('span', { class: 'prog-pastille', 'aria-hidden': 'true' });

function texteEtat(l, e) {
  return e.etat === 'en-cours' ? `en cours, ${e.faites} section${e.faites > 1 ? 's' : ''} sur ${e.total}` : LIBELLES_ETAT[e.etat];
}
const leconsDu = (ctx, niveau) => ctx.cat.lecons().filter((l) => l.niveau === niveau);

/** Niveau à reprendre : le premier niveau ouvert commencé et non terminé, sinon le premier non terminé. */
export function niveauCourant(ctx, prefs) {
  const etats = NIVEAUX_OUVERTS.map((n) => { const ls = leconsDu(ctx, n); return { n, ls, suite: prochaineLecon(ls, prefs), commence: ls.some((l) => etatLecon(l, prefs).etat !== 'non-commencee') }; });
  // Niveau de départ choisi (Bienvenue, Profil) : tant que rien n'est commencé, c'est lui qui est proposé (V1 startUnit).
  const depart = String(prefs['profil.depart']?.v ?? '').toUpperCase();
  const choisi = !etats.some((e) => e.commence) ? etats.find((e) => e.n === depart && e.suite) : null;
  return (etats.find((e) => e.commence && e.suite) ?? choisi ?? etats.find((e) => e.suite) ?? etats[0]);
}

export function vueAccueil(ctx) {
  const racine = h('div', { class: 'vue vue-accueil' });
  const titre = h('h1', { tabindex: '-1' }, h('span', { lang: 'ja', class: 'tn-kanji' }, '言の葉'), ' ', h('span', { class: 'tn-latin' }, 'KOTONOHA'));
  const date = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(ctx.maintenant()));
  const zoneJour = h('section', { class: 'carte carte-jour', 'aria-labelledby': 'acc-jour' });
  const zoneAcquis = h('section', { class: 'carte', 'aria-labelledby': 'acc-bilan' });
  const zoneRappel = h('div', { id: 'acc-rappel-export' });
  const zoneReprise = h('div', { id: 'acc-reprise', class: 'reprise', hidden: true });
  const total = NIVEAUX_OUVERTS.reduce((s, n) => s + leconsDu(ctx, n).length, 0);
  let actif = true, tour = 0;
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  // Cadre repris de la V1 : bandeau de chiffres de l'affiche, journal de la semaine, bienvenue au premier lancement, renard selon le moment.
  const faits = bandeau(ctx), journalSem = journalSemaine(ctx), quetes = carteQuetes(ctx);
  const cadrage = carteCadrage(ctx, () => { if (actif) rendre(); });
  const zoneBienvenue = h('div', { id: 'acc-bienvenue' });
  const renardSeance = h('span', { class: 'seance-renard' });
  let poseSeance = '';
  const majBienvenue = () => {
    if (bienvenueAAfficher(ctx)) { if (!zoneBienvenue.firstChild) zoneBienvenue.append(bienvenue(ctx, { surFini: (f) => { zoneBienvenue.replaceChildren(); if (f) titre.focus({ preventScroll: false }); } })); }
    else zoneBienvenue.replaceChildren();
  };
  const majRenard = (moment, reg, jour) => {
    let ph = 'idle'; try { ph = focusAffiche(localStorage.getItem(CLE_FOCUS), Date.now()).phase; } catch { /* stockage indisponible */ }
    const faites = activiteDuJour(mesures(ctx.journal.ops), jour).minutes;
    const pose = ph === 'work' ? 'focus' : ph === 'brk' ? 'repos' : !estRepos(jour, reg.repos) && faites >= reg.duree ? 'celebration' : moment === 'nuit' ? 'sommeil' : faites > 0 ? 'etude' : ph !== 'idle' ? poseFocus(ph) : 'accueil';
    if (pose !== poseSeance) { poseSeance = pose; renardSeance.dataset.pose = pose; renardSeance.replaceChildren(renard(pose)); }
  };
  const rendre = () => {
    const prefs = ctx.prefs(), num = ++tour;
    majBienvenue(); faits.maj(); journalSem.maj(); quetes.maj();
    majRenard(momentDe(ctx.maintenant()).moment, reglagesDe(ctx), jourLocal(ctx.maintenant()));
    const cour = niveauCourant(ctx, prefs);
    const suite = cour.suite;
    const sv = suivi(ctx);
    // commencé : une section cochée ou un exercice répondu
    const commence = Object.values(sv.parNiveau).some((q) => q.travaillees > 0) || NIVEAUX_OUVERTS.some((n) => leconsDu(ctx, n).some((l) => etatLecon(l, prefs).etat !== 'non-commencee'));
    // ——— Aujourd'hui : révisions dues d'abord (consolider), puis la leçon suivante (apprendre) ———
    const ligneRevision = h('li', { id: 'acc-jour-revision', class: 'jour-etape' }, h('h3', {}, 'Révisions'), h('p', { role: 'status', class: 'aide-courte' }, 'Calcul des révisions du jour…'));
    // Fiches de révision (natives et Anki) : une étape du jour à part entière, au même titre que la leçon.
    const ligneAnki = h('li', { id: 'acc-jour-anki', class: 'jour-etape' }, h('h3', {}, 'Fiches de révision'), h('p', { role: 'status', class: 'aide-courte' }, 'Calcul des fiches du jour…'));
    const ligneLecon = h('li', { id: 'acc-jour-lecon', class: 'jour-etape' });
    // Révision espacée des leçons étudiées : une leçon n'est validée qu'après une réussite espacée (core/revision-lecons.js).
    const ligneLecons = h('li', { id: 'acc-jour-lecons', class: 'jour-etape' }, h('h3', {}, 'Leçons à réviser'));
    try {
      const ls = NIVEAUX_OUVERTS.flatMap((n) => leconsDu(ctx, n)).filter((l) => !l.champs?.kind && !l.champs?.bilan);
      const revs = etatsRevision(ctx.journal.derived, ls, { dayOf: jourLocal }), jj = jourLocal(ctx.maintenant()), dues = leconsAReviser(revs, jj);
      const validees = [...revs.values()].filter((e) => e.validee).length;
      if (dues.length) {
        const l1 = ctx.cat.lecon(dues[0]);
        ligneLecons.append(h('p', {}, `${pluriel(dues.length, 'leçon')} à réviser${validees ? `, ${pluriel(validees, 'leçon')} déjà validée${validees > 1 ? 's' : ''}` : ''}.`),
          h('p', { class: 'aide-courte' }, `Rappel libre, questions inédites et une phrase à écrire. Une leçon est validée quand vous la retrouvez au moins ${HORIZON_VALIDATION}${NB}jours après la révision précédente.`),
          lien(hashPour('lecon', l1.numero), `Réviser la leçon ${etiquetteLecon(l1.numero)}`, 'btn btn-principal'));
      } else if (revs.size) {
        const proch = Math.min(...[...revs.values()].map((e) => e.due));
        ligneLecons.append(h('p', {}, `Aucune leçon à réviser aujourd’hui. Prochaine${NB}: ${dateDuJour(proch)}.${validees ? ` ${pluriel(validees, 'leçon')} validée${validees > 1 ? 's' : ''} sur ${revs.size} étudiée${revs.size > 1 ? 's' : ''}.` : ''}`));
        ligneLecons.dataset.etat = 'a-jour';
      } else ligneLecons.append(h('p', { class: 'aide-courte' }, 'Chaque leçon étudiée reviendra ici, à intervalles de plus en plus longs, jusqu’à être validée.'));
    } catch { ligneLecons.append(h('p', {}, 'Les leçons à réviser n’ont pas pu être calculées.')); }
    if (!suite) ligneLecon.append(h('h3', {}, 'Parcours'), h('p', {}, `Vous avez terminé les ${total} leçons des niveaux N5 à N1.`), lien(hashPour('parcours'), 'Revoir le parcours', 'btn btn-secondaire'));
    else ligneLecon.append(h('h3', {}, commence ? 'Leçon suivante' : 'Première leçon'),
      h('p', { class: 'reprise-titre' }, `Leçon ${etiquetteLecon(suite.numero)} · ${suite.titre}`),
      commence
        ? h('p', { class: 'aide-courte' }, `Niveau estimé ${cour.n}. Lisez les explications, puis faites la série d’exercices : elle vérifie ce que vous avez compris.`)
        : h('p', { class: 'aide-courte' }, 'Vous n’avez pas encore commencé. Si vous ne lisez pas encore les kana, commencez par ', lien('#/kana', 'les kana'), '.'),
      lien(hashPour('lecon', suite.numero), commence ? `Reprendre la leçon ${etiquetteLecon(suite.numero)}` : `Commencer la leçon ${etiquetteLecon(suite.numero)}`, 'btn btn-principal'));
    // Une leçon à réviser passe avant une leçon nouvelle.
    if (ligneLecons.querySelector('.btn-principal')) ligneLecon.querySelector('.btn-principal')?.classList.replace('btn-principal', 'btn-secondaire');
    // ——— Séance quotidienne : durée visée, charge, jours de repos (Réglages) ———
    const reg = reglagesDe(ctx), jour = jourLocal(ctx.maintenant());
    try { cadrage.maj({ prefs, reg, jour, sv }); } catch { cadrage.element.hidden = true; }
    const duree = h('p', { id: 'acc-jour-duree', class: 'aide-courte' }, `Séance visée${NB}: ${reg.duree} min. `, lien('#/reglages', 'Régler la séance'));
    // Jauge de la séance : temps d'étude actif du jour face à la durée visée (jamais de retard, seulement ce qui est fait).
    const faitesMin = (() => { try { return activiteDuJour(mesures(ctx.journal.ops), jour).minutes; } catch { return 0; } })();
    const accomplie = faitesMin >= reg.duree;
    const jaugeSeance = h('div', { id: 'acc-seance-jauge', class: `seance-jauge${accomplie ? ' accomplie' : ''}` },
      h('p', { class: 'seance-jauge-t' }, h('span', {}, 'Temps d’étude aujourd’hui'), h('b', {}, `${faitesMin}${NB}/${NB}${reg.duree}${NB}min`)),
      h('div', { class: 'jeu-jauge', role: 'img', 'aria-label': `${faitesMin} minutes d’étude sur les ${reg.duree} visées` },
        (() => { const i = h('i', {}); i.style.setProperty('--l', `${reg.duree ? Math.min(100, Math.round((faitesMin / reg.duree) * 100)) : 0}%`); return i; })()),
      accomplie ? h('p', { class: 'seance-accomplie' }, h('span', { lang: 'ja', 'aria-hidden': 'true' }, '済'), ' Séance accomplie. Ce qui suit est du bonus.')
        : h('p', { class: 'aide-courte' }, faitesMin ? `Encore ${reg.duree - faitesMin}${NB}min pour la séance visée.` : 'Le temps se compte pendant les exercices, les lectures et les révisions.'));
    // État de chaque étape : celle qui porte le bouton principal est « à faire maintenant » ; une étape sans rien à faire est « à jour ».
    const etiqueter = (li, texte, classe) => { li.querySelector(':scope > .jour-etape-etat')?.remove(); if (texte) li.prepend(h('span', { class: `jour-etape-etat ${classe}` }, texte)); };
    const marquer = () => { for (const li of [ligneRevision, ligneLecons, ligneAnki, ligneLecon]) if (li.querySelector('.btn-principal')) etiqueter(li, 'À faire maintenant', 'maintenant'); else if (li.dataset.etat === 'a-jour') etiqueter(li, 'À jour', 'a-jour'); else etiqueter(li, ''); };
    if (estRepos(jour, reg.repos)) {
      let suivant = jour + 1; while (estRepos(suivant, reg.repos) && suivant < jour + 7) suivant++;
      zoneJour.replaceChildren(h('h2', { id: 'acc-jour' }, 'Aujourd’hui'),
        h('div', { id: 'acc-jour-repos' }, h('h3', {}, 'Jour de repos'),
          h('p', {}, `Rien n’est prévu aujourd’hui. Les révisions attendent le prochain jour d’étude (${JOURS[new Date(suivant * 864e5).getUTCDay()]}), sans retard compté.`),
          h('p', { class: 'aide-courte' }, 'Si vous en avez envie, vous pouvez tout de même ', lien(hashPour('revision'), 'réviser'), ' ou ', lien(suite ? hashPour('lecon', suite.numero) : hashPour('parcours'), 'ouvrir la leçon suivante'), '.')),
        duree);
      return;
    }
    zoneJour.replaceChildren(h('h2', { id: 'acc-jour' }, 'Aujourd’hui'), jaugeSeance, duree, h('ol', { class: 'jour-etapes' }, ligneRevision, ligneLecons, ligneAnki, ligneLecon));
    marquer();
    etatRevision(ctx).then((r) => {
      if (!actif || num !== tour) return;
      const s = seanceDuJour({ reglages: reg, jour, revision: r, lecon: suite });
      duree.replaceChildren(`Séance du jour${NB}: environ ${s.total} min sur les ${s.duree} visées. `, lien('#/reglages', 'Régler la séance'));
      const blocLecon = s.blocs.find((b) => b.type === 'lecon');
      if (blocLecon) ligneLecon.querySelector('h3')?.after(h('p', { class: 'aide-courte raison' }, `Environ ${blocLecon.minutes} min. ${blocLecon.raison}`));
      if (s.sansNouveaute) { ligneLecon.querySelector('h3')?.after(note({ type: 'info', texte: s.sansNouveaute })); ligneLecon.querySelector('.btn-principal')?.classList.replace('btn-principal', 'btn-secondaire'); }
      if (r.etat === 'a-reviser') {
        ligneRevision.replaceChildren(h('h3', {}, 'Révisions'),
          h('p', {}, `${pluriel(r.file.length, 'question')} à revoir, environ ${r.minutes} min${r.reprises ? `, dont ${pluriel(r.reprises, 'manquée')} à reprendre` : ''}.`),
          h('p', { class: 'aide-courte' }, 'À faire avant une nouvelle leçon : revoir au bon moment est ce qui fait tenir les acquis.'),
          lien(hashPour('revision'), 'Réviser maintenant', 'btn btn-principal'));
        ligneLecon.querySelector('.btn-principal')?.classList.replace('btn-principal', 'btn-secondaire');
      } else {
        const texte = r.prochaine != null ? `Rien à revoir aujourd’hui. Prochaine révision${NB}: ${dateDuJour(r.prochaine)}.`
          : r.demain ? `Rien à revoir aujourd’hui ; ${pluriel(r.demain, 'question')} manquée${r.demain > 1 ? 's' : ''} ${r.demain > 1 ? 'reviendront' : 'reviendra'} demain.`
            : 'Rien à revoir pour l’instant : les révisions apparaissent quand vous avez fait des exercices.';
        ligneRevision.replaceChildren(h('h3', {}, 'Révisions'), h('p', {}, texte));
        if (r.prochaine != null || r.demain) ligneRevision.dataset.etat = 'a-jour';
      }
      marquer();
    }, () => { if (actif && num === tour) ligneRevision.replaceChildren(h('h3', {}, 'Révisions'), h('p', {}, 'Les révisions du jour n’ont pas pu être calculées : ouvrez l’écran Révisions.')); });
    (async () => {
      try {
        // Même file que l'espace Fiches (core/fiches) : fiches KOTONOHA et cartes Anki, limites du jour comprises.
        const [{ charger }, { fileDuJour }] = await Promise.all([import('./espaces/fiches/donnees.js'), import('../../core/fiches/index.js')]);
        const D = await charger(ctx);
        if (!actif || num !== tour) return;
        const { nouvelles, apprentissage, aRevoir } = fileDuJour(D.cartes, { maintenant: ctx.maintenant(), ...D.generaux }).compteurs;
        const dues = aRevoir + apprentissage;
        ligneAnki.replaceChildren(h('h3', {}, 'Fiches de révision'),
          h('p', {}, dues || nouvelles ? `${dues ? `${pluriel(dues, 'fiche')} à revoir` : 'Aucune fiche à revoir'}${nouvelles ? `, ${pluriel(nouvelles, 'nouvelle')} à découvrir` : ''}.` : 'Rien à revoir aujourd’hui.'),
          h('p', { class: 'aide-courte' }, 'Vocabulaire, kanji et grammaire des leçons, et vos paquets Anki : revoir chaque jour un peu, c’est ce qui fait tenir la mémoire.'),
          dues || nouvelles ? lien(hashPour('fiches'), dues ? 'Réviser les fiches' : 'Découvrir de nouvelles fiches', `btn ${dues ? 'btn-principal' : 'btn-secondaire'}`) : '');
        if (dues) ligneLecon.querySelector('.btn-principal')?.classList.replace('btn-principal', 'btn-secondaire');
        if (!dues && !nouvelles) ligneAnki.dataset.etat = 'a-jour';
        marquer();
      } catch { ligneAnki.replaceChildren(h('h3', {}, 'Fiches de révision'), h('p', {}, 'Les fiches du jour n’ont pas pu être calculées : ', lien(hashPour('fiches'), 'ouvrez l’espace Fiches'), '.')); }
    })();
    // Reprise : la dernière activité reconnue du journal (jamais un compteur ni une série).
    const der = derniereActivite(ctx);
    zoneReprise.hidden = !der;
    zoneReprise.replaceChildren(...(der ? [h('span', { class: 'reprise-k', lang: 'ja', 'aria-hidden': 'true' }, '続'),
      h('p', { class: 'reprise-texte' }, h('span', { class: 'reprise-quand' }, `Dernière activité, ${ilYa(der.t, ctx.maintenant())}`), h('span', { class: 'reprise-quoi' }, der.titre)),
      lien(der.hash, 'Reprendre', 'btn btn-secondaire')] : []));
    // Rappel d'export : sans synchronisation, un fichier téléchargé est la seule protection hors de ce navigateur.
    const rappel = rappelExport({ operations: ctx.journal?.ops?.length ?? 0, dernier: dernierExport(), now: ctx.maintenant(), synchronise: !!ctx.remote });
    zoneRappel.replaceChildren(...(rappel ? [note({ type: 'info', texte: rappel.jours == null
      ? 'Votre travail est enregistré sur cet appareil seulement. Téléchargez une sauvegarde pour ne pas le perdre si les données du navigateur sont effacées.'
      : `Votre dernière sauvegarde téléchargée date de ${rappel.jours} jours. Pensez à en faire une nouvelle.` }),
      h('p', {}, lien(hashPour('reglages'), 'Faire une sauvegarde', 'btn btn-secondaire'))] : []));
    // ——— Vos acquis : leçons étudiées, questions réussies (données réelles), compétences, questions à revoir ———
    zoneAcquis.replaceChildren(h('h2', { id: 'acc-bilan' }, 'Vos acquis'));
    for (const n of NIVEAUX_OUVERTS) {
      const ls = leconsDu(ctx, n);
      if (!ls.length) continue;
      const faites = ls.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
      const q = sv.parNiveau[n] ?? { travaillees: 0, reussies: 0 };
      zoneAcquis.append(h('div', { class: 'acquis-niveau' }, barre(`acc-prog-${n}`, `Leçons terminées, niveau ${n}`, faites, ls.length, `Niveau ${n}`).element,
        h('p', { class: 'aide-courte' }, q.travaillees ? `Exercices${NB}: ${pluriel(q.reussies, 'question')} réussie${q.reussies > 1 ? 's' : ''} sur ${q.travaillees}. ` : '', lien(hashPour('parcours', n), `Voir le parcours ${n}`))));
    }
    const comps = Object.entries(sv.parCompetence).filter(([, c]) => c.travaillees > 0);
    if (comps.length) zoneAcquis.append(h('h3', {}, 'Par compétence'),
      h('ul', { class: 'liste-competences' }, ...comps.map(([nom, c]) => h('li', {}, h('span', {}, nom), h('span', { class: 'aide-courte' }, `${c.reussies} réussie${c.reussies > 1 ? 's' : ''} sur ${c.travaillees}`)))));
    zoneAcquis.append(h('p', { id: 'acc-erreurs' }, sv.erreurs.length
      ? lien(hashPour('erreurs'), `Carnet d’erreurs${NB}: ${pluriel(sv.erreurs.length, 'question')} à revoir`)
      : h('span', { class: 'aide-courte' }, 'Aucune question à revoir.')));
  };
  rendre();
  const niv = niveauCourant(ctx, ctx.prefs()).n;
  // L'affiche d'ouverture de la V1 : champ teint semé de kamon, salut du moment, KOTONOHA monumental, grand Kitsune (décor).
  const sc = momentDe(ctx.maintenant());
  racine.dataset.moment = sc.moment;
  racine.append(zoneBienvenue, h('header', { class: 'accueil-tete' },
      h('p', { class: 'affiche-kana', lang: 'ja', 'aria-hidden': 'true' }, sc.salut.ja),
      h('span', { class: 'affiche-renard' }, renard(sc.moment === 'nuit' ? 'sommeil' : 'accueil')),
      h('div', { class: 'tete-noren' }, titre,
        faits.element,
        h('p', { class: 'tn-date' }, date.charAt(0).toUpperCase() + date.slice(1)),
        h('p', { class: 'chapeau' }, `Préparation gratuite à l’examen JLPT, en français. Niveaux N5 à N1${NB}: ${total || NB_LECONS_PREM1} leçons de grammaire, de vocabulaire, de kanji, de lecture et d’écoute, avec exercices et révisions espacées.`),
        h('span', { class: 'tn-fente', 'aria-hidden': 'true' }), h('span', { class: 'tn-fente', 'aria-hidden': 'true' }))),
    h('div', { class: 'accueil-grille' },
      h('div', { class: 'accueil-principal' },
        h('div', { class: 'seance' },
          h('div', { class: 'seance-tete' }, renardSeance,
            h('p', { class: 'seance-keiko', lang: 'ja', 'aria-hidden': 'true' }, '本日の稽古'),
            h('p', { class: 'seance-salut' }, h('span', { lang: 'ja' }, sc.salut.ja), h('span', { class: 'seance-salut-fr' }, `${sc.salut.fr}. Voici la séance du jour.`))),
          zoneJour),
        cadrage.element, zoneReprise, zoneRappel),
      h('div', { class: 'accueil-cote' }, quetes.element, zoneAcquis)),
    journalSem.element,
    h('section', { class: 'lieux', 'aria-labelledby': 'acc-lieux' },
      h('div', { class: 'lieux-tete' }, h('h2', { id: 'acc-lieux' }, 'Les pièces de la maison'),
        h('p', { class: 'aide-courte' }, 'Chaque espace a sa place. Entrez où vous voulez : rien n’est verrouillé.')),
      h('ul', { class: 'lieux-liste' }, ...LIEUX.map((x) => h('li', { class: 'lieu' },
        h('a', { href: x.hash, class: 'lieu-lien' },
          h('span', { class: 'lieu-k', lang: 'ja', 'aria-hidden': 'true' }, x.k),
          h('span', { class: 'lieu-titre' }, x.titre),
          h('span', { class: 'lieu-nom' }, `${x.nom}. ${x.desc}`)))))),
    h('div', { class: 'accueil-pied' },
        h('section', { class: 'carte', 'aria-labelledby': 'acc-outils' }, h('h2', { id: 'acc-outils' }, 'Autres activités'),
          h('ul', { class: 'liste-liens' },
            h('li', {}, lien('#/kana', 'Les kana : lecture et écriture')),
            h('li', {}, lien(hashPour('examen', niv), `Examen d’entraînement ${niv}`)),
            h('li', {}, lien('#/positionnement', 'Faire le point sur mon niveau')),
            h('li', {}, lien('#/focus', 'Séance chronométrée (Focus)')),
            h('li', {}, lien('#/fiches', 'Vos fiches de révision'))))));
  // Le renard de la séance suit le Focus (lancé ou arrêté dans un autre onglet, ou fin d'un bloc) : relu toutes les 15 s.
  const minuteurRenard = setInterval(() => { if (actif) majRenard(momentDe(ctx.maintenant()).moment, reglagesDe(ctx), jourLocal(ctx.maintenant())); }, 15000);
  return { titre: 'Accueil', element: racine, maj: rendre, fin: () => { actif = false; clearInterval(minuteurRenard); faits.fin(); journalSem.fin(); } };
}

/** @param {any} ctx @param {{niveau?: string}} [r] */
export function vueParcours(ctx, r = {}) {
  // sans niveau dans l'adresse : celui de la leçon que l'accueil recommande (niveau commencé, sinon premier niveau non terminé)
  const cour = NIVEAUX_OUVERTS.includes(r.niveau) ? null : niveauCourant(ctx, ctx.prefs());
  const niv = NIVEAUX_OUVERTS.includes(r.niveau) ? r.niveau : cour?.n ?? NIVEAU_PREM1;
  const racine = h('div', { class: 'vue vue-parcours' });
  const groupes = groupesParModule(ctx.cat, ctx.modules, niv);
  const niveau = ctx.cat.niveaux[niv];
  const resume = h('div', { class: 'carte' });
  const liste = h('div', { class: 'modules' });
  // Niveaux : chaque lien porte sa jauge (leçons terminées) ; le compte s'affiche en CSS pour garder « Niveau N4 » comme nom du lien.
  const ongletsListe = h('ul', { class: 'barre-actions' });
  const onglets = h('nav', { class: 'niveaux', 'aria-label': 'Niveaux du parcours' }, ongletsListe);
  const prochaine = h('section', { class: 'carte etape-suivante', 'aria-labelledby': 'parc-prochaine' });
  // Bandeau de jeu (V1 « Le chemin ») : niveau et XP, série, avancement de tout le parcours, prochain trophée.
  const tousNiveaux = () => { let t = 0, n = 0; const p = ctx.prefs(); for (const x of NIVEAUX_OUVERTS) for (const l of leconsDu(ctx, x)) { n++; if (etatLecon(l, p).etat === 'terminee') t++; } return { t, n }; };
  const jeu = bandeauJeu(ctx, () => { const { t, n } = tousNiveaux(); return { titre: 'Parcours', valeur: `${n ? Math.floor((t / n) * 100) : 0}${NB}%`, detail: `${t} sur ${n} leçons terminées, tous niveaux`, part: n ? t / n : 0 }; });
  racine.append(enteteVue('道', h('h1', { tabindex: '-1' }, `Parcours ${niv}`),
      h('p', { class: 'chapeau' }, niveau ? niveau.goal : `Les leçons du niveau ${niv}.`),
      h('p', { class: 'entete-vue-meta' }, h('span', { class: 'etiquette' }, `Niveau estimé ${niv}`), ' ', h('span', { class: 'aide-courte' }, niv === 'N5' || niv === 'N1' ? 'Leçons rédigées pour KOTONOHA 2.0 ; niveau choisi par l’équipe, pas un classement JLPT.' : 'Estimation tirée du contenu d’origine, pas un classement JLPT.'))),
    jeu.element, prochaine, onglets,
    h('p', { class: 'aide-courte' }, lien('#/carte', 'Carte du parcours'), ' : les prérequis et les liens entre les leçons, avec une version texte.'),
    h('div', { class: 'parcours-corps' }, liste,
      h('aside', { class: 'parcours-cote', 'aria-label': `Bilan du parcours ${niv}` }, resume,
        h('section', { class: 'carte', 'aria-labelledby': 'parc-examen' }, h('h2', { id: 'parc-examen' }, 'S’entraîner comme à l’examen'),
          h('p', {}, `Un examen tiré de tout le parcours ${niv}, en quatre parties, avec corrigé expliqué et résultat indicatif.`),
          h('p', {}, lien(hashPour('examen', niv), `Examen d’entraînement ${niv}`, 'btn btn-secondaire'))))));
  const rendre = () => {
    const prefs = ctx.prefs(), toutes = groupes.flatMap((g) => g.lecons);
    const sv = suivi(ctx);
    // Révision espacée des leçons (core/revision-lecons.js) : « validée » seulement après une réussite espacée.
    const jourJ = jourLocal(ctx.maintenant()), revs = etatsRevision(ctx.journal.derived, toutes, { dayOf: jourLocal });
    const phaseDe = (l) => phase(revs.get(l.numero), jourJ);
    // Vérification de fin de leçon (F-C04) : résultat réel des exercices de la leçon, distinct de la case « étudiée ».
    const texteExercices = (l) => { const q = sv.parLecon.get(l.numero); if (!q?.travaillees) return ''; return leconVerifiee(q) ? ' · acquise d’après les exercices' : ` · exercices${NB}: ${q.reussies} réussie${q.reussies > 1 ? 's' : ''} sur ${q.travaillees}`; };
    jeu.maj();
    ongletsListe.replaceChildren(...NIVEAUX_OUVERTS.map((n) => {
      const ls = leconsDu(ctx, n), t = ls.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
      return h('li', {}, h('a', { class: `btn niv-carte ${n === niv ? 'btn-principal' : 'btn-secondaire'}`, href: hashPour('parcours', n), dataset: { compte: `${t} / ${ls.length}` }, ...(n === niv ? { 'aria-current': 'page' } : {}) }, `Niveau ${n}`,
        h('span', { class: 'niv-jauge', 'aria-hidden': 'true' }, jaugeI(ls.length ? t / ls.length : 0))));
    }));
    resume.replaceChildren();
    liste.replaceChildren();
    if (!toutes.length) { liste.append(h('p', { class: 'vide' }, 'Aucune leçon à afficher pour l’instant. Rechargez la page ; si le problème continue, vos données ne sont pas touchées.')); return; }
    const faites = toutes.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
    // Prochaine étape (V1) : la leçon à reprendre dans ce niveau, avec un seul bouton principal.
    const suite = prochaineLecon(toutes, prefs);
    if (suite) {
      const e = etatLecon(suite, prefs), g = groupes.find((x) => x.lecons.includes(suite));
      prochaine.replaceChildren(h('div', { class: 'etape-suivante-tete' }, h('div', {}, h('p', { class: 'etape-suivante-t' }, 'Prochaine étape'),
          h('h2', { id: 'parc-prochaine' }, `Leçon ${etiquetteLecon(suite.numero)} · ${suite.titre}`),
          h('p', { class: 'aide-courte' }, g ? `Module ${etiquetteModule(g.module, ctx.modules)} · ${g.nom} · ` : '', texteEtat(suite, e))),
        lien(hashPour('lecon', suite.numero), e.etat === 'en-cours' ? 'Continuer' : 'Commencer', 'btn btn-principal')));
    } else {
      prochaine.replaceChildren(h('div', { class: 'etape-suivante-tete' }, h('div', {}, h('p', { class: 'etape-suivante-t' }, 'Niveau terminé'),
          h('h2', { id: 'parc-prochaine' }, `Toutes les leçons ${niv} sont terminées, bravo.`),
          h('p', { class: 'aide-courte' }, 'Vérifiez vos acquis en conditions d’examen, ou passez au niveau suivant.')),
        lien(hashPour('examen', niv), `Examen d’entraînement ${niv}`, 'btn btn-principal')));
    }
    resume.append(barre('par-prog', 'Leçons terminées', faites, toutes.length, 'Leçons terminées').element);
    if (faites) {
      const validees = toutes.filter((l) => phaseDe(l) === 'validee').length, dues = toutes.filter((l) => phaseDe(l) === 'a-reviser').length;
      resume.append(barre('par-valid', 'Leçons validées par la révision espacée', validees, toutes.length, 'Leçons validées').element,
        h('p', { id: 'par-revisions', class: 'aide-courte' }, `${dues ? `${dues} leçon${dues > 1 ? 's' : ''} à réviser aujourd’hui. ` : ''}Une leçon est validée quand vous la retrouvez de mémoire au moins ${HORIZON_VALIDATION}${NB}jours après la révision précédente.`));
    }
    if (faites === 0 && !toutes.some((l) => etatLecon(l, prefs).etat === 'en-cours')) resume.append(h('p', {}, `Vous n’avez pas encore commencé ce niveau. Commencez par la leçon ${etiquetteLecon(toutes[0].numero)}${NB}: les états ci-dessous se mettront à jour au fur et à mesure.`));
    for (const g of groupes) {
      const id = `mod-${g.module}`;
      const fait = g.lecons.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
      liste.append(h('section', { class: 'module', 'aria-labelledby': id },
        h('h2', { id }, `Module ${etiquetteModule(g.module, ctx.modules)} · ${g.nom}`, h('span', { class: 'module-bilan' }, ` ${fait} sur ${g.lecons.length}`)),
        h('span', { class: 'module-jauge', 'aria-hidden': 'true' }, jaugeI(g.lecons.length ? fait / g.lecons.length : 0)),
        h('ol', { class: 'prog-segments lecons' }, ...g.lecons.map((l) => {
          const e = etatLecon(l, prefs), ph = phaseDe(l), rv = ph === 'non-etudiee' ? '' : ` · ${LIBELLES_PHASE[ph]}`;
          return h('li', { dataset: { etat: e.etat, revision: ph }, class: 'lecon-ligne' }, pastille(e.etat),
            h('a', { class: 'lnk', href: hashPour('lecon', l.numero) }, h('span', { class: 'nom-lecon' }, `Leçon ${etiquetteLecon(l.numero)} · ${l.titre}`), h('span', { class: 'kds-masque' }, ` : ${texteEtat(l, e)}${rv}${texteExercices(l)}`)),
            h('span', { class: 'prog-etat', 'aria-hidden': 'true' }, `${texteEtat(l, e)}${rv}`),
            texteExercices(l) ? h('span', { class: 'prog-exos', 'aria-hidden': 'true' }, texteExercices(l).replace(/^ · /, '')) : null);
        }))));
    }
  };
  rendre();
  return { titre: `Parcours ${niv}`, element: racine, maj: rendre };
}
