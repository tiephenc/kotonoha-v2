// KOTONOHA 2.0 · écran Réglages (PX-07, PX-08 ; ET-13 à ET-19, ET-28 pour ce qui existe dans PREM-1) : compte (non configuré),
// affichage, voix, mouvement, sauvegarde et restauration avec confirmation explicite.
import { h } from './dom.js';
import { interrupteur, bouton, note } from './composants-app.js';
import { reglerPref, lirePref, ETUDE_PERSO_DEFAUT } from '../../app/etude.js';
import { verifyBackup, planRestore, applyRestore, serialize, BACKUP_MAX_BYTES } from '../../infra/backup.js';
import { exporterSauvegarde, blocSauvegardesCompte, blocDossier } from './sauvegarde.js';
import { pointsAuto, sauvegardeDuPoint, dernierExport } from '../../app/sauvegarde-auto.js';
import { ankiDe } from './anki-etat.js';
import { newId } from '../../core/ids.js';
import { voixJaponaise, surVoix } from './voix.js';
import { THEMES, THEME_DEFAUT, SAISONS, SAISON_DEFAUT, NOM_SAISON } from './theme.js';
import { DUREES, CHARGES, JOURS, reglagesSeance, codeRepos } from '../../core/seance.js';
import { sectionMigrationV1 } from './migration-v1-apercu.js';
import { serviceCompte } from '../../infra/compte.js';
import { enteteVue } from './art/ornements.js';
import { carteInstallation } from './installation.js';
import { choixFurigana } from './choix-furigana.js';
import { jouerOuverture, ouvertureActive, reglerOuverture, sonActif, reglerSon } from './ouverture.js';

const NB = ' ';
const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);


export function vueReglages(ctx) {
  const j = ctx.journal, racine = h('div', { class: 'vue vue-reglages' });
  const bascule = (id, libelle, sujet, defaut, textes) => {
    const sw = interrupteur(id, libelle, lirePref(j, sujet, defaut), async (on) => {
      try { const r = await reglerPref(j, sujet, on); ctx.confirmer(r, on ? textes[0] : textes[1]); } catch (e) { ctx.echec(e); sw.regler(!on); }
    });
    return sw;
  };
  const swFur = choixFurigana(ctx, 'reg-furigana'); // trois états : tous, selon mon niveau, aucun
  const swVoix = bascule('reg-voix', 'Synthèse vocale', 'voix.active', true, ['Synthèse vocale activée.', 'Synthèse vocale désactivée.']);
  const swPerso = bascule('reg-etude-perso', 'Étude personnelle', 'etude.personnel', ETUDE_PERSO_DEFAUT, ['Étude personnelle activée.', 'Étude personnelle désactivée.']);
  // Ouverture animée : réglage propre à l'appareil (lu avant l'ouverture du journal par theme-tot.js).
  const swOuv = interrupteur('reg-ouverture', 'Ouverture animée au lancement', ouvertureActive(), (on) => {
    if (reglerOuverture(on)) ctx.notifier(on ? 'L’ouverture se jouera au prochain lancement.' : 'L’ouverture animée est désactivée sur cet appareil.', 'succes');
    else { ctx.notifier('Ce réglage n’a pas pu être enregistré sur cet appareil.', 'info'); swOuv.regler(!on); }
  });
  const swSonOuv = interrupteur('reg-ouverture-son', 'Son de l’ouverture', sonActif(), (on) => {
    if (reglerSon(on)) ctx.notifier(on ? 'L’ouverture sera jouée avec sa musique, après un toucher pour commencer.' : 'L’ouverture sera jouée sans le son.', 'succes');
    else { ctx.notifier('Ce réglage n’a pas pu être enregistré sur cet appareil.', 'info'); swSonOuv.regler(!on); }
  });
  const btnOuv = bouton('Revoir l’ouverture', 'btn-secondaire', () => jouerOuverture({ son: sonActif(), geste: true }));
  btnOuv.id = 'reg-revoir-ouverture';
  const swMvt = bascule('reg-mouvement', 'Réduire les animations', 'mouvement.reduit', false, ['Animations réduites.', 'Animations rétablies.']);
  // Thème : quatre choix exclusifs, enregistrés dans le journal ; appliqués par la coquille à chaque changement.
  const LIB_THEME = { jour: 'Jour (papier clair)', nuit: 'Nuit (fond sombre)', auto: 'Selon le réglage de l’appareil', heure: 'Selon l’heure (nuit de 19 h à 7 h)' };
  const radiosTheme = THEMES.map((v) => {
    const input = h('input', { type: 'radio', name: 'reg-theme', id: `reg-theme-${v}`, value: v, class: 'chk-input' });
    input.addEventListener('change', async () => {
      if (!input.checked) return;
      try { const r = await reglerPref(j, 'affichage.theme', v); ctx.confirmer(r, v === 'nuit' ? 'Thème nuit appliqué.' : v === 'jour' ? 'Thème jour appliqué.' : v === 'heure' ? 'Le thème suit maintenant l’heure : nuit de 19 h à 7 h.' : 'Le thème suit maintenant votre appareil.'); } catch (e) { ctx.echec(e); majTheme(); }
    });
    return input;
  });
  const majTheme = () => { const p = lirePref(j, 'affichage.theme', THEME_DEFAUT); for (const r of radiosTheme) r.checked = r.value === p; };
  majTheme();
  const choixTheme = h('fieldset', { class: 'chk-groupe', id: 'reg-theme' }, h('legend', {}, 'Thème'),
    ...radiosTheme.map((r) => h('label', { class: 'chk chk-radio', for: r.id }, r, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, LIB_THEME[r.value]))));
  // Couleurs : palette de la saison (selon la date par défaut), ou classiques de la V1.
  const LIB_SAISON = { auto: 'Selon la date (la palette change avec la saison)', automne: 'Automne (bordeaux, ocre, cuivre)', ete: 'Été (olive, sable, corail)', printemps: 'Printemps (rouge, vert, crème)', hiver: 'Hiver (violets et bleus)', classique: 'Classique (garance et écru de la V1)' };
  const radiosSaison = SAISONS.map((v) => {
    const input = h('input', { type: 'radio', name: 'reg-saison', id: `reg-saison-${v}`, value: v, class: 'chk-input' });
    input.addEventListener('change', async () => {
      if (!input.checked) return;
      try { const r = await reglerPref(j, 'affichage.saison', v); ctx.confirmer(r, `Couleurs${String.fromCharCode(160)}: ${NOM_SAISON[v]}.`); } catch (e) { ctx.echec(e); majSaison(); }
    });
    return input;
  });
  const majSaison = () => { const p = lirePref(j, 'affichage.saison', SAISON_DEFAUT); for (const r of radiosSaison) r.checked = r.value === p; };
  majSaison();
  const choixSaison = h('fieldset', { class: 'chk-groupe', id: 'reg-saison' }, h('legend', {}, 'Couleurs de saison'),
    ...radiosSaison.map((r) => h('label', { class: 'chk chk-radio', for: r.id }, r, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, LIB_SAISON[r.value]))));
  // Séance quotidienne : durée visée, part des révisions, jours de repos (core/seance.js), enregistrés dans le journal.
  const lireSeance = () => reglagesSeance((s, d) => lirePref(j, s, d));
  const ecrire = async (sujet, v, texte, restaurer) => { try { const r = await reglerPref(j, sujet, v); ctx.confirmer(r, texte); } catch (e) { ctx.echec(e); restaurer(); } };
  const selDuree = h('select', { id: 'reg-duree', class: 'champ-select' }, ...DUREES.map((d) => h('option', { value: String(d) }, `${d} minutes`)));
  selDuree.addEventListener('change', () => ecrire('seance.duree', Number(selDuree.value), `Séance visée : ${selDuree.value} minutes.`, majSeance));
  const radiosCharge = Object.entries(CHARGES).map(([k]) => {
    const input = h('input', { type: 'radio', name: 'reg-charge', id: `reg-charge-${k}`, value: k, class: 'chk-input' });
    input.addEventListener('change', () => { if (input.checked) ecrire('seance.charge', k, `Charge ${k === 'legere' ? 'légère' : k} enregistrée.`, majSeance); });
    return input;
  });
  const casesRepos = JOURS.map((nom, k) => {
    const input = h('input', { type: 'checkbox', id: `reg-repos-${k}`, value: String(k), class: 'chk-input' });
    input.addEventListener('change', () => {
      const jours = casesRepos.filter((c) => c.checked).map((c) => Number(c.value));
      if (jours.length === 7) { input.checked = false; ctx.notifier('Au moins un jour d’étude doit rester dans la semaine.', 'info'); return; }
      ecrire('seance.repos', codeRepos(jours), jours.length ? `Jours de repos : ${jours.map((x) => JOURS[x]).join(', ')}.` : 'Aucun jour de repos.', majSeance);
    });
    return input;
  });
  const majSeance = () => {
    const r = lireSeance();
    selDuree.value = String(r.duree);
    for (const x of radiosCharge) x.checked = x.value === r.charge;
    for (const c of casesRepos) c.checked = r.repos.includes(Number(c.value));
  };
  majSeance();
  const ordreJours = [1, 2, 3, 4, 5, 6, 0]; // la semaine commence le lundi
  const sectionSeance = h('section', { class: 'carte', 'aria-labelledby': 'reg-seance' }, h('h2', { id: 'reg-seance' }, 'Séance quotidienne'),
    h('p', { class: 'aide-courte' }, 'L’accueil compose la séance du jour dans cette durée : révisions d’abord, puis la leçon suivante s’il reste du temps. Ce qui ne tient pas dans la séance est reporté, sans retard compté.'),
    h('p', {}, h('label', { for: 'reg-duree' }, 'Durée visée par jour '), selDuree),
    h('fieldset', { class: 'chk-groupe', id: 'reg-charge' }, h('legend', {}, 'Part des révisions'),
      ...radiosCharge.map((r) => h('label', { class: 'chk chk-radio', for: r.id }, r, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, CHARGES[r.value].libelle)))),
    h('fieldset', { class: 'chk-groupe', id: 'reg-repos' }, h('legend', {}, 'Jours de repos'),
      h('p', { class: 'aide-courte' }, 'Un jour de repos, rien n’est proposé : les révisions attendent le jour d’étude suivant.'),
      ...ordreJours.map((k) => h('label', { class: 'chk chk-case', for: casesRepos[k].id }, casesRepos[k], h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, JOURS[k][0].toUpperCase() + JOURS[k].slice(1))))));
  const etatVoix = h('p', { class: 'aide-courte', id: 'reg-voix-etat', role: 'status' });
  const sauvegarde = h('p', { id: 'reg-sauv-etat', role: 'status', class: 'aide-courte' });
  const apercu = h('div', { class: 'carte apercu-restauration', hidden: true, role: 'group', 'aria-labelledby': 'reg-apercu-titre' });
  const fichier = h('input', { type: 'file', id: 'reg-fichier', accept: 'application/json,.json', hidden: true, tabindex: '-1' });
  let plan = null;
  const ferme = (focus) => { plan = null; apercu.hidden = true; apercu.replaceChildren(); focus?.focus(); };

  const btnSauver = bouton('Créer une sauvegarde', 'btn-principal', async () => {
    sauvegarde.textContent = '';
    try {
      const { backup } = await exporterSauvegarde(ctx);
      remplirPoints();
      sauvegarde.textContent = `Sauvegarde vérifiée et téléchargée${NB}: ${fmt(backup.parts.ops.count)} opérations, ${fmt(backup.parts.objs.count)} textes${backup.parts.corpus ? `, ${fmt(backup.parts.corpus.cartes)} cartes Anki` : ''}.`;
      ctx.notifier('Sauvegarde téléchargée.', 'succes');
    } catch (e) { ctx.signaler(`La sauvegarde a échoué${NB}: ${e.message}. Rien n’a été modifié.`); }
  });
  // Aperçu puis confirmation explicite : commun au fichier choisi et aux points de restauration automatiques.
  const proposer = async (donnees, retour) => {
      plan = await planRestore(j, donnees);
      if (!plan.ok) { ctx.signaler(plan.message); plan = null; return; }
      // Fiches Anki de la sauvegarde : versions absentes de cet appareil, ajoutées sans rien retirer.
      const corpus = donnees.corpus || null;
      const locales = corpus ? new Set((await (await ankiDe(ctx).store()).versions()).map((x) => x.id)) : new Set();
      const versionsNeuves = corpus ? corpus.versions.filter((x) => !locales.has(x.id)) : [];
      plan.corpus = corpus; plan.cartesAnki = versionsNeuves.reduce((n, x) => n + (x.compte?.cartes || 0), 0); plan.versionsAnki = versionsNeuves.length;
      const titre = h('h3', { id: 'reg-apercu-titre', tabindex: '-1' }, 'Confirmer la restauration');
      apercu.replaceChildren(titre,
        h('p', {}, `${fmt(plan.add.length)} opérations à ajouter, ${fmt(plan.identical)} déjà présentes, ${fmt(plan.objs.length)} textes à ajouter, ${fmt(plan.objsRefused.length)} textes effacés non réintroduits.`),
        plan.corpus ? h('p', { id: 'reg-apercu-anki' }, plan.versionsAnki ? `Fiches Anki : ${fmt(plan.versionsAnki)} import${plan.versionsAnki > 1 ? 's' : ''} à ajouter (${fmt(plan.cartesAnki)} cartes).` : 'Fiches Anki : déjà toutes présentes sur cet appareil.') : '', // rien d’affiché sans fiches Anki (un « null » s’écrirait en texte)
        h('p', {}, 'Rien ne sera retiré. Une copie vérifiée de l’état actuel est faite avant : si elle échoue, la restauration n’a pas lieu.'),
        h('div', { class: 'barre-actions' },
          bouton('Ajouter ces données', 'btn-principal', async () => {
            if (!plan) return;
            try {
              const p = plan;
              const r = await applyRestore(j, p, Date.now());
              let anki = null;
              if (r.ok && p.corpus) {
                const st = await ankiDe(ctx).store();
                anki = await st.restaurer(p.corpus);
                await st.ajouterJournal({ id: newId('ku', 'imp', Date.now()), t: Date.now(), action: 'restauration', versions: anki.versions, cartes: anki.cartes, revisions: anki.revisions });
                ankiDe(ctx).invalider();
              }
              ferme(retour);
              if (r.ok) { sauvegarde.textContent = `Restauration faite${NB}: ${fmt(r.added.length)} opérations ajoutées (dont l’enregistrement de la restauration elle-même)${anki ? `, ${fmt(anki.cartes)} cartes Anki ajoutées` : ''}.`; ctx.notifier('Restauration terminée.', 'succes'); } else ctx.signaler(r.message);
            } catch (e) { ctx.signaler(`La restauration a échoué${NB}: ${e.message}. Rien n’a été ajouté.`); }
          }),
          bouton('Annuler', 'btn-secondaire', async () => { ferme(retour); sauvegarde.textContent = 'Restauration annulée. Rien n’a été modifié.'; })));
      apercu.hidden = false; titre.focus();
  };
  const btnRestaurer = bouton('Restaurer depuis un fichier…', 'btn-secondaire', async () => { fichier.click(); });
  fichier.addEventListener('change', async () => {
    const f = fichier.files[0]; fichier.value = ''; if (!f) return;
    sauvegarde.textContent = '';
    if (f.size > BACKUP_MAX_BYTES) { ctx.signaler(`Sauvegarde refusée${NB}: fichier de plus de ${BACKUP_MAX_BYTES / 1e6} Mo, non lu. Rien n’a été modifié.`); return; } // taille contrôlée AVANT la lecture
    try {
      const v = await verifyBackup(await f.text());
      if (!v.ok) { ctx.signaler(`Sauvegarde refusée${NB}: ${v.errors.join(' ; ')}. Rien n’a été modifié.`); return; }
      await proposer(v.backup, btnRestaurer);
    } catch (e) { ctx.signaler(`Fichier illisible${NB}: ${e.message}. Rien n’a été modifié.`); }
  });
  apercu.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !apercu.hidden) { ferme(btnRestaurer); sauvegarde.textContent = 'Restauration annulée. Rien n’a été modifié.'; } });

  // ——— Points de restauration automatiques (un par jour, conservés 7 jours, 4 semaines, 12 mois) ———
  const quand = (t) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' }).format(t);
  const zonePoints = h('div', { id: 'reg-points' });
  const zoneExport = h('p', { id: 'reg-dernier-export', class: 'aide-courte' });
  const remplirPoints = async () => {
    const d = dernierExport();
    zoneExport.textContent = d ? `Dernière sauvegarde téléchargée sur cet appareil${NB}: ${quand(d)}.` : 'Aucune sauvegarde n’a encore été téléchargée sur cet appareil.';
    let points = [];
    try { points = await pointsAuto(j); } catch { /* base indisponible : la liste reste vide */ }
    const etat = ctx.sauvegardeAuto?.etat;
    const alerte = etat === 'chaine-invalide' || etat === 'echec'
      ? note({ type: 'avertissement', texte: 'La dernière copie automatique n’a pas pu être vérifiée. Téléchargez une sauvegarde pour garder vos données en lieu sûr.' }) : null;
    if (!points.length) { zonePoints.replaceChildren(alerte ?? '', h('p', { class: 'aide-courte' }, 'Pas encore de point de restauration : le premier est créé automatiquement dès que vous avez étudié.')); return; }
    zonePoints.replaceChildren(alerte ?? '', h('ul', { class: 'liste-points' }, ...points.slice(0, 12).map((p) => {
      const b = bouton('Restaurer', 'btn-secondaire', async () => {
        sauvegarde.textContent = '';
        try {
          const v = await verifyBackup(serialize(await sauvegardeDuPoint(j, p.index)));
          if (!v.ok) { ctx.signaler(`Point de restauration illisible${NB}: ${v.errors.join(' ; ')}. Rien n’a été modifié.`); return; }
          await proposer(v.backup, b);
        } catch (e) { ctx.signaler(`Point de restauration illisible${NB}: ${e.message}. Rien n’a été modifié.`); }
      });
      b.setAttribute('aria-label', `Restaurer le point du ${quand(p.at)}`);
      return h('li', {}, h('span', {}, `${quand(p.at)} · ${fmt(p.operations)} opérations`), b);
    })));
  };
  remplirPoints();
  window.addEventListener('kx:sauvegarde-auto', remplirPoints);
  // Sauvegardes du compte (en ligne) et dossier local : restauration par le même aperçu (union, copie préalable, confirmation).
  const sauvCompte = blocSauvegardesCompte(ctx, { proposer, dire: (t) => { sauvegarde.textContent = t; } });
  const sauvDossier = blocDossier(ctx);

  // ——— Rubrique Compte : état réel du service de comptes (infra/compte.js) ———
  const sectionCompte = () => {
    const svc = serviceCompte(), e = svc?.etat;
    const lienCompte = (t) => h('p', {}, h('a', { class: 'lnk', href: '#/compte' }, t));
    if (!svc?.configure) {
      return [h('p', { id: 'reg-compte-etat', class: 'etat-compte' }, h('strong', {}, 'Non configuré')),
        h('p', {}, 'Le service de comptes n’est pas configuré : votre travail est enregistré sur cet appareil seulement. Aucun mot de passe n’est demandé ni envoyé.'),
        note({ type: 'info', texte: 'Pensez à créer une sauvegarde ci-dessous pour ne pas dépendre d’un seul appareil.' }), lienCompte('Compte et second appareil')];
    }
    if (e?.connecte && ctx.remote) {
      return [h('p', { id: 'reg-compte-etat', class: 'etat-compte' }, h('strong', {}, 'Compte connecté')),
        h('p', {}, `Compte${NB}: ${e.email || ''}. Votre travail est synchronisé entre vos appareils et sauvegardé chaque jour en ligne.`), lienCompte('Compte, synchronisation et déconnexion')];
    }
    return [h('p', { id: 'reg-compte-etat', class: 'etat-compte' }, h('strong', {}, 'Sur cet appareil uniquement')),
      h('p', {}, 'Aucun compte n’est connecté : votre travail est enregistré sur cet appareil seulement. Un compte KOTONOHA 2 le retrouve sur un autre appareil (ordinateur, téléphone) et le sauvegarde en ligne chaque jour. Aucun mot de passe n’est demandé tant que vous ne l’avez pas choisi.'),
      note({ type: 'info', texte: 'Sans compte, créez une sauvegarde ci-dessous pour ne pas dépendre d’un seul appareil.' }), lienCompte('Se connecter ou créer un compte')];
  };

  const majVoix = () => {
    const v = voixJaponaise();
    etatVoix.textContent = !lirePref(j, 'voix.active', true) ? 'Synthèse vocale désactivée : aucune lecture ne sera proposée.' : v ? `Voix japonaise disponible (${v.name}). La lecture ne démarre jamais seule.` : 'Voix japonaise indisponible sur cet appareil : le dialogue reste lisible, sans lecture audio.';
  };
  majVoix();

  const corps = h('div', { class: 'reglages-corps' });
  const sommaire = h('ol', { class: 'reglages-sommaire-liste' });
  const appli = carteInstallation(ctx);
  racine.append(enteteVue('設', h('h1', { tabindex: '-1' }, 'Réglages'), h('p', { class: 'chapeau' }, 'Votre séance, l’affichage, la voix et la protection de vos données. Tout est enregistré sur cet appareil et dans vos sauvegardes.')),
    h('div', { class: 'reglages-cadre' }, h('nav', { class: 'reglages-sommaire', 'aria-label': 'Rubriques des réglages' }, sommaire), corps));
  corps.append(
    h('section', { class: 'carte', 'aria-labelledby': 'reg-compte' }, h('h2', { id: 'reg-compte' }, 'Compte'),
      ...sectionCompte()),
    h('section', { class: 'carte', 'aria-labelledby': 'reg-aff' }, h('h2', { id: 'reg-aff' }, 'Affichage'),
      h('p', { class: 'aide-courte' }, 'Les lectures en petits kana s’affichent au-dessus des kanji.'), swFur.element,
      h('p', { class: 'aide-courte' }, 'Réduire les animations s’ajoute au réglage de votre système, qui est toujours respecté.'), swMvt.element,
      choixTheme, choixSaison,
      h('p', { class: 'aide-courte' }, 'L’ouverture animée se joue une fois à chaque lancement. Avec le son, elle attend un toucher pour démarrer : les navigateurs n’autorisent la musique qu’après un geste.'), swOuv.element, swSonOuv.element,
      h('p', {}, btnOuv)),
    sectionSeance,
    h('section', { class: 'carte', 'aria-labelledby': 'reg-etude' }, h('h2', { id: 'reg-etude' }, 'Étude'),
      h('p', { class: 'aide-courte' }, `Étude personnelle${NB}: proposer aussi les exercices dont le niveau est seulement estimé (corpus de KOTONOHA V1, parcours N5 et N1 rédigés pour la version 2). Activée par défaut. Ils sont signalés comme tels et leur niveau n’est pas certifié. Les examens d’entraînement puisent aussi dans le corpus de la V1 : ce ne sont pas des épreuves officielles du JLPT.`), swPerso.element),
    h('section', { class: 'carte', 'aria-labelledby': 'reg-son' }, h('h2', { id: 'reg-son' }, 'Voix'), swVoix.element, etatVoix),
    h('section', { class: 'carte', 'aria-labelledby': 'reg-anki' }, h('h2', { id: 'reg-anki' }, 'Fiches Anki'),
      h('p', {}, 'Importer votre collection Anki avec sa progression (cartes maîtrisées, en cours, échéances, historique), puis la réviser ici. Les fiches importées font partie de la sauvegarde.'),
      h('p', {}, h('a', { class: 'lnk', href: '#/anki', id: 'reg-lien-anki' }, 'Importer et réviser mes fiches Anki'))),
    sectionMigrationV1(ctx),
    appli.element,
    h('section', { class: 'carte', 'aria-labelledby': 'reg-eff' }, h('h2', { id: 'reg-eff' }, 'Effacement définitif'),
      h('p', {}, 'Effacer des textes pour de bon : ils sont masqués tout de suite et détruits après un délai de 72 heures, pendant lequel vous pouvez annuler.'),
      h('p', {}, h('a', { class: 'lnk', href: '#/effacement' }, 'Gérer les effacements'))),
    h('section', { class: 'carte', 'aria-labelledby': 'reg-don' }, h('h2', { id: 'reg-don' }, 'Sauvegarde et restauration'),
      h('p', {}, 'La sauvegarde est un fichier que vous gardez : progression, réglages et fiches Anki importées. La restauration ajoute les données d’un fichier à celles de cet appareil, sans rien retirer.'),
      h('div', { class: 'barre-actions' }, btnSauver, btnRestaurer, fichier), zoneExport, sauvegarde,
      h('h3', { id: 'reg-points-titre' }, 'Points de restauration automatiques'),
      h('p', { class: 'aide-courte' }, 'Chaque jour d’étude, une copie vérifiée est gardée sur cet appareil. Restaurer un point ajoute ce qui manque, sans rien retirer. Ces copies ne remplacent pas un fichier téléchargé : elles disparaissent si les données du site sont effacées.'),
      zonePoints, sauvCompte.element, sauvDossier.element, apercu));
  // Sommaire (grand écran) : un bouton par rubrique ; l'adresse `#/…` appartient au routeur, d'où un défilement plutôt qu'une ancre.
  for (const s of corps.querySelectorAll(':scope > section')) {
    const t = s.querySelector('h2');
    if (!t) continue;
    sommaire.append(h('li', {}, h('button', { type: 'button', class: 'reglages-sommaire-lien', 'aria-label': `Aller à la rubrique ${t.textContent}`, on: { click: () => { t.setAttribute('tabindex', '-1'); s.scrollIntoView({ block: 'start' }); t.focus({ preventScroll: true }); } } }, t.textContent)));
  }
  const finVoix = surVoix(majVoix);
  const fin = () => { appli.fin(); finVoix?.(); window.removeEventListener('kx:sauvegarde-auto', remplirPoints); sauvCompte.fin(); sauvDossier.fin(); };
  return { titre: 'Réglages', element: racine, maj: () => { swFur.regler(); swVoix.regler(lirePref(j, 'voix.active', true)); swMvt.regler(lirePref(j, 'mouvement.reduit', false)); swPerso.regler(lirePref(j, 'etude.personnel', ETUDE_PERSO_DEFAUT)); majTheme(); majSaison(); majSeance(); majVoix(); }, fin };
}
