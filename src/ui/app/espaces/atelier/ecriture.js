// KOTONOHA 2 · atelier : l'écritoire (rédaction). Un sujet (V1), un espace de rédaction avec compteur, un brouillon enregistré
// automatiquement dans un document `production`, des vérifications de FORME, la comparaison avec des exemples des leçons après
// rédaction, une grille d'auto-évaluation cochée par l'apprenant, l'historique des productions du sujet, et la gestion visible d'un conflit.
import { h, brut, NB, fr, jaFurigana } from '../../dom.js';
import { bouton, lien, note, caseACocher } from '../../composants-app.js';
import { decouper } from '../../../../core/dictionnaire.js';
import { sujetPar, compter, verifier, eclairageParCritere, CRITERES, ETIQUETTE, TEXTE_MAX, CORR_MAX, segmentDeDoc, docDeSegment, inconnusDuTexte, consigneCorrection, modeleDuPoint, sujetDeLecon } from './logique.js';
import { chargerBase, chargerDicoAtelier } from './modeles.js';
import { correcteurDisponible, demanderCorrection } from './correction.js';

const heure = (t) => { try { return new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
const quand = (t) => { try { return new Date(t).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }); } catch { return ''; } };
export const adresseProduction = (id) => `#/atelier/production/${segmentDeDoc(id)}`;
export const DELAI_BROUILLON = 4000;

/** Productions de l'apprenant (documents `production`), les plus récentes d'abord. */
export const listerProductions = (ctx, o) => ctx.docs.lister('production', o);

async function copier(texte, cible) {
  try { await navigator.clipboard.writeText(texte); cible.textContent = 'Copiée.'; } catch { cible.textContent = 'Copie impossible ici : sélectionnez le texte et copiez-le.'; }
}

/**
 * @param {any} ctx @param {string|null} sid identifiant de sujet (`libre`, `n4-journee`, `unite-12`) @param {string|null} seg segment d'un document
 */
export function vueEcriture(ctx, sid, seg) {
  const h1 = h('h1', { tabindex: '-1' }, 'Écrire');
  const corps = h('div', { class: 'atelier-corps' }, h('p', { class: 'chargement', role: 'status' }, h('span', { class: 'chargement-trait', 'aria-hidden': 'true' }), 'Ouverture de l’écritoire…'));
  const element = h('div', { class: 'vue vue-atelier atelier-ecriture' }, h1, corps);
  const etat = { fin: () => {}, maj: () => {} };
  (async () => {
    let doc = null;
    if (seg) {
      const id = docDeSegment(seg);
      doc = id ? await ctx.docs.lire(id) : null;
      if (!doc || doc.type !== 'production' || !doc.data || doc.data.genre === 'conversation') { corps.replaceChildren(h('p', {}, 'Cette production n’existe pas (ou plus).'), lien('#/atelier', '← Retour à l’atelier')); return; }
      sid = doc.data.sujet;
    }
    let suj = sid && sid !== 'libre' ? sujetPar(sid) : null;
    const mUnite = /^unite-(\d{1,3})$/.exec(sid ?? '');
    if (!suj && mUnite) suj = sujetDeLecon(await chargerBase(ctx), Number(mUnite[1]));
    if (!suj && mUnite) { corps.replaceChildren(h('p', {}, 'Cette leçon n’a pas de point de grammaire à viser (bilan de module, par exemple) : choisissez une autre leçon ou un sujet.'), lien('#/atelier', '← Retour à l’atelier')); return; }
    if (!suj && sid !== 'libre') { corps.replaceChildren(h('p', {}, 'Ce sujet n’existe pas.'), lien('#/atelier', '← Retour à l’atelier')); return; }
    Object.assign(etat, await monter(ctx, { h1, corps, suj, sid, doc }));
  })().catch((e) => { corps.replaceChildren(note({ type: 'erreur', texte: `L’écritoire n’a pas pu s’ouvrir${NB}: ${e.message}.` }), lien('#/atelier', '← Retour à l’atelier')); });
  return { titre: 'Écrire · Atelier', element, fin: () => etat.fin(), maj: () => etat.maj() };
}

async function monter(ctx, { h1, corps, suj, sid, doc }) {
  const libre = !suj;
  const niveau = suj?.lv ?? 'N4';
  const toutes = await listerProductions(ctx);
  const duSujet = () => toutes.filter((d) => d.data?.sujet === sid && d.data?.genre !== 'conversation');
  // Sans document demandé : le dernier brouillon du sujet est repris (jamais d'écrasement : on le modifie à partir de sa version).
  let courant = doc ?? duSujet().find((d) => d.data.etat === 'brouillon') ?? null;
  let conflitActif = !!courant?.conflits?.length;
  const titreDe = () => (suj ? suj.t : (champTitre?.value.trim() || courant?.data?.titre || 'Texte libre'));
  h1.textContent = suj ? suj.t : (courant?.data?.titre || 'Texte libre'); document.title = `${h1.textContent} · Atelier · KOTONOHA`;

  // ——— Zone d'écriture ———
  const champTitre = libre ? h('input', { id: 'atelier-titre', class: 'fld-input', type: 'text', maxlength: '80', autocomplete: 'off', lang: 'ja' }) : null;
  if (champTitre) champTitre.value = courant?.data?.titre && courant.data.titre !== 'Texte libre' ? courant.data.titre : '';
  const zone = h('textarea', { id: 'atelier-texte', class: 'atelier-saisie', rows: '14', lang: 'ja', spellcheck: 'false', maxlength: String(TEXTE_MAX), 'aria-describedby': 'atelier-compteur atelier-brouillon' });
  zone.value = courant?.data?.texte ?? '';
  const compteur = h('p', { id: 'atelier-compteur', class: 'atelier-compteur', 'aria-live': 'polite' });
  const statut = h('p', { id: 'atelier-brouillon', class: 'aide-courte', role: 'status' });
  const majCompteur = () => {
    const n = compter(zone.value);
    compteur.textContent = `${n.toLocaleString('fr-FR')} caractère${n > 1 ? 's' : ''}${suj?.len ? ` · objectif ${suj.len[0]} à ${suj.len[1]}` : ''}`;
  };
  majCompteur();

  // ——— Enregistrement (brouillon automatique) ———
  let sale = false, enCours = false, relance = false, minuteur = 0;
  const donnees = (extra = {}) => ({ sujet: sid, titre: titreDe(), niveau, texte: zone.value.trim(), longueur: compter(zone.value), grille: lireGrille(), corr: corrZone.value.trim(), etat: courant?.data?.etat ?? 'brouillon', ...extra });
  const sauver = async (extra = {}) => {
    if (conflitActif) return false;
    if (enCours) { relance = true; return false; }
    if (!zone.value.trim() && !courant) return false;
    enCours = true; relance = false;
    try {
      const data = donnees(extra);
      const r = courant ? await ctx.docs.modifier(courant.id, data, { depuis: courant.obj }) : await ctx.docs.creer('production', data);
      courant = await ctx.docs.lire(r.id);
      sale = false;
      statut.textContent = r.saved ? `Enregistré à ${heure(ctx.maintenant())}.` : 'Gardé en attente d’enregistrement sur cet appareil.';
      toutes.splice(0, toutes.length, ...(await listerProductions(ctx)));
      majHistorique();
      return true;
    } catch (e) {
      if (e.code === 'trop-long') statut.textContent = 'Ce texte est trop long pour être enregistré.';
      else if (e.code === 'blocked' || e.code === 'read-only') statut.textContent = 'Pas encore enregistré : des actions précédentes sont en attente. Nouvel essai dans un instant.';
      else ctx.echec(e);
      return false;
    } finally { enCours = false; if (relance && sale) minuteur = setTimeout(sauver, 1500); }
  };
  const planifier = (delai = DELAI_BROUILLON) => { sale = true; statut.textContent = 'Modifications non enregistrées…'; clearTimeout(minuteur); minuteur = setTimeout(sauver, delai); };
  zone.addEventListener('input', () => { majCompteur(); planifier(); });
  zone.addEventListener('blur', () => { if (sale) { clearTimeout(minuteur); sauver(); } });
  champTitre?.addEventListener('input', () => planifier());

  // ——— Vérifications de forme ———
  const zoneVerifs = h('div', { id: 'atelier-verifs', class: 'atelier-verifs', 'aria-live': 'polite' });
  let derniers = [];
  const rendreVerifs = (verifs, enTete = '') => {
    derniers = verifs;
    zoneVerifs.replaceChildren(
      h('ul', { class: 'atelier-liste-verifs' }, ...verifs.map((v) => h('li', { class: `v-${v.k}` }, h('span', { class: 'v-badge', 'aria-hidden': 'true' }, ETIQUETTE[v.k][0]), h('span', { class: 'sr' }, `${ETIQUETTE[v.k][1]}${NB}: `), v.t))),
      h('p', { class: 'aide-courte' }, `Vérifications automatiques de la forme uniquement : elles ne corrigent ni la grammaire ni le sens.${enTete}`));
    majEclairage();
  };
  const verifierForme = async () => {
    if (!zone.value.trim()) { zoneVerifs.replaceChildren(h('p', { class: 'aide-courte' }, 'Écrivez d’abord quelques phrases.')); return; }
    rendreVerifs(verifier(zone.value, suj));
    try {
      const dico = await chargerDicoAtelier(ctx);
      rendreVerifs(verifier(zone.value, suj, { inconnus: inconnusDuTexte(decouper, dico, zone.value) }));
    } catch { rendreVerifs(verifier(zone.value, suj), ' Le dictionnaire n’a pas pu être chargé : les mots inconnus n’ont pas été recherchés.'); }
  };

  // ——— Grille d'auto-évaluation (locale : cochée par l'apprenant) ———
  const cases = new Map();
  const eclairages = new Map();
  const grilleInit = courant?.data?.grille ?? {};
  const lireGrille = () => Object.fromEntries(CRITERES.map((c) => [c.id, !!cases.get(c.id)?.input.checked]));
  const grille = h('ul', { class: 'atelier-grille-criteres' }, ...CRITERES.map((c) => {
    const k = caseACocher(`atelier-crit-${c.id}`, c.libelle, !!grilleInit[c.id], () => planifier(1200));
    cases.set(c.id, k);
    const ecl = h('span', { class: 'aide-courte atelier-eclairage' });
    eclairages.set(c.id, ecl);
    return h('li', {}, k.element, c.auto ? ecl : null);
  }));
  const majEclairage = () => {
    const m = eclairageParCritere(derniers);
    for (const c of CRITERES) {
      const e = eclairages.get(c.id); if (!c.auto) continue;
      e.textContent = m[c.auto] ? (m[c.auto] === 'ok' ? 'Vérification automatique : rien à signaler.' : 'Vérification automatique : à relire (voir les vérifications).') : '';
    }
  };

  // ——— Comparaison avec le modèle (après rédaction) ———
  const zoneModele = h('section', { class: 'atelier-bloc atelier-modele', id: 'atelier-modele', 'aria-labelledby': 'atelier-modele-t', tabindex: '-1', hidden: true });
  const afficherModele = async () => {
    zoneModele.hidden = false;
    zoneModele.replaceChildren(h('h2', { id: 'atelier-modele-t' }, 'Comparer avec des modèles'), h('p', { class: 'chargement', role: 'status' }, 'Recherche des exemples dans les leçons…'));
    zoneModele.focus();
    try {
      const base = suj?.g?.length ? await chargerBase(ctx) : null;
      const blocs = (suj?.g ?? []).map((g, i) => {
        const m = modeleDuPoint(base, g, suj.u?.[i] ?? null);
        const hit = ((suj.m && suj.m[i]) || [g]).some((x) => zone.value.includes(x));
        return h('article', { class: 'atelier-modele-point' },
          h('h3', {}, `〜${g}`, h('span', { class: 'etiquette' }, hit ? 'repéré dans votre texte' : 'pas repéré dans votre texte')),
          m ? [h('p', { class: 'aide-courte' }, `Enseigné dans la leçon ${m.unite}${NB}: `, h('a', { class: 'lnk', href: `#/lecon/${m.unite}` }, 'ouvrir la leçon'), m.sens ? ` · ${m.sens}` : ''),
            h('ul', { class: 'atelier-exemples' }, ...m.exemples.map((e) => h('li', {}, jaFurigana(e.jp, 'p', { class: 'atelier-ex-jp' }), h('p', { class: 'aide-courte' }, e.fr))))]
            : h('p', { class: 'aide-courte' }, 'Aucun exemple de leçon trouvé pour ce point.'));
      });
      zoneModele.replaceChildren(h('h2', { id: 'atelier-modele-t' }, 'Comparer avec des modèles'),
        h('p', { class: 'aide-courte' }, suj?.g?.length ? 'Ces exemples viennent des leçons de KOTONOHA : ils montrent la structure visée, pas une « bonne réponse » à votre sujet. Relisez votre texte à côté, puis cochez la grille.' : 'Un texte libre n’a pas de modèle : relisez-vous avec la grille ci-dessous.'),
        ...blocs);
    } catch (e) { zoneModele.replaceChildren(h('h2', { id: 'atelier-modele-t' }, 'Comparer avec des modèles'), note({ type: 'erreur', texte: `Les exemples des leçons n’ont pas pu être chargés${NB}: ${e.message}.` })); }
  };
  const comparer = async () => {
    if (!zone.value.trim()) { statut.textContent = 'Écrivez votre texte avant de le comparer.'; zone.focus(); return; }
    clearTimeout(minuteur);
    await sauver({ etat: 'termine' });
    await afficherModele();
  };
  if (courant?.data?.etat === 'termine') afficherModele().catch(() => {});

  // ——— Correction externe : point d'extension, absent par défaut ———
  const corrZone = h('textarea', { id: 'atelier-corr', class: 'fld-input', rows: '6', maxlength: String(CORR_MAX) });
  corrZone.value = courant?.data?.corr ?? '';
  const zoneConsigne = h('div', { class: 'atelier-consigne-copie' });
  const msgCorr = h('p', { class: 'aide-courte', role: 'status', id: 'atelier-corr-retour' });
  const boutonsCorr = [];
  if (correcteurDisponible()) {
    boutonsCorr.push(bouton('Demander une correction', 'btn-principal', async () => {
      if (!zone.value.trim()) { msgCorr.textContent = 'Écrivez d’abord votre texte.'; return; }
      msgCorr.textContent = 'Correction en cours…';
      try { corrZone.value = await demanderCorrection(zone.value.trim(), { sujet: suj?.t ?? null, niveau, points: suj?.g ?? [] }); msgCorr.textContent = 'Correction reçue.'; planifier(500); } catch (e) { msgCorr.textContent = `La correction n’a pas pu être obtenue${NB}: ${e.message}.`; }
    }));
  }
  boutonsCorr.push(bouton('Préparer une consigne à copier', 'btn-secondaire', () => {
    if (!zone.value.trim()) { zoneConsigne.replaceChildren(h('p', { class: 'aide-courte' }, 'Écrivez d’abord votre texte.')); return; }
    const p = consigneCorrection(zone.value.trim(), suj, niveau), m = h('span', { class: 'aide-courte', role: 'status' });
    const ta = h('textarea', { readonly: true, rows: '8', class: 'fld-input', 'aria-label': 'Consigne à copier' }); ta.value = p;
    zoneConsigne.replaceChildren(ta, h('div', { class: 'barre-actions' }, bouton('Copier la consigne', 'btn-secondaire', () => copier(p, m)), m));
  }));
  const enregCorr = bouton('Enregistrer la correction reçue', 'btn-secondaire', async () => {
    if (!corrZone.value.trim()) { msgCorr.textContent = 'Collez d’abord la correction.'; return; }
    clearTimeout(minuteur); if (await sauver()) msgCorr.textContent = 'Correction enregistrée avec le texte.';
  });

  // ——— Historique des productions du sujet ———
  const histo = h('ul', { class: 'atelier-histo' });
  const majHistorique = () => {
    const l = duSujet();
    histo.replaceChildren(...(l.length ? l.map((d) => h('li', { class: d.id === courant?.id ? 'courante' : '' },
      h('a', { href: adresseProduction(d.id), class: 'lnk', ...(d.id === courant?.id ? { 'aria-current': 'page' } : {}) }, quand(d.t)),
      h('span', { class: 'aide-courte' }, ` · ${d.data.longueur ?? 0} caractères · ${d.data.etat === 'termine' ? 'terminée' : 'brouillon'}${d.conflits?.length ? ' · en conflit' : ''}`))) : [h('li', { class: 'aide-courte' }, 'Aucune production enregistrée pour ce sujet.')]));
  };
  majHistorique();

  // ——— Conflit ———
  const zoneConflit = h('div', { class: 'atelier-zone-conflit' });
  const majConflit = () => {
    conflitActif = !!courant?.conflits?.length;
    if (!conflitActif) { zoneConflit.replaceChildren(); zone.readOnly = false; return; }
    const versions = [{ obj: courant.obj, t: courant.t, data: courant.data }, ...courant.conflits].sort((a, b) => b.t - a.t || (a.obj < b.obj ? -1 : 1));
    const resoudre = async (data, msg) => { try { const r = await ctx.docs.resoudre(courant.id, data); ctx.confirmer(r, msg); courant = await ctx.docs.lire(courant.id); zone.value = courant.data.texte ?? ''; corrZone.value = courant.data.corr ?? ''; majCompteur(); majConflit(); majHistorique(); } catch (e) { ctx.echec(e); } };
    zoneConflit.replaceChildren(h('section', { class: 'atelier-conflit', 'aria-labelledby': 'atelier-conflit-t' },
      h('h2', { id: 'atelier-conflit-t' }, 'Cette production existe en deux versions'),
      note({ type: 'avertissement', texte: 'Elle a été modifiée sur deux appareils sans connexion. Rien n’a été écrasé et l’enregistrement automatique est en pause : gardez une version, ou écrivez la fusion dans la zone ci-dessous puis enregistrez-la.' }),
      h('div', { class: 'atelier-versions' }, ...versions.map((v, k) => h('article', { class: 'atelier-version', 'aria-labelledby': `atelier-v${k}` },
        h('h3', { id: `atelier-v${k}` }, `Version ${k + 1}${k === 0 ? ' (la plus récente)' : ''}`),
        h('p', { class: 'aide-courte' }, `Enregistrée le ${quand(v.t)} · ${v.data.longueur ?? compter(v.data.texte)} caractères`),
        h('p', { class: 'atelier-version-texte', lang: 'ja' }, brut(String(v.data.texte ?? ''))),
        bouton(`Garder la version ${k + 1}`, 'btn-secondaire', () => resoudre(v.data, 'Conflit résolu : version gardée (l’autre reste dans l’historique).'))))),
      h('div', { class: 'barre-actions' }, bouton('Enregistrer le texte de la zone comme fusion', 'btn-principal', () => resoudre(donnees({ etat: courant.data.etat }), 'Versions fusionnées : le conflit est résolu.')))));
  };

  // ——— Actions et mise en page ———
  const trash = bouton('Mettre à la corbeille', 'btn-discret', async () => {
    if (!courant) { statut.textContent = 'Rien à mettre à la corbeille : cette rédaction n’est pas encore enregistrée.'; return; }
    try {
      const id = courant.id, r = await ctx.docs.corbeille(id);
      if (!r.saved) { ctx.confirmer(r, ''); return; }
      clearTimeout(minuteur); sale = false;
      window.KDS.toast(fr('Production mise à la corbeille.'), { type: 'succes', action: { libelle: 'Annuler', run: async () => { try { await ctx.docs.restaurer(id); location.hash = adresseProduction(id); } catch (e) { ctx.echec(e); } } } });
      location.hash = '#/atelier';
    } catch (e) { ctx.echec(e); }
  });
  const nouvelle = bouton('Nouvelle rédaction', 'btn-discret', async () => {
    clearTimeout(minuteur); if (sale) await sauver();
    courant = null; sale = false; zone.value = ''; corrZone.value = ''; if (champTitre) champTitre.value = '';
    cases.forEach((c) => { c.input.checked = false; }); derniers = []; majEclairage(); zoneVerifs.replaceChildren(); zoneModele.hidden = true; zoneConflit.replaceChildren(); conflitActif = false;
    majCompteur(); majHistorique(); statut.textContent = 'Nouvelle feuille.'; zone.focus();
  });

  const aides = suj ? h('section', { class: 'atelier-bloc atelier-consigne', 'aria-labelledby': 'atelier-consigne-t' },
    h('h2', { id: 'atelier-consigne-t' }, 'Consigne'), h('p', {}, suj.c),
    h('p', { class: 'aide-courte' }, `${suj.lv} · ${suj.len[0]} à ${suj.len[1]} caractères`),
    h('h3', {}, 'Points visés'),
    h('ul', { class: 'atelier-points' }, ...suj.g.map((g, i) => { const n = suj.u?.[i]; return h('li', {}, h('span', { lang: 'ja', class: 'atelier-point' }, `〜${g}`), n ? [' · ', h('a', { class: 'lnk', href: `#/lecon/${n}` }, `leçon ${n}`)] : ''); })),
    h('p', { class: 'aide-courte' }, `Registre conseillé : ${suj.lv === 'N2' ? 'forme neutre (だ・である) pour un texte argumenté, ou です・ます, mais un seul des deux' : 'です・ます, du début à la fin'}.`))
    : h('section', { class: 'atelier-bloc atelier-consigne', 'aria-labelledby': 'atelier-consigne-t' }, h('h2', { id: 'atelier-consigne-t' }, 'Texte libre'), h('p', {}, 'Écrivez sur le sujet de votre choix. La grille et les vérifications de forme restent disponibles ; il n’y a pas d’objectif de longueur.'));

  corps.replaceChildren(
    h('p', { class: 'fil' }, lien('#/atelier', '← Retour à l’atelier')),
    zoneConflit,
    h('div', { class: 'atelier-ecritoire' },
      h('div', { class: 'atelier-lateral' }, aides),
      h('div', { class: 'atelier-bureau' },
        h('div', { class: 'atelier-genko' },
          libre ? h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'atelier-titre' }, 'Titre (facultatif)'), champTitre) : null,
          h('label', { class: 'fld-label', for: 'atelier-texte' }, 'Votre texte, en japonais'),
          h('div', { class: 'atelier-feuille' }, zone), compteur, statut,
          h('div', { class: 'barre-actions' }, bouton('Vérifier la forme', 'btn-secondaire', verifierForme), bouton('Enregistrer', 'btn-secondaire', async () => { clearTimeout(minuteur); if (zone.value.trim()) { if (await sauver()) ctx.notifier('Production enregistrée.'); } else statut.textContent = 'Le texte est vide.'; }), bouton('Terminer et comparer', 'btn-principal', comparer))))),
    h('section', { class: 'atelier-bloc', 'aria-labelledby': 'atelier-verifs-t' }, h('h2', { id: 'atelier-verifs-t' }, 'Vérifications de forme'), zoneVerifs, h('p', { class: 'aide-courte' }, 'Appuyez sur « Vérifier la forme » : longueur, registre, ponctuation, espaces, particule doublée, points visés, kanji.')),
    zoneModele,
    h('section', { class: 'atelier-bloc atelier-grille', 'aria-labelledby': 'atelier-grille-t' }, h('h2', { id: 'atelier-grille-t' }, 'Ma grille d’auto-évaluation'),
      h('p', { class: 'aide-courte' }, 'Vous cochez vous-même : KOTONOHA ne note pas votre texte. Les remarques automatiques éclairent seulement certains critères.'), grille),
    h('section', { class: 'atelier-bloc', 'aria-labelledby': 'atelier-corr-t' }, h('h2', { id: 'atelier-corr-t' }, 'Correction détaillée'),
      correcteurDisponible() ? h('p', { class: 'aide-courte' }, 'Un correcteur externe est connecté : il reçoit votre texte seulement quand vous le demandez.')
        : note({ type: 'info', texte: 'Aucun correcteur n’est connecté à KOTONOHA : votre texte n’est envoyé nulle part et n’est pas corrigé automatiquement. Vous pouvez préparer une consigne à copier dans un assistant de votre choix, ou remettre le texte à un enseignant, puis coller ici la correction reçue.' }),
      h('div', { class: 'barre-actions' }, ...boutonsCorr), zoneConsigne,
      h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'atelier-corr' }, 'Correction reçue (conservée avec le texte)'), corrZone),
      h('div', { class: 'barre-actions' }, enregCorr), msgCorr),
    h('section', { class: 'atelier-bloc', 'aria-labelledby': 'atelier-histo-t' }, h('h2', { id: 'atelier-histo-t' }, `Mes productions${suj ? ` sur « ${suj.t} »` : ' libres'}`), histo,
      h('div', { class: 'barre-actions' }, nouvelle, trash)));
  majConflit();
  zone.focus({ preventScroll: true });
  return {
    fin: () => { clearTimeout(minuteur); if (sale && !conflitActif) sauver(); },
    maj: async () => { try { if (courant && !enCours) { const d = await ctx.docs.lire(courant.id); if (d?.conflits?.length && !conflitActif) { courant = d; majConflit(); } } } catch { /* mise à jour au prochain changement */ } },
  };
}
