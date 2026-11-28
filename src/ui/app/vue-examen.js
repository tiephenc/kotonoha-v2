// KOTONOHA 2.0 · examen d'entraînement d'un niveau (`#/examen/<niveau>`). Quatre parties dans l'ordre de l'épreuve, consignes,
// une question à la fois sans correction immédiate, puis résultat par partie, questions manquées par leçon et corrigé expliqué.
// Étude personnelle seulement (niveau estimé, non certifié) : ce n'est ni un examen noté ni une simulation (Q-12, `selectionnerExamen`).
// Chaque réponse est écrite au journal comme une réponse d'entraînement (elle alimente les révisions), avant de passer à la suivante.
import { h, melange } from './dom.js';
import { bouton, note, lien, ligne } from './composants-app.js';
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../app/etude.js';
import { composerExamen, resultatExamen, PARTIES_EXAMEN } from '../../core/examen-entrainement.js';
import { poolComplet, creerSession, ETIQUETTE_PERSONNEL } from '../../core/exercices.js';
import { melangerItem } from '../../core/melange.js';
import { enregistrerReponse } from '../../app/reponses.js';
import { graineSession } from './graine.js';
import { reponseOptions, reponseOrdre, pointFinal } from './vue-exercices.js';
import { supportQuestion } from './support.js';
import { hashPour, etiquetteLecon } from './routeur.js';

const NB = ' ';
const pourcent = (x) => `${Math.round(x * 100)}${NB}%`;
const duree = (ms) => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? `${m}${NB}min ${String(s % 60).padStart(2, '0')}${NB}s` : `${s}${NB}s`; };

/** Texte de la réponse donnée et de la bonne réponse d'un item (options ou phrase à ordonner). */
function textesReponse(q, choix) {
  if (q.type === 'ordonner') {
    const affiche = q.ordre.map((k) => q.segments[k]);
    return { donnee: choix ? choix.map((p) => affiche[p]).join('') : '—', bonne: q.segments.join('') };
  }
  return { donnee: choix === null || choix === undefined ? '—' : q.options[choix], bonne: q.options[q.reponse] };
}

/** @param {any} ctx @param {{niveau: string}} r */
export function vueExamen(ctx, r) {
  const niv = r.niveau;
  const racine = h('div', { class: 'vue vue-examen' });
  const zone = h('div', { class: 'examen', 'aria-live': 'polite' });
  const aff = (...n) => zone.replaceChildren(...n.filter((x) => x !== null && x !== undefined && x !== false));
  const titre = `Examen d’entraînement ${niv}`;
  racine.append(h('h1', { tabindex: '-1' }, titre), zone);
  const lecons = ctx.cat.lecons().filter((l) => l.niveau === niv);
  const nomLecon = (n) => { const l = ctx.cat.lecon(n); return l ? `Leçon ${etiquetteLecon(n)} · ${l.titre}` : `Leçon ${n}`; };
  let essai = 0;

  function accueil() {
    const personnel = lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;
    if (!personnel) {
      aff(note({ type: 'info', texte: 'L’examen d’entraînement fait partie de l’étude personnelle, désactivée sur cet appareil.' }),
        h('p', {}, 'Vous pouvez l’activer dans ', lien('#/reglages', 'les réglages'), '.'));
      return;
    }
    const ex = composerExamen(lecons.flatMap((l) => poolComplet(l)), { graine: `${graineSession()}|${niv}|${essai}` });
    if (!ex.total) { aff(note({ type: 'info', texte: `Aucune question n’est disponible pour le niveau ${niv}.` })); return; }
    const t = h('h2', { tabindex: '-1' }, 'Déroulement');
    aff(h('p', { class: 'chapeau' }, `Un examen tiré de tout le parcours ${niv}, dans l’ordre de l’épreuve : ${ex.total} questions en ${ex.parties.length} parties. Chaque essai est différent.`),
      h('p', {}, h('span', { class: 'etiquette', dataset: { perso: '1' } }, ETIQUETTE_PERSONNEL), ' ',
        h('span', { class: 'aide-courte' }, 'Le résultat indique ce qui est acquis et ce qu’il faut revoir ; ce n’est pas une note JLPT.')),
      t,
      h('table', { class: 'examen-structure' }, h('caption', {}, 'Parties de l’examen'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Partie'), h('th', { scope: 'col' }, 'Questions'), h('th', { scope: 'col' }, 'Durée indicative'))),
        h('tbody', {}, ...ex.parties.map((p) => h('tr', {}, h('th', { scope: 'row' }, p.titre), h('td', {}, String(p.items.length)), h('td', {}, `${p.minutes}${NB}min`))))),
      h('ul', { class: 'conseils-examen' },
        h('li', {}, 'Une question à la fois ; la correction vient à la fin, avec une explication pour chaque question.'),
        h('li', {}, 'Le temps n’est pas limité : le temps passé est indiqué à la fin de chaque partie, à comparer à la durée indicative.'),
        h('li', {}, 'Vous pouvez arrêter à tout moment : les réponses déjà données sont corrigées, et toutes sont enregistrées pour vos révisions. Recharger la page fait repartir l’examen du début.')),
      ex.complet ? null : note({ type: 'info', texte: `Examen incomplet : ${ex.manques.join(' ; ')}.` }),
      h('div', { class: 'barre-actions' }, bouton('Commencer l’examen', 'btn-principal', async () => derouler(ex))));
  }

  function derouler(ex) {
    const graine = `${graineSession()}|ex|${essai}`;
    const parties = ex.parties.map((p) => ({ ...p, items: p.items.map((it) => melangerItem(it, graine)) }));
    const reponses = new Map(), justes = new Map(), temps = [];
    let ip = 0;
    const finir = () => { essai++; resultat({ parties }, reponses, justes, temps); };

    function introPartie() {
      const p = parties[ip];
      const t = h('h2', { tabindex: '-1' }, `Partie ${ip + 1} sur ${parties.length} · ${p.titre}`);
      aff(t, h('p', { class: 'consigne' }, p.consigne), h('p', { class: 'aide-courte' }, `${p.items.length} question${p.items.length > 1 ? 's' : ''}, durée indicative ${p.minutes}${NB}min.`),
        h('div', { class: 'barre-actions' }, bouton('Commencer la partie', 'btn-principal', async () => questions()), bouton('Arrêter l’examen', 'btn-secondaire', async () => finir())));
      t.focus();
    }

    function questions() {
      const p = parties[ip], s = creerSession(p.items), debutPartie = performance.now();
      const question = () => {
        const q = s.courant, n = `exam-${ip}-${s.index}`, debut = performance.now();
        const retour = h('div', { id: `${n}-retour`, role: 'status', class: 'note-zone' }); // messages en ligne (réponse manquante, enregistrement)
        const groupe = h('fieldset', { class: 'chk-groupe', id: n }, h('legend', { id: `${n}-q`, class: 'question' }, melange(q.question)));
        const rep = q.type === 'ordonner' ? reponseOrdre(q, n, groupe) : reponseOptions(q, n, groupe);
        const entete = h('p', { class: 'ex-position' }, `${p.titre} · question ${s.index + 1} sur ${s.total}`);
        const derniere = () => s.index + 1 >= s.total;
        const avancer = () => {
          s.suivante();
          if (!s.fini) return question();
          temps[ip] = performance.now() - debutPartie;
          ip++;
          if (ip < parties.length) introPartie(); else finir();
        };
        const valider = bouton(derniere() ? (ip + 1 < parties.length ? 'Valider et passer à la partie suivante' : 'Valider et voir le résultat') : 'Valider la réponse', 'btn-principal', async () => {
          const c = rep.lire();
          if (c === null) { ligne(groupe, { type: 'avertissement', texte: rep.manque }); return; }
          // une seule écriture par question : pendant l'enregistrement, ni « Arrêter » ni un second envoi
          valider.disabled = true; arreter.disabled = true;
          let res;
          try { res = await enregistrerReponse(ctx.journal, q, { ok: s.evaluer(c), ms: Math.round(performance.now() - debut) }); } catch (e) { valider.disabled = false; arreter.disabled = false; ctx.echec(e); return; }
          if (!res.saved) {
            // la réponse est gardée en attente par le journal : on fige le choix et on propose de réessayer l'enregistrement (comme les séries)
            rep.figer(); valider.hidden = true; reessayer.hidden = false; arreter.disabled = false; reessayer.focus();
            ligne(groupe, { type: 'avertissement', texte: 'Votre réponse n’est pas encore enregistrée sur cet appareil. Elle est gardée en attente : réessayez, ou exportez-la depuis le bandeau.' });
            choixEnAttente = c;
            return;
          }
          conclure(c);
        });
        let choixEnAttente = null;
        const conclure = (c) => { const r = s.repondre(c); reponses.set(q.id, c); justes.set(q.id, r.juste); avancer(); };
        const reessayer = bouton('Réessayer l’enregistrement', 'btn-principal', async () => {
          const ok = await ctx.journal.retry();
          if (ok || ctx.journal.canStartActivity()) conclure(choixEnAttente);
          else ctx.signaler('L’enregistrement a encore échoué. Exportez les actions en attente depuis le bandeau, puis réessayez.');
        });
        reessayer.hidden = true;
        const arreter = bouton('Arrêter l’examen', 'btn-secondaire', async () => { temps[ip] = performance.now() - debutPartie; finir(); });
        rep.valider = () => valider.click();
        aff(entete, supportQuestion(ctx, q, n), groupe, retour, h('div', { class: 'barre-actions' }, valider, reessayer, arreter));
        rep.focus();
      };
      question();
    }
    introPartie();
  }

  function resultat(ex, reponses, justes, temps) {
    // seules les questions vues comptent : un arrêt ne transforme pas les questions non abordées en erreurs
    const vues = { parties: ex.parties.map((p) => ({ ...p, items: p.items.filter((it) => reponses.has(it.id)) })).filter((p) => p.items.length) };
    const r = resultatExamen(vues, justes);
    const t = h('h2', { tabindex: '-1' }, 'Résultat');
    const nonAbordees = ex.parties.reduce((s, p) => s + p.items.length, 0) - r.total;
    aff(t,
      r.total ? h('p', { class: 'ex-score' }, `${r.justes} bonne${r.justes > 1 ? 's' : ''} réponse${r.justes > 1 ? 's' : ''} sur ${r.total} (${pourcent(r.taux)}).`) : h('p', {}, 'Aucune question n’a été abordée.'),
      nonAbordees > 0 ? h('p', { class: 'aide-courte' }, `${nonAbordees} question${nonAbordees > 1 ? 's' : ''} non abordée${nonAbordees > 1 ? 's' : ''} : ${nonAbordees > 1 ? 'elles ne sont pas comptées' : 'elle n’est pas comptée'}.`) : null,
      h('p', {}, h('span', { class: 'etiquette', dataset: { perso: '1' } }, ETIQUETTE_PERSONNEL), ' ', h('span', { class: 'aide-courte' }, 'Résultat indicatif, pas une note JLPT.')),
      r.total ? h('table', { class: 'examen-resultat' }, h('caption', {}, 'Résultat par partie'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Partie'), h('th', { scope: 'col' }, 'Bonnes réponses'), h('th', { scope: 'col' }, 'Temps passé'))),
        h('tbody', {}, ...r.parties.map((p) => {
          const i = ex.parties.findIndex((x) => x.cle === p.cle), indic = ex.parties[i].minutes;
          return h('tr', {}, h('th', { scope: 'row' }, p.titre), h('td', {}, `${p.justes} sur ${p.total} (${pourcent(p.taux)})`),
            h('td', {}, temps[i] !== undefined ? `${duree(temps[i])} (indicatif : ${indic}${NB}min)` : '—'));
        }))) : null,
      r.manqueesParLecon.length ? h('section', { class: 'examen-a-revoir', 'aria-labelledby': 'exam-revoir' }, h('h3', { id: 'exam-revoir' }, 'Leçons à revoir'),
        h('ul', {}, ...r.manqueesParLecon.map(([n, k]) => h('li', {}, lien(hashPour('lecon', n), nomLecon(n)), ` : ${k} question${k > 1 ? 's' : ''} manquée${k > 1 ? 's' : ''}`)))) : null,
      r.total ? corrige(vues, reponses, justes) : null,
      h('div', { class: 'barre-actions' }, bouton('Passer un nouvel examen', 'btn-principal', async () => accueil()), lien(hashPour('parcours', niv), `Retour au parcours ${niv}`)));
    t.focus();
  }

  function corrige(ex, reponses, justes) {
    return h('section', { class: 'examen-corrige', 'aria-labelledby': 'exam-corrige' }, h('h3', { id: 'exam-corrige' }, 'Corrigé'),
      ...ex.parties.map((p) => h('details', { class: 'corrige-partie', open: true }, h('summary', {}, p.titre),
        h('ol', {}, ...p.items.map((q) => {
          const t = textesReponse(q, reponses.get(q.id)), ok = justes.get(q.id) === true;
          return h('li', { class: ok ? 'corrige-juste' : 'corrige-faux' },
            h('p', { class: 'question' }, melange(q.question)),
            h('p', {}, h('strong', {}, ok ? 'Juste. ' : 'À revoir. '), 'Votre réponse : ', melange(t.donnee), pointFinal(t.donnee)),
            ok ? null : h('p', {}, 'Bonne réponse : ', melange(t.bonne), pointFinal(t.bonne)),
            q.explication ? h('p', { class: 'ex-explication' }, h('strong', {}, 'Explication : '), melange(q.explication)) : null,
            h('p', { class: 'aide-courte' }, 'Vu dans ', lien(hashPour('lecon', q.lecon), nomLecon(q.lecon)), '.'));
        })))));
  }

  accueil();
  return { titre, element: racine };
}

export const NOMBRE_QUESTIONS_EXAMEN = PARTIES_EXAMEN.reduce((s, p) => s + p.n, 0);
