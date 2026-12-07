// KOTONOHA 2 · espace Fiches : la séance de révision, comme dans Anki. Recto, « Afficher la réponse » (Espace ou Entrée), verso, puis
// quatre notes (À revoir, Difficile, Correct, Facile : Again, Hard, Good, Easy) avec l'intervalle que le moteur prévoit pour chacune
// (`prevoir`, core/planif). Une note = une opération `answer` (schéma 3 : `g` de 1 à 4, `ok` = g > 1). La carte suivante est toujours
// celle de la file du jour recalculée par le domaine (`fileDuJour`) : apprentissage en minutes, limites, sœurs, comme Anki.
//
// Annuler : une réponse (ou une action sur la fiche) est annulée par une coupure « retour à une date » (`journal.backToDate`) qui ne
// neutralise QUE cette opération : elle n'est proposée que si l'opération est la plus récente des opérations d'étude (catégorie DC-2)
// de ce journal ; sinon le bouton est retiré (rien n'est fait semblant). La coupure se synchronise comme le reste et ne supprime rien.
// Raccourcis (actifs quand le focus est dans la séance, WCAG 2.1.4) : Espace ou Entrée, 1 à 4, V (écouter), Ctrl+Z (⌘+Z).
// Vocalisation : « Écouter » au verso (synthèse vocale de l'appareil, seulement sur action), et en option la lecture à voix haute
// à chaque réponse affichée (réglage mémorisé sur cet appareil, comme le choix de la voix).
import { h, brut, NB, ajouter } from '../../dom.js';
const remplacer = (el, ...enfants) => { el.replaceChildren(); ajouter(el, enfants); };
import { note } from '../../composants-app.js';
import { prevoir, NOTES } from '../../../../core/planif/index.js';
import { fileDuJour } from '../../../../core/fiches/index.js';
import { categoryOf } from '../../../../core/ops.js';
import { hashPour, etiquetteLecon } from '../../routeur.js';
import { ankiDe } from '../../anki-etat.js';
import { charger, jourActuel, DRAPEAUX } from './donnees.js';
import { faces, paroles } from './rendu.js';
import { lire as dire, voixJaponaise, VITESSE_LENTE } from '../../voix.js';

/** Lecture à voix haute automatique des fiches (verso) : réglage de cet appareil. */
export const CLE_VOIX_AUTO = 'kotonoha2.fiches.voixAuto';
const voixAuto = () => { try { return globalThis.localStorage?.getItem(CLE_VOIX_AUTO) === '1'; } catch { return false; } };
const choisirVoixAuto = (on) => { try { if (on) globalThis.localStorage?.setItem(CLE_VOIX_AUTO, '1'); else globalThis.localStorage?.removeItem(CLE_VOIX_AUTO); } catch { /* stockage indisponible */ } };

export const LIBELLES_NOTES = Object.freeze({ [NOTES.OUBLI]: 'À revoir', [NOTES.DIFFICILE]: 'Difficile', [NOTES.CORRECT]: 'Correct', [NOTES.FACILE]: 'Facile' });
const GENRE = { nouvelle: 'Nouvelle fiche', apprentissage: 'En apprentissage', revision: 'À revoir' };
const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);
const pl = (n, s, p = `${s}s`) => `${fmt(n)}${NB}${n > 1 ? p : s}`;
export const heure = (t) => { const d = new Date(t); return `${d.getHours()}${NB}h${NB}${String(d.getMinutes()).padStart(2, '0')}`; };
const MS_MAX = 60_000; // durée d'une réponse plafonnée comme dans Anki (« maximum answer seconds », 60 s par défaut)

/** Bouton simple (sans KDS.action : la séance gère elle-même le double déclenchement). */
const bouton = (texte, classe, run, extra = {}) => h('button', { type: 'button', class: `btn ${classe}`, on: { click: run }, ...extra }, texte);

/**
 * @param {any} ctx
 * @param {{titre: string, paquet?: string|null, perso?: {sujets: string[]}|null, surQuitter: () => void}} o
 */
export function seance(ctx, { titre, paquet = null, perso = null, surQuitter }) {
  const j = ctx.journal;
  const racine = h('section', { class: 'fi-seance', 'aria-labelledby': 'fi-seance-titre' });
  const titreEl = h('h2', { id: 'fi-seance-titre', tabindex: '-1' }, titre);
  const compteurs = h('p', { class: 'fi-compteurs', id: 'fi-compteurs' });
  const zone = h('div', { class: 'fi-seance-zone' });
  racine.append(titreEl, compteurs, zone);
  let vivant = true, courante = null, revele = false, debut = 0, occupe = false, faites = 0;
  const parNote = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const pile = []; // opérations annulables de cette séance, la plus récente en dernier
  let arretVoix = null, ecouter = () => {};
  /** Barre de vocalisation d'une fiche : Écouter, plus lentement, lecture automatique. */
  function barreVoix(c) {
    const textes = paroles(c);
    if (!textes.length) { ecouter = () => {}; return null; }
    const statut = h('p', { class: 'aide-courte fi-voix-statut', role: 'status' });
    const parler = (vitesse = 1) => {
      if (!voixJaponaise()) { statut.textContent = 'Écoute indisponible : aucune voix japonaise n’est installée sur cet appareil.'; return; }
      arretVoix?.(); statut.textContent = '';
      arretVoix = dire(textes, { vitesse, erreur: () => { statut.textContent = 'La lecture a échoué.'; } });
    };
    ecouter = parler;
    const auto = h('input', { type: 'checkbox', id: 'fi-voix-auto', on: { change: (e) => { choisirVoixAuto(e.target.checked); if (e.target.checked) parler(); } } });
    auto.checked = voixAuto();
    return h('div', { class: 'fi-voix' },
      h('div', { class: 'barre-actions' },
        bouton('Écouter', 'btn-secondaire fi-ecouter', () => parler(1), { 'aria-keyshortcuts': 'V', 'aria-label': 'Écouter en japonais' }),
        bouton('Plus lentement', 'btn-secondaire', () => parler(VITESSE_LENTE))),
      h('p', { class: 'fi-voix-option' }, auto, h('label', { for: 'fi-voix-auto' }, 'Lire à voix haute en affichant la réponse')),
      statut);
  }
  const file = perso ? [...perso.sujets] : null, reprises = []; // séance personnalisée : liste fixe, plus les fiches remises en apprentissage

  // ——— Annulation ———
  /** L'opération est-elle la plus récente des opérations d'étude actives de ce journal ? */
  const annulable = (e) => {
    if (!e) return false;
    const d = j.derived, neu = new Set(d.neutralized);
    const apres = d.sorted.filter((o) => !neu.has(o.op) && categoryOf(o.type) === 'DC-2' && o.t >= e.op.t);
    return apres.length === 1 && apres[0].op === e.op.op;
  };
  const libelleAnnuler = () => (pile.at(-1)?.genre === 'answer' ? 'Annuler la dernière réponse' : 'Annuler la dernière action');
  async function annuler() {
    const e = pile.at(-1);
    if (occupe || !annulable(e)) { majAnnuler(); return; }
    occupe = true;
    try {
      const r = await j.backToDate(e.op.t, ['DC-2']);
      pile.pop();
      if (e.genre === 'answer') { faites--; parNote[e.g]--; }
      if (file) { const k = reprises.findIndex((x) => x === e.sujet); if (k >= 0) reprises.splice(k, 1); file.unshift(e.sujet); }
      ctx.notifier?.(r.saved ? `${e.genre === 'answer' ? 'Réponse annulée' : 'Action annulée'} : la fiche vous est présentée de nouveau.` : 'Annulation en attente d’enregistrement (voir le bandeau).', r.saved ? 'succes' : 'info');
      occupe = false;
      await suivante(e.sujet);
    } catch (x) { occupe = false; ctx.echec?.(x); }
  }
  const btnAnnuler = bouton('Annuler la dernière réponse', 'btn-tertiaire', () => annuler(), { id: 'fi-annuler', 'aria-keyshortcuts': 'Control+Z Meta+Z' });
  function majAnnuler() { const ok = annulable(pile.at(-1)); btnAnnuler.hidden = !ok; btnAnnuler.textContent = libelleAnnuler(); }

  // ——— Enregistrement ———
  async function ecrire(type, sujet, payload, extra = {}) {
    const r = await j.record(type, sujet, payload);
    pile.push({ op: r.op, sujet, genre: type, ...extra });
    if (!r.saved) ctx.signaler?.('Votre action n’a pas pu être enregistrée sur cet appareil ; elle est gardée en attente (voir le bandeau).');
    return r;
  }

  async function noter(g) {
    if (occupe || !revele || !courante || !vivant) return;
    occupe = true;
    const c = courante, t = ctx.maintenant();
    try {
      await ecrire('answer', c.sujet, { ok: g > 1, g, ms: Math.max(0, Math.min(MS_MAX, Math.round(t - debut))), ctx: 'pratique', fmt: c.source === 'anki' ? 'anki' : 'fiche' }, { g });
    } catch (e) { occupe = false; ctx.echec?.(e); return; }
    faites++; parNote[g]++;
    occupe = false;
    await reprendreSiApprentissage(c.sujet);
    await suivante();
  }

  async function agir(type, payload, message) {
    if (occupe || !courante) return;
    occupe = true;
    const c = courante;
    try { await ecrire(type, c.sujet, payload); } catch (e) { occupe = false; ctx.echec?.(e); return; }
    occupe = false;
    ctx.notifier?.(message, 'succes');
    if (type === 'card.flag') { majDrapeau(payload.f); majAnnuler(); return; }
    await suivante();
  }

  // ——— Choix de la carte suivante ———
  async function suivante(forcer = null) {
    if (!vivant) return;
    const D = await charger(ctx);
    if (!vivant) return;
    const maintenant = ctx.maintenant();
    let carte = forcer ? D.parSujet.get(forcer) ?? null : null, f = null;
    if (!perso) {
      f = fileDuJour(D.cartes, { maintenant, ...D.generaux, paquet });
      if (!carte) carte = f.file[0]?.carte ?? null;
      const c = f.compteurs;
      compteurs.replaceChildren(...[['nouvelle', 'Nouvelles', c.nouvelles], ['apprentissage', 'Apprentissage', c.apprentissage], ['revision', 'À revoir', c.aRevoir]].map(([k, l, n]) =>
        h('span', { class: 'fi-compteur', 'data-genre': k, 'data-actif': carte && carte.genre === k ? '1' : '0' }, `${l}${NB}: `, h('strong', {}, fmt(n)))));
    } else {
      // Fiches notées « À revoir » (ou encore en apprentissage) pendant la séance : reprises quand elles redeviennent dues.
      const avance = maintenant + D.generaux.apprendreEnAvance * 60_000;
      const pret = (s) => { const x = D.parSujet.get(s); return x && x.genre === 'apprentissage' && x.intrajour && x.echeance !== null && x.echeance <= avance ? x : null; };
      if (!carte) {
        const k = reprises.findIndex((s) => { const x = D.parSujet.get(s); return x && x.echeance !== null && x.echeance <= maintenant; });
        if (k >= 0) carte = D.parSujet.get(reprises.splice(k, 1)[0]);
        while (!carte && file.length) { const x = D.parSujet.get(file.shift()); if (x && !x.suspendue && x.enfouieJour !== jourActuel(D, maintenant)) carte = x; }
        if (!carte) { const k2 = reprises.findIndex((s) => pret(s)); if (k2 >= 0) carte = D.parSujet.get(reprises.splice(k2, 1)[0]); }
      }
      compteurs.replaceChildren(h('span', { class: 'fi-compteur' }, `Reste${NB}: `, h('strong', {}, fmt(file.length + reprises.length + (carte ? 1 : 0)))), h('span', { class: 'fi-compteur' }, `Revues${NB}: `, h('strong', {}, fmt(faites))));
    }
    if (!carte) { terminer(D, f, maintenant); return; }
    courante = carte;
    montrer(carte);
  }
  // Séance personnalisée : après une réponse, une fiche remise en apprentissage (en minutes) revient dans la séance.
  async function reprendreSiApprentissage(sujet) {
    if (!perso) return;
    const x = (await charger(ctx)).parSujet.get(sujet);
    if (x && x.genre === 'apprentissage' && x.intrajour && !reprises.includes(sujet)) reprises.push(sujet);
  }

  // ——— Affichage d'une carte ———
  let majDrapeau = () => {};
  function montrer(c) {
    arretVoix?.(); arretVoix = null; ecouter = () => {};
    const f = faces(c);
    const marque = h('span', { class: 'fi-drapeau' });
    const meta = h('p', { class: 'fi-meta' }, brut(c.paquetNom), ` · ${GENRE[c.genre] ?? ''}`, marque);
    const recto = h('div', { class: 'fi-recto' }, f.invite ? h('p', { class: 'fi-invite' }, f.invite) : null, f.recto);
    const verso = h('div', { class: 'fi-verso', hidden: true });
    const carteEl = h('article', { class: 'fi-carte papier', 'aria-label': 'Fiche', 'data-sujet': c.sujet }, meta, recto, verso);
    const actions = h('div', { class: 'fi-reponse' });
    const btnAfficher = bouton('Afficher la réponse', 'btn-principal fi-afficher', () => reveler(), { 'aria-keyshortcuts': 'Space Enter' });
    const { outils, drapeaux } = barreOutils(c);
    majDrapeau = (n) => {
      marque.dataset.drapeau = String(n); marque.textContent = n ? ` · drapeau ${DRAPEAUX[n].toLowerCase()}` : '';
      for (const b of drapeaux.querySelectorAll('button')) b.setAttribute('aria-pressed', String(Number(b.dataset.drapeau) === n));
    };
    const devoiler = () => {
      revele = true;
      if (f.reponseRemplaceRecto) remplacer(recto, f.invite ? h('p', { class: 'fi-invite' }, f.invite) : null);
      const v = f.verso();
      const liens = c.source === 'anki' ? ankiDe(ctx).liens(c.item).liens : [];
      const lecons = [...new Set(liens.map((x) => x.unite))].sort((a, b) => a - b);
      remplacer(verso, h('hr', { class: 'fi-separation' }), barreVoix(c), v,
        lecons.length ? h('p', { class: 'aide-courte' }, 'Dans les leçons : ', ...lecons.flatMap((n, k) => [k ? ', ' : '', h('a', { class: 'lnk', href: hashPour('lecon', n) }, `leçon ${etiquetteLecon(n)}`)]), '.') : null);
      verso.hidden = false;
      if (voixAuto()) ecouter(1);
      const p = prevoir(c.etat, ctx.maintenant(), c.options);
      const groupe = h('div', { class: 'fi-notes', role: 'group', 'aria-label': 'Votre réponse' }, ...[1, 2, 3, 4].map((g) =>
        h('button', { type: 'button', class: `btn fi-note ${g === 3 ? 'btn-principal' : 'btn-secondaire'}`, 'data-note': String(g), 'aria-keyshortcuts': String(g), on: { click: () => noter(g) } },
          h('span', { class: 'fi-note-nom' }, LIBELLES_NOTES[g]), h('span', { class: 'fi-note-ivl' }, brut(p[g].intervalle.libelle)))));
      actions.replaceChildren(groupe);
      return groupe;
    };
    function reveler() {
      if (revele || occupe) return;
      devoiler().querySelector('[data-note="3"]').focus();
    }
    revele = false;
    actions.replaceChildren(btnAfficher);
    zone.replaceChildren(carteEl, actions, outils);
    majDrapeau(c.drapeau);
    debut = ctx.maintenant();
    majAnnuler();
    titreEl.focus();
  }

  function barreOutils(c) {
    const conf = h('div', { class: 'fi-confirmer', id: 'fi-oublier-conf', hidden: true },
      h('p', { id: 'fi-oublier-q' }, 'Oublier cette fiche ? Elle redeviendra nouvelle ; ses révisions passées restent dans l’historique.'),
      h('div', { class: 'barre-actions', role: 'group', 'aria-labelledby': 'fi-oublier-q' },
        bouton('Oublier la fiche', 'btn-principal', () => agir('card.forget', {}, 'Fiche remise à neuf : elle redevient nouvelle.')),
        bouton('Ne pas oublier', 'btn-secondaire', () => { conf.hidden = true; btnOublier.setAttribute('aria-expanded', 'false'); btnOublier.focus(); })));
    const btnOublier = bouton('Oublier…', 'btn-secondaire', () => { conf.hidden = false; btnOublier.setAttribute('aria-expanded', 'true'); conf.querySelector('.btn-secondaire').focus(); }, { 'aria-expanded': 'false', 'aria-controls': 'fi-oublier-conf' });
    const drapeaux = h('div', { class: 'fi-drapeaux', role: 'group', 'aria-labelledby': 'fi-drapeau-titre' }, ...DRAPEAUX.map((nom, i) =>
      h('button', { type: 'button', class: 'fi-puce-drapeau', 'data-drapeau': String(i), 'aria-pressed': String(c.drapeau === i), on: { click: (ev) => { if (ev.currentTarget.getAttribute('aria-pressed') !== 'true') agir('card.flag', { f: i }, i ? `Drapeau ${nom.toLowerCase()} posé.` : 'Drapeau retiré.'); } } },
        h('span', { class: 'fi-pastille', 'aria-hidden': 'true' }), nom)));
    const details = h('details', { class: 'fi-actions' }, h('summary', {}, 'Actions sur la fiche'),
      h('div', { class: 'fi-actions-corps' },
        h('div', { class: 'barre-actions' },
          bouton('Suspendre', 'btn-secondaire', () => agir('card.suspend', { on: true }, 'Fiche suspendue : elle ne sera plus proposée tant que vous ne la réactivez pas (navigateur de fiches).')),
          bouton('Enfouir jusqu’à demain', 'btn-secondaire', async () => { const D = await charger(ctx); agir('card.bury', { j: jourActuel(D, ctx.maintenant()), on: true }, 'Fiche enfouie : elle revient demain.'); }),
          btnOublier),
        conf,
        h('p', { class: 'fi-sous-titre', id: 'fi-drapeau-titre' }, 'Drapeau'), drapeaux));
    return { drapeaux, outils: h('div', { class: 'fi-outils' }, details,
      h('div', { class: 'barre-actions' }, btnAnnuler, bouton('Arrêter', 'btn-secondaire', () => quitter(), { id: 'fi-arreter' })),
      h('details', { class: 'fi-raccourcis' }, h('summary', {}, 'Raccourcis clavier'),
        h('p', { class: 'aide-courte' }, 'Espace ou Entrée : afficher la réponse. 1, 2, 3, 4 : À revoir, Difficile, Correct, Facile. V : écouter la fiche (après la réponse). Ctrl+Z (⌘+Z sur Mac) : annuler la dernière réponse. Les raccourcis agissent quand le focus est dans la séance.'))) };
  }

  // ——— Fin ———
  function terminer(D, f, maintenant) {
    courante = null; revele = false;
    const t = h('h3', { tabindex: '-1', id: 'fi-fin-titre' }, perso ? 'Séance personnalisée terminée' : 'Plus rien à étudier pour l’instant');
    const blocs = [t, h('p', { class: 'fi-bilan' }, faites ? `${pl(faites, 'fiche')} revue${faites > 1 ? 's' : ''} pendant cette séance : ${[1, 2, 3, 4].filter((g) => parNote[g]).map((g) => `${LIBELLES_NOTES[g]} ${fmt(parNote[g])}`).join(', ')}.` : 'Aucune fiche revue pendant cette séance.')];
    if (f) {
      if (f.prochainApprentissage !== null) {
        const min = Math.max(1, Math.ceil((f.prochainApprentissage - maintenant) / 60_000));
        blocs.push(h('p', { id: 'fi-prochain' }, `Prochaine fiche en apprentissage : à ${heure(f.prochainApprentissage)} (dans ${pl(min, 'minute')}).`),
          h('div', { class: 'barre-actions' }, bouton('Vérifier de nouveau', 'btn-secondaire', () => suivante())));
      } else blocs.push(h('p', { id: 'fi-prochain' }, 'Aucune fiche en apprentissage n’est attendue d’ici la fin de la journée.'));
      if (f.exclues.limite) blocs.push(h('p', { class: 'aide-courte' }, `Limite du jour atteinte : ${pl(f.exclues.limite, 'fiche')} attend${f.exclues.limite > 1 ? 'ent' : ''} les jours suivants. Une séance personnalisée permet d’en étudier davantage.`));
      const demain = jourActuel(D, maintenant) + 1;
      const n = D.cartes.filter((c) => (!paquet || c.paquet === paquet || c.paquets.includes(paquet) || c.paquet.startsWith(`${paquet}.`)) && !c.suspendue && c.genre !== 'nouvelle' && c.echeanceJour === demain).length;
      blocs.push(h('p', {}, n ? `Demain : ${pl(n, 'fiche')} à revoir, sans compter les nouvelles.` : 'Demain : aucune fiche à revoir pour l’instant, sans compter les nouvelles.'));
    }
    blocs.push(h('div', { class: 'barre-actions' }, bouton('Retour au tableau', 'btn-principal', () => quitter()), btnAnnuler));
    compteurs.replaceChildren();
    zone.replaceChildren(...blocs);
    majAnnuler();
    t.focus();
  }
  function quitter() { vivant = false; arretVoix?.(); surQuitter(); }

  // ——— Clavier ———
  racine.addEventListener('keydown', (e) => {
    const cible = e.target, tag = cible.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || e.altKey) return;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { if (!btnAnnuler.hidden) { e.preventDefault(); annuler(); } return; }
    if (e.ctrlKey || e.metaKey) return;
    const surControle = tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY';
    if ((e.key === ' ' || e.key === 'Enter') && courante && !revele && !surControle) { e.preventDefault(); zone.querySelector('.fi-afficher')?.click(); return; }
    if (/^[1-4]$/.test(e.key) && courante && revele) { e.preventDefault(); noter(Number(e.key)); return; }
    if ((e.key === 'v' || e.key === 'V') && courante && revele) { e.preventDefault(); ecouter(1); }
  });

  (async () => {
    if (!j.canStartActivity()) {
      zone.replaceChildren(note({ type: 'avertissement', texte: 'Des actions précédentes ne sont pas encore enregistrées. Exportez-les ou réessayez depuis le bandeau avant de commencer.' }), h('div', { class: 'barre-actions' }, bouton('Retour au tableau', 'btn-principal', () => quitter())));
      return;
    }
    try { await suivante(); } catch (e) { zone.replaceChildren(note({ type: 'erreur', texte: `La séance n’a pas pu commencer${NB}: ${e.message}.` })); }
  })();
  return { element: racine, fin: () => { vivant = false; arretVoix?.(); }, focus: () => titreEl.focus() };
}
