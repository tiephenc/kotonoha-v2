// KOTONOHA 2 · espace Vocabulaire (#/vocab…) : le casier de fiches. Le hub, les listes par fréquence (JMdict) et par leçon, le registre
// d'une liste, la fiche d'un mot, la recherche, les séances (sept modes) et leurs réglages. Tout état d'un mot est DÉRIVÉ du journal
// (moteur de consolidation) ; toute réponse est une opération `answer` de l'espace de noms `vocab:`.
// Adresses : #/vocab · /freq · /lecons[/n4] · /liste/jm-01 · /lecon/12 · /mot/<id> · /chercher · /seance · /seance/<mode>/<source> · /reprise
import { h, jaFurigana } from '../../dom.js';
import { note } from '../../composants-app.js';
import { hashPour, etiquetteLecon } from '../../routeur.js';
import { lire as dire, voixJaponaise, VITESSE_LENTE } from '../../voix.js';
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { enregistrerReponse } from '../../../../app/reponses.js';
import { derive } from '../../../../core/derive.js';
import { consolidate } from '../../../../core/consolidation.js';
import { jourLocal } from '../../../../core/revision.js';
import { nouvelleGraine } from '../../../../core/melange.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { ankiDe } from '../../anki-etat.js';
import { chargerMots, MENTION_JMDICT } from './donnees.js';
import {
  ETATS, LIBELLE_ETAT, EXPLICATION_ETAT, MODES, JETONS_MODES, SENS, TAILLES_SERIE, NOUVEAUX_PAR_JOUR, REGLAGES_DEFAUT, SOURCE_VALIDE, SOURCES_GENERALES, TITRE_SOURCE,
  idJournal, indexerFacettes, etatMot, bilanEtats, rechercher, plageDeListe, resoudreSource, choisirMotsSeance, creerQuestion, evaluerSaisie, nouveauxDuJour,
  jetonReprise, lireJetonReprise,
} from './logique.js';

const NIVEAUX = ['N5', 'N4', 'N3', 'N2', 'N1'];
const PAGE = 60;
const GLYPHE = { nouveau: '○', 'en-cours': '◐', maitrise: '●', 'a-revoir': '△' };
const fixer = (el, k, v) => { el.style.setProperty(k, String(v)); return el; };
const lien = (hash, contenu, classe = 'lnk', extra = {}) => h('a', { class: classe, href: hash, ...extra }, contenu);
const bouton = (texte, classe, run, extra = {}) => h('button', { type: 'button', class: `btn ${classe}`, on: { click: run }, ...extra }, texte);
const adresseMot = (id) => `#/vocab/mot/${id}`;
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

/** Mot japonais, avec sa lecture en ruby quand il contient des kanji (le masquage des furigana est une règle CSS du site). */
function motJa(m, { lecture = true } = {}) {
  const base = lecture && m.kanji && m.lecture !== m.mot ? h('ruby', {}, m.mot, h('rp', {}, '('), h('rt', {}, m.lecture), h('rp', {}, ')')) : m.mot;
  return h('span', { lang: 'ja', class: 'vo-mot' }, base);
}
const etiquetteEtat = (e) => h('span', { class: 'vo-etat', 'data-etat': e }, h('span', { class: 'vo-glyphe', 'aria-hidden': 'true' }, GLYPHE[e]), LIBELLE_ETAT[e]);

/** Frise des états d'un lot de mots : quatre segments proportionnels, décrits en toutes lettres. */
function frise(b) {
  const texte = `${pluriel(b.nouveau, 'nouveau', 'nouveaux')}, ${b['en-cours']} en cours, ${pluriel(b.maitrise, 'maîtrisé', 'maîtrisés')}, ${b['a-revoir']} à revoir`;
  const el = h('span', { class: 'vo-frise', role: 'img', 'aria-label': texte });
  for (const e of ETATS) el.append(fixer(h('span', { class: 'vo-seg', 'data-etat': e }), '--n', b[e]));
  return el;
}
const resumeBilan = (b) => `${pluriel(b.total, 'mot', 'mots')} : ${b['a-revoir']} à revoir, ${b['en-cours']} en cours, ${pluriel(b.maitrise, 'maîtrisé', 'maîtrisés')}, ${pluriel(b.nouveau, 'nouveau', 'nouveaux')}`;

export function vue(ctx, r) {
  const racine = h('div', { class: 'vue vue-vocab' });
  const titre = h('h1', { tabindex: '-1' }, 'Vocabulaire');
  const corps = h('div', { class: 'vo-corps' });
  const args = r?.args ?? [];
  const sousVue = args[0] ?? 'hub';
  let vivant = true, arret = null, rafraichir = null, pagehide = () => {}, D = null, resultats = () => {};
  const surVisibilite = () => { if (document.visibilityState === 'hidden') pagehide(); };
  const v = { titre: 'Vocabulaire', element: racine,
    fin: () => { pagehide(); vivant = false; arret?.(); document.removeEventListener('visibilitychange', surVisibilite); },
    maj: () => { if (vivant && rafraichir) rafraichir(); } };
  document.addEventListener('visibilitychange', surVisibilite);
  const poserTitre = (t, titreVue = 'Vocabulaire') => { titre.textContent = titreVue; v.titre = t; if (vivant) document.title = `${t} · KOTONOHA`; };

  // ——— Données dérivées du journal ———
  const jour = () => jourLocal(ctx.maintenant());
  const index = () => { try { return indexerFacettes(consolidate(ctx.journal.derived, { dayOf: jourLocal }).facets); } catch { return new Map(); } };
  const reglages = () => ({
    nouveaux: lirePref(ctx.journal, 'vocab.nouveaux', REGLAGES_DEFAUT.nouveaux), ordre: lirePref(ctx.journal, 'vocab.ordre', REGLAGES_DEFAUT.ordre),
    sens: lirePref(ctx.journal, 'vocab.sens', REGLAGES_DEFAUT.sens), taille: lirePref(ctx.journal, 'vocab.taille', REGLAGES_DEFAUT.taille),
    ecrire: lirePref(ctx.journal, 'vocab.ecrire', REGLAGES_DEFAUT.ecrire), auto: lirePref(ctx.journal, 'vocab.auto', REGLAGES_DEFAUT.auto), romaji: lirePref(ctx.journal, 'vocab.romaji', REGLAGES_DEFAUT.romaji),
  });
  const ecrirePref = async (cle, val) => { try { await reglerPref(ctx.journal, cle, val); return true; } catch (e) { ctx.echec?.(e); return false; } };

  const nav = () => {
    const entrees = [['hub', 'Le casier', hashPour('vocab')], ['freq', 'Par fréquence', hashPour('vocab', 'freq')], ['lecons', 'Par leçon', hashPour('vocab', 'lecons')], ['chercher', 'Chercher', hashPour('vocab', 'chercher')], ['seance', 'Séances', hashPour('vocab', 'seance')]];
    const groupe = { liste: 'freq', lecon: 'lecons', reprise: 'seance', mot: 'hub' }[sousVue] ?? sousVue;
    return h('nav', { class: 'vo-nav', 'aria-label': 'Sections du vocabulaire' }, h('ul', {},
      ...entrees.map(([k, t, a]) => h('li', {}, h('a', { href: a, ...(k === groupe ? { 'aria-current': 'page' } : {}) }, t))),
      h('li', {}, h('a', { href: hashPour('anki') }, 'Fiches Anki'))));
  };
  const pied = () => h('footer', { class: 'vo-pied' },
    h('p', { class: 'aide-courte', id: 'vo-licence' }, MENTION_JMDICT, ' ', h('a', { class: 'lnk', href: 'https://www.edrdg.org/edrdg/licence.html', rel: 'noopener noreferrer' }, 'edrdg.org')),
    h('p', { class: 'aide-courte' }, 'Les états des mots (nouveau, en cours, maîtrisé, à revoir) sont calculés à partir de vos réponses enregistrées ; rien n’est stocké à part.'));
  racine.append(titre, nav(), corps, pied());
  corps.append(h('p', { class: 'chargement', role: 'status' }, h('span', { class: 'chargement-trait', 'aria-hidden': 'true' }), 'Ouverture du casier…'));

  const erreur = (e) => {
    corps.replaceChildren(note({ type: 'erreur', texte: `Le vocabulaire n’a pas pu être ouvert. Vos données ne sont pas touchées. Détail : ${e?.message ?? 'inconnu'}` }),
      h('p', {}, bouton('Réessayer', 'btn-principal', () => { ctx._motsVocab = null; location.reload(); })));
  };

  // ——— Éléments communs ———
  const ligneMot = (m, idx, j) => {
    const e = etatMot(idx, m.id, j);
    return h('li', { class: 'vo-ligne', 'data-etat': e },
      h('a', { class: 'vo-lien', href: adresseMot(m.id) }, motJa(m), h('span', { class: 'vo-sens' }, h('span', { class: 'vo-lect', lang: 'ja' }, m.lecture), ' ', m.sens), etiquetteEtat(e)));
  };

  /** Registre : liste filtrable et paginée de mots. */
  function registre(mots, idx, j, vide) {
    let filtre = 'tous', nb = PAGE;
    const liste = h('ol', { class: 'vo-registre' });
    const suite = h('p', { class: 'barre-actions' });
    const compte = h('p', { class: 'aide-courte', role: 'status', 'aria-live': 'polite' });
    const puces = h('div', { class: 'vo-filtres', role: 'group', 'aria-label': 'Filtrer par état' });
    const rendre = () => {
      const vus = filtre === 'tous' ? mots : mots.filter((m) => etatMot(idx, m.id, j) === filtre);
      liste.replaceChildren(...(vus.length ? vus.slice(0, nb).map((m) => ligneMot(m, idx, j)) : [h('li', { class: 'vo-vide' }, filtre === 'tous' ? vide : `Aucun mot « ${LIBELLE_ETAT[filtre].toLowerCase()} » dans cette liste.`)]));
      compte.textContent = `${pluriel(Math.min(nb, vus.length), 'mot affiché', 'mots affichés')} sur ${vus.length}.`;
      suite.replaceChildren(...(vus.length > nb ? [bouton(`Afficher les ${Math.min(PAGE, vus.length - nb)} suivants`, 'btn-secondaire', () => { const avant = nb; nb += PAGE; rendre(); liste.querySelectorAll('.vo-lien')[avant]?.focus(); })] : []));
      puces.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === filtre)));
    };
    for (const [f, t] of [['tous', 'Tous'], ...ETATS.map((e) => [e, LIBELLE_ETAT[e]])]) puces.append(h('button', { type: 'button', class: 'vo-puce', 'data-f': f, 'aria-pressed': 'false', on: { click: () => { filtre = f; nb = PAGE; rendre(); } } }, t));
    rendre();
    return h('div', { class: 'vo-registre-bloc' }, puces, compte, liste, suite);
  }

  const tiroir = (glyphe, nom, detail, href, pied_) => h('a', { class: 'vo-tiroir', href },
    h('span', { class: 'vo-plaque' }, h('span', { class: 'vo-plaque-glyphe', lang: 'ja', 'aria-hidden': 'true' }, glyphe), h('span', { class: 'vo-plaque-nom' }, nom)),
    h('span', { class: 'vo-tiroir-detail' }, detail), h('span', { class: 'vo-tiroir-pied' }, pied_), h('span', { class: 'vo-poignee', 'aria-hidden': 'true' }));

  // ——— Recherche ———
  function formulaireRecherche() {
    const champ = h('input', { type: 'search', id: 'vo-q', class: 'fld-input', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'vo-q-aide' });
    champ.value = ctx._vocabRecherche ?? '';
    return h('form', { class: 'vo-recherche', role: 'search', on: { submit: (e) => { e.preventDefault(); ctx._vocabRecherche = champ.value; if (sousVue === 'chercher') resultats(); else location.hash = hashPour('vocab', 'chercher'); } } },
      h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'vo-q' }, 'Chercher un mot'), champ, h('span', { class: 'fld-aide', id: 'vo-q-aide' }, 'Écriture, kana, rōmaji ou sens (français ou anglais).')),
      h('button', { type: 'submit', class: 'btn btn-principal' }, 'Chercher'));
  }
  function pageRecherche() {
    poserTitre('Chercher un mot', 'Chercher un mot');
    const sortie = h('div', { class: 'vo-resultats' });
    corps.replaceChildren(formulaireRecherche(), sortie);
    resultats = () => {
      const q = (ctx._vocabRecherche ?? '').trim();
      if (!q) { sortie.replaceChildren(h('p', { class: 'aide-courte', role: 'status' }, 'Tapez un mot japonais, sa lecture en kana ou en rōmaji, ou un sens.')); return; }
      const idx = index(), j = jour(), res = rechercher(D.mots, q, 80);
      sortie.replaceChildren(
        h('p', { role: 'status', 'aria-live': 'polite', class: 'aide-courte' }, res.length ? `${res.length}${res.length === 80 ? ' premiers' : ''} résultat${res.length > 1 ? 's' : ''} pour « ${q} ».` : `Aucun résultat pour « ${q} ». Essayez un autre mot, la lecture en kana ou un mot du sens.`),
        ...(res.length ? [h('ol', { class: 'vo-registre' }, ...res.map((m) => ligneMot(m, idx, j)))] : []));
    };
    resultats();
    document.getElementById('vo-q')?.focus({ preventScroll: true });
  }

  // ——— Hub : le casier ———
  function hub() {
    poserTitre('Vocabulaire');
    const idx = index(), j = jour();
    const fr_ = D.mots.filter((m) => m.lecons.length), jm = D.mots.filter((m) => m.listes.length);
    const bLec = bilanEtats(fr_, idx, j), bJm = bilanEtats(jm, idx, j), nRevoir = D.mots.filter((m) => etatMot(idx, m.id, j) === 'a-revoir').length;
    const ligneBilan = (nom, b) => h('tr', {}, h('th', { scope: 'row' }, nom), h('td', {}, String(b.total)), ...ETATS.map((e) => h('td', { 'data-etat': e }, String(b[e]))), h('td', { class: 'vo-td-frise' }, frise(b)));
    const reprise = lireJetonReprise(lirePref(ctx.journal, 'vocab.reprise', 'aucune'));
    const sRep = reprise ? resoudreSource(D, reprise.source, idx, j) : null;
    const barreReprise = reprise && sRep ? h('section', { class: 'vo-reprise', 'aria-labelledby': 'vo-reprise-t' },
      h('h2', { id: 'vo-reprise-t' }, 'Une séance attend'),
      h('p', {}, `${MODES[reprise.mode].titre}, ${sRep.titre} : étape ${reprise.pos + 1}.`),
      h('p', { class: 'barre-actions' }, lien(hashPour('vocab', 'reprise'), 'Reprendre', 'btn btn-principal'), bouton('Clore cette séance', 'btn-secondaire', async () => { await ecrirePref('vocab.reprise', 'aucune'); hub(); }))) : null;
    const ankiNb = h('span', { class: 'vo-tiroir-nb' }, 'Paquets importés sur cet appareil');
    corps.replaceChildren(...[
      h('p', { class: 'chapeau' }, 'Un casier de fiches : choisissez un tiroir, ouvrez le registre, puis entraînez-vous. Les mots viennent des leçons (sens en français) et des listes de fréquence JMdict (sens en anglais).'),
      barreReprise,
      formulaireRecherche(),
      h('section', { class: 'vo-casier', 'aria-label': 'Les tiroirs' },
        tiroir('頻', 'Par fréquence', `${D.listes.length || 24} listes, des plus courantes aux moins courantes`, hashPour('vocab', 'freq'), D.erreurJmv ? 'Listes indisponibles' : pluriel(jm.length, 'mot', 'mots')),
        tiroir('課', 'Par leçon', `${D.parLecon.length} leçons du parcours`, hashPour('vocab', 'lecons'), pluriel(fr_.length, 'mot', 'mots')),
        tiroir('札', 'À revoir', 'Les mots qui demandent un rappel', nRevoir ? `${hashPour('vocab', 'seance')}/reviser/revoir` : hashPour('vocab', 'seance'), pluriel(nRevoir, 'mot', 'mots')),
        tiroir('Ａ', 'Fiches Anki', 'Vos paquets importés : gestion et étude dans leur espace', hashPour('anki'), ankiNb)),
      D.erreurJmv ? note({ type: 'avertissement', texte: `Les listes de fréquence n’ont pas pu être lues : ${D.erreurJmv}. Les mots des leçons restent disponibles.` }) : null,
      h('section', { class: 'vo-livre', 'aria-labelledby': 'vo-livre-t' }, h('h2', { id: 'vo-livre-t' }, 'Votre registre'),
        h('table', { class: 'vo-table' }, h('caption', {}, 'Mots par état, selon vos réponses enregistrées'),
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Corpus'), h('th', { scope: 'col' }, 'Mots'), ...ETATS.map((e) => h('th', { scope: 'col' }, LIBELLE_ETAT[e])), h('th', { scope: 'col' }, 'Répartition'))),
          h('tbody', {}, ligneBilan('Leçons', bLec), ...(jm.length ? [ligneBilan('Fréquence', bJm)] : []))),
        h('dl', { class: 'vo-legende' }, ...ETATS.flatMap((e) => [h('dt', {}, etiquetteEtat(e)), h('dd', {}, EXPLICATION_ETAT[e])]))),
    ].filter(Boolean));
    ankiDe(ctx).brut().then((b) => { const n = b.notes.filter((x) => !b.masques.has(x.version)).length; if (vivant) ankiNb.textContent = n ? `${pluriel(n, 'fiche importée', 'fiches importées')}` : 'Aucune fiche importée pour l’instant'; })
      .catch(() => { if (vivant) ankiNb.textContent = 'Fiches non lisibles pour l’instant'; });
    rafraichir = hub;
  }

  // ——— Fréquence ———
  function pageFrequence() {
    poserTitre('Vocabulaire par fréquence', 'Par fréquence');
    const idx = index(), j = jour();
    if (!D.listes.length) { corps.replaceChildren(note({ type: 'avertissement', texte: `Les listes de fréquence ne sont pas disponibles${D.erreurJmv ? ` : ${D.erreurJmv}` : ''}.` }), h('p', {}, lien(hashPour('vocab'), 'Retour au casier'))); return; }
    corps.replaceChildren(
      h('p', { class: 'chapeau' }, 'Vingt-quatre tiroirs, du plus courant au moins courant (JMdict, bandes de fréquence nf01 à nf24). Les sens sont donnés en anglais, tels que dans le dictionnaire.'),
      h('div', { class: 'vo-casier vo-casier-liste' }, ...D.listes.map((L) => {
        const mots = L.motIds.map((i) => D.parId.get(i)), b = bilanEtats(mots, idx, j), p = plageDeListe(L.nom);
        return h('a', { class: 'vo-tiroir vo-tiroir-liste', href: `#/vocab/liste/${L.id}` },
          h('span', { class: 'vo-plaque' }, h('span', { class: 'vo-plaque-nombre' }, String(L.step)), h('span', { class: 'vo-plaque-nom' }, p ? `${p.de} à ${p.a}` : L.nom)),
          h('span', { class: 'vo-tiroir-detail' }, pluriel(mots.length, 'mot', 'mots')), frise(b), h('span', { class: 'vo-tiroir-pied' }, `${b['en-cours'] + b.maitrise + b['a-revoir']} travaillés`), h('span', { class: 'vo-poignee', 'aria-hidden': 'true' }));
      })));
    rafraichir = pageFrequence;
  }

  // ——— Leçons ———
  function pageLecons() {
    const niv = (args[1] ?? '').toUpperCase();
    const niveaux = NIVEAUX.filter((n) => D.parLecon.some((l) => l.niveau === n));
    const courant = niveaux.includes(niv) ? niv : (niveaux.includes('N4') ? 'N4' : niveaux[0]);
    poserTitre('Vocabulaire par leçon', 'Par leçon');
    const idx = index(), j = jour();
    const plaques = h('div', { class: 'vo-niveaux', role: 'group', 'aria-label': 'Niveau' }, ...niveaux.map((n) => h('a', { class: 'vo-niveau', href: `#/vocab/lecons/${n.toLowerCase()}`, ...(n === courant ? { 'aria-current': 'true' } : {}) }, n)));
    const lecons = D.parLecon.filter((l) => l.niveau === courant);
    corps.replaceChildren(h('p', { class: 'chapeau' }, 'Le vocabulaire de chaque leçon du parcours, avec ses sens en français.'), plaques,
      lecons.length ? h('ol', { class: 'vo-lecons' }, ...lecons.map((l) => {
        const mots = l.motIds.map((i) => D.parId.get(i)), b = bilanEtats(mots, idx, j);
        return h('li', {}, h('a', { class: 'vo-lecon', href: `#/vocab/lecon/${l.numero}` },
          h('span', { class: 'vo-lecon-num' }, etiquetteLecon(l.numero)), h('span', { class: 'vo-lecon-titre' }, l.titre ?? `Leçon ${etiquetteLecon(l.numero)}`), h('span', { class: 'vo-lecon-nb' }, pluriel(mots.length, 'mot', 'mots')), frise(b)));
      })) : h('p', { class: 'vo-vide' }, 'Aucune leçon avec du vocabulaire pour ce niveau.'));
    rafraichir = pageLecons;
  }

  // ——— Registre d'une liste ou d'une leçon ———
  function pageRegistre(source, retour) {
    const idx = index(), j = jour(), s = resoudreSource(D, source, idx, j);
    if (!s) { poserTitre('Liste introuvable', 'Liste introuvable'); corps.replaceChildren(note({ type: 'avertissement', texte: 'Cette liste n’existe pas.' }), h('p', {}, lien(retour, 'Retour'))); return; }
    poserTitre(s.titre, s.titre);
    const b = bilanEtats(s.mots, idx, j), seanceDe = (m) => `${hashPour('vocab', 'seance')}/${m}/${source}`;
    corps.replaceChildren(
      h('p', {}, lien(retour, '← Retour aux tiroirs')),
      h('section', { class: 'vo-entete-liste' }, h('p', { class: 'chapeau' }, resumeBilan(b)), frise(b),
        h('p', { class: 'barre-actions' }, lien(seanceDe('qcm'), 'S’entraîner (choix multiple)', 'btn btn-principal'), lien(seanceDe('apprendre'), 'Apprendre les nouveaux', 'btn btn-secondaire'), lien(seanceDe('flash'), 'Cartes à retourner', 'btn btn-secondaire'))),
      registre(s.mots, idx, j, 'Cette liste ne contient aucun mot.'));
    rafraichir = () => pageRegistre(source, retour);
  }

  // ——— Fiche d'un mot ———
  function exemplesDe(m) {
    const cles = [m.mot];
    if (m.kanji && m.mot.length >= 3 && /[ぁ-ん]$/.test(m.mot)) cles.push(m.mot.slice(0, -1));
    const out = [];
    for (const l of ctx.cat.lecons()) for (const g of l.grammaire) for (const e of g.exemples) {
      if (cles.some((c) => sansFurigana(e.jp).includes(c))) { out.push({ jp: e.jp, fr: e.fr, lecon: l.numero }); if (out.length >= 3) return out; }
    }
    return out;
  }
  function pageMot(id) {
    const m = D.parId.get(id);
    if (!m) { poserTitre('Mot introuvable', 'Mot introuvable'); corps.replaceChildren(note({ type: 'avertissement', texte: 'Cette fiche n’existe pas.' }), h('p', {}, lien(hashPour('vocab'), 'Retour au casier'))); return; }
    poserTitre(`${m.mot} · vocabulaire`, 'Fiche de mot');
    const idx = index(), j = jour(), e = etatMot(idx, m.id, j);
    let n = 0, ok = 0;
    for (const [s, x] of Object.entries(ctx.journal.view.learn)) if (s.startsWith(`kf:${idJournal(m.id)}#`)) { n += x.n; ok += x.ok; }
    const statut = h('p', { class: 'aide-courte', role: 'status', 'aria-live': 'polite' });
    const parler = (vitesse) => {
      if (!voixJaponaise()) { statut.textContent = 'Écoute indisponible : aucune voix japonaise n’est installée sur cet appareil.'; return; }
      statut.textContent = 'Lecture en cours.'; arret?.();
      arret = dire([m.lecture], { vitesse, fin: () => { statut.textContent = ''; }, erreur: () => { statut.textContent = 'La lecture a échoué.'; } });
    };
    const ex = exemplesDe(m);
    corps.replaceChildren(
      h('p', {}, lien(hashPour('vocab'), '← Retour au casier')),
      h('article', { class: 'vo-fiche', 'aria-labelledby': 'vo-fiche-t' },
        h('span', { class: 'vo-clou', 'aria-hidden': 'true' }),
        h('div', { class: 'vo-fiche-tete' }, h('p', { class: 'vo-fiche-mot', id: 'vo-fiche-t' }, motJa(m)), etiquetteEtat(e)),
        h('dl', { class: 'vo-fiche-champs' },
          h('dt', {}, 'Écriture'), h('dd', { lang: 'ja' }, m.mot),
          h('dt', {}, 'Lecture'), h('dd', { lang: 'ja' }, m.lecture),
          h('dt', {}, m.langue === 'fr' ? 'Sens' : 'Sens (anglais, JMdict)'), h('dd', {}, m.sens),
          ...(m.langue === 'fr' && m.sensEn ? [h('dt', {}, 'Sens (anglais, JMdict)'), h('dd', {}, m.sensEn)] : []),
          ...(m.pos ? [h('dt', {}, 'Catégorie (JMdict)'), h('dd', {}, m.pos)] : [])),
        h('p', { class: 'barre-actions' }, bouton('Écouter', 'btn-principal', () => parler(1), { 'aria-label': 'Écouter le mot' }), bouton('Écouter lentement', 'btn-secondaire', () => parler(VITESSE_LENTE))), statut,
        h('p', { class: 'aide-courte' }, EXPLICATION_ETAT[e], ' ', n ? `Réponses enregistrées pour ce mot : ${n}, dont ${pluriel(ok, 'juste', 'justes')}.` : 'Aucune réponse enregistrée pour ce mot.')),
      h('section', { class: 'carte', 'aria-labelledby': 'vo-ou' }, h('h2', { id: 'vo-ou' }, 'Où le trouver'),
        m.lecons.length ? h('p', {}, 'Dans le vocabulaire des leçons : ', ...m.lecons.flatMap((l, i) => [i ? ', ' : '', lien(hashPour('lecon', l), `leçon ${etiquetteLecon(l)}`)])) : h('p', { class: 'aide-courte' }, 'Ce mot n’est dans le vocabulaire d’aucune leçon.'),
        m.listes.length ? h('p', {}, 'Dans les listes de fréquence : ', ...m.listes.flatMap((l, i) => [i ? ', ' : '', lien(`#/vocab/liste/${l.id}`, `liste ${Number(l.id.slice(3))} (rang ${l.rang})`)])) : h('p', { class: 'aide-courte' }, 'Ce mot n’est dans aucune liste de fréquence.'),
        h('p', {}, lien(`#/vocab/seance/qcm/${m.lecons[0] ? `l${m.lecons[0]}` : m.listes[0].id}`, 'S’entraîner avec les mots du même groupe', 'btn btn-secondaire'))),
      h('section', { class: 'carte', 'aria-labelledby': 'vo-ex' }, h('h2', { id: 'vo-ex' }, 'Exemples'),
        ex.length ? h('ul', { class: 'vo-exemples' }, ...ex.map((x) => h('li', {}, jaFurigana(x.jp, 'p', { class: 'vo-ex-jp' }), h('p', {}, x.fr), h('p', { class: 'aide-courte' }, `Leçon ${etiquetteLecon(x.lecon)}`))))
          : h('p', { class: 'aide-courte' }, 'Aucune phrase d’exemple du corpus ne contient ce mot : le corpus ne fournit pas d’exemple pour tous les mots.')));
    rafraichir = () => pageMot(id);
  }

  // ——— Séances : choix et réglages ———
  function pageSeance() {
    poserTitre('Séances de vocabulaire', 'Séances');
    const g = reglages(), j = jour();
    let mode = JETONS_MODES.includes(args[1]) ? args[1] : 'qcm', source = 'auto';
    const voix = !!voixJaponaise();
    const statut = h('p', { class: 'aide-courte', role: 'status', 'aria-live': 'polite', id: 'vo-reg-statut' });
    const champs = h('fieldset', { class: 'vo-modes' }, h('legend', {}, 'Mode'),
      ...JETONS_MODES.map((k) => {
        const off = k === 'ecoute' && !voix, id = `vo-mode-${k}`;
        const inp = h('input', { type: 'radio', name: 'vo-mode', id, value: k, class: 'vo-radio', disabled: off, on: { change: () => { mode = k; } } });
        if (k === mode && !off) inp.checked = true;
        return h('label', { class: 'vo-mode', for: id }, inp, h('span', { class: 'vo-mode-corps' }, h('span', { class: 'vo-mode-titre' }, MODES[k].titre), h('span', { class: 'vo-mode-detail' }, off ? 'Indisponible : aucune voix japonaise n’est installée sur cet appareil.' : MODES[k].detail)));
      }));
    const sauve = async (cle, val) => { statut.textContent = (await ecrirePref(cle, val)) ? 'Réglage enregistré.' : 'Réglage non enregistré.'; };
    const sel = (id, label, valeurs, courant, cle, conv = (x) => x) => {
      const s = h('select', { id, class: 'champ-select', on: { change: () => sauve(cle, conv(s.value)) } }, ...valeurs.map(([val, t]) => h('option', { value: String(val), selected: String(val) === String(courant) }, t)));
      return h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: id }, label), s);
    };
    const coche = (id, label, val, cle) => { const i = h('input', { type: 'checkbox', id, on: { change: () => sauve(cle, i.checked) } }); i.checked = !!val; return h('label', { class: 'vo-coche', for: id }, i, h('span', {}, label)); };
    const optSource = h('select', { id: 'vo-source', class: 'champ-select', on: { change: () => { source = optSource.value; } } },
      h('optgroup', { label: 'Général' }, ...SOURCES_GENERALES.map((s) => h('option', { value: s }, TITRE_SOURCE[s]))),
      ...(D.listes.length ? [h('optgroup', { label: 'Fréquence' }, ...D.listes.map((L) => { const p = plageDeListe(L.nom); return h('option', { value: L.id }, `Liste ${L.step}${p ? ` · fréquence ${p.de} à ${p.a}` : ''}`); }))] : []),
      h('optgroup', { label: 'Leçons' }, ...D.parLecon.map((l) => h('option', { value: `l${l.numero}` }, `Leçon ${etiquetteLecon(l.numero)}${l.titre ? ` · ${l.titre}` : ''}`))));
    const nj = nouveauxDuJour(ctx.journal.view.learn, j, jourLocal);
    corps.replaceChildren(
      h('p', { class: 'chapeau' }, 'Sept façons de travailler les mots. Chaque réponse est enregistrée dans votre journal : l’état des mots s’en déduit, sans compteur à part.'),
      h('form', { class: 'vo-formulaire', on: { submit: (e) => { e.preventDefault(); location.hash = `#/vocab/seance/${mode}/${source}`; } } },
        champs,
        h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'vo-source' }, 'Mots à travailler'), optSource, h('span', { class: 'fld-aide' }, 'Les mots à revoir passent en premier ; les nouveaux sont limités par le réglage ci-dessous.')),
        h('p', {}, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Commencer la séance'))),
      h('section', { class: 'carte vo-reglages', 'aria-labelledby': 'vo-reg-t' }, h('h2', { id: 'vo-reg-t' }, 'Réglages des séances'),
        h('div', { class: 'vo-reglages-grille' },
          sel('vo-r-taille', 'Mots par séance', TAILLES_SERIE.map((x) => [x, String(x)]), g.taille, 'vocab.taille', Number),
          sel('vo-r-nouveaux', 'Nouveaux mots par jour (source « à revoir, puis nouveaux »)', NOUVEAUX_PAR_JOUR.map((x) => [x, String(x)]), g.nouveaux, 'vocab.nouveaux', Number),
          sel('vo-r-ordre', 'Ordre des mots', [['optimise', 'Optimisé : à revoir d’abord'], ['liste', 'Celui de la liste']], g.ordre, 'vocab.ordre'),
          sel('vo-r-sens', 'Sens de la carte (choix multiple, révision, cartes)', Object.values(SENS).map((s) => [s.jeton, s.titre]), g.sens, 'vocab.sens')),
        coche('vo-r-ecrire', 'Réviser en écrivant la réponse en kana', g.ecrire, 'vocab.ecrire'),
        coche('vo-r-auto', 'Lire chaque mot à voix haute quand la carte s’affiche (voix japonaise nécessaire)', g.auto, 'vocab.auto'),
        coche('vo-r-romaji', 'Accepter le rōmaji à la saisie (converti en kana)', g.romaji, 'vocab.romaji'), statut,
        h('p', { class: 'aide-courte' }, `Le sens de la carte couvre les six sens de la V1 : la langue du sens suit le mot (français pour les leçons, anglais pour JMdict). Aujourd’hui : ${pluriel(nj, 'mot nouveau commencé', 'mots nouveaux commencés')}.`)));
    rafraichir = null;
  }

  // ——— Séance : déroulement ———
  function seance(modeA, sourceA, reprise = null) {
    const introuvable = (t) => { poserTitre('Séance introuvable', 'Séance introuvable'); corps.replaceChildren(note({ type: 'avertissement', texte: t }), h('p', {}, lien(hashPour('vocab', 'seance'), 'Choisir une séance', 'btn btn-principal'))); };
    if (!JETONS_MODES.includes(modeA) || !SOURCE_VALIDE.test(sourceA)) { introuvable('Cette séance n’existe pas.'); return; }
    const g = reglages();
    const depart = reprise?.depart ?? Math.floor(ctx.maintenant() / 60000) * 60000;
    const graine = reprise?.graine ?? nouvelleGraine().slice(0, 6);
    const avant = ctx.journal.ops.filter((o) => o.t < depart), learnAvant = {};
    let idxAvant;
    try { idxAvant = indexerFacettes(consolidate(derive(avant), { dayOf: jourLocal }).facets); } catch { idxAvant = index(); }
    for (const o of avant) if (o.type === 'answer' && o.subject.startsWith('kf:vocab:')) learnAvant[o.subject] = { first: Math.min(learnAvant[o.subject]?.first ?? Infinity, o.t) };
    const jd = jourLocal(depart);
    const src = resoudreSource(D, sourceA, idxAvant, jd);
    if (!src) { introuvable('Cette source de mots n’existe pas.'); return; }
    const modeQ = modeA === 'reviser' && g.ecrire ? 'saisie' : modeA;
    const nouveauxMax = sourceA === 'auto' ? Math.max(0, g.nouveaux - nouveauxDuJour(learnAvant, jd, jourLocal)) : null;
    const mots = choisirMotsSeance(src.mots, idxAvant, jd, { mode: modeA, sens: g.sens, n: g.taille, graine, ordre: g.ordre, nouveauxMax });
    poserTitre(`${MODES[modeA].titre} · ${src.titre}`, MODES[modeA].titre);
    if (!mots.length) {
      const lectureSeule = g.sens === 'lecture' && ['qcm', 'reviser', 'flash'].includes(modeA);
      const texte = lectureSeule ? 'Aucun mot de cette source n’est écrit avec des kanji : choisissez un autre sens de carte dans les réglages.'
        : modeA === 'apprendre' ? 'Aucun mot nouveau dans cette source : tout a déjà été travaillé.'
        : sourceA === 'revoir' ? 'Rien à revoir pour l’instant. Les mots à revoir apparaissent ici après une réponse fausse ou quand une révision arrive à échéance.'
        : nouveauxMax === 0 ? `Vous avez commencé vos ${g.nouveaux} nouveaux mots du jour. Reprenez demain, ou augmentez la limite dans les réglages.` : 'Aucun mot ne correspond à cette séance.';
      corps.replaceChildren(h('p', { class: 'vo-sous-titre' }, src.titre), note({ type: 'info', texte }),
        h('p', { class: 'barre-actions' }, lien(hashPour('vocab', 'seance'), 'Autre séance', 'btn btn-principal'), lien(hashPour('vocab'), 'Retour au casier', 'btn btn-secondaire')));
      return;
    }
    /** Étapes : en mode Apprendre, présentation de chaque mot, puis une question par mot. */
    const etapes = modeA === 'apprendre'
      ? [...mots.map((m) => ({ kind: 'fiche', m })), ...mots.map((m) => ({ kind: 'q', q: creerQuestion('qcm', m, D.mots, graine, 'jp-sens') }))]
      : mots.map((m) => ({ kind: 'q', q: creerQuestion(modeQ, m, D.mots, graine, g.sens) }));
    const total = etapes.length, nq = etapes.filter((e) => e.kind === 'q').length;
    let pos = Math.min(reprise?.pos ?? 0, total - 1), juste = 0, fini = false, debut = 0, travaille = false;
    const rate = [];
    const enTete = h('div', { class: 'vo-seance-tete' });
    const zone = h('div', { class: 'vo-seance-zone' });
    corps.replaceChildren(h('p', { class: 'vo-sous-titre' }, src.titre), enTete, zone);
    pagehide = () => { if (fini || !(pos > 0 || travaille)) return; const t = jetonReprise({ mode: modeA, source: sourceA, graine, depart, pos }); if (t) ecrirePref('vocab.reprise', t); };
    rafraichir = null;

    const parler = (m, lent = false) => { if (!voixJaponaise()) return false; arret?.(); arret = dire([m.lecture], { vitesse: lent ? VITESSE_LENTE : 1 }); return true; };
    const entete = () => enTete.replaceChildren(
      h('p', { class: 'vo-progression', role: 'status' }, `Étape ${Math.min(pos + 1, total)} sur ${total}`),
      h('div', { class: 'vo-barre', 'aria-hidden': 'true' }, fixer(h('span', { class: 'vo-barre-rempli' }), '--p', `${Math.round((pos / total) * 100)}%`)),
      h('p', {}, lien(hashPour('vocab'), 'Quitter la séance (elle pourra être reprise)', 'lnk')));
    const invite = (q, m) => {
      const bloc = h('div', { class: 'vo-invite' });
      if (q.dir === 'ecoute') {
        const s = h('p', { class: 'aide-courte', role: 'status' });
        bloc.append(h('p', { class: 'vo-consigne' }, 'Écoutez le mot, puis choisissez son sens.'),
          h('p', { class: 'barre-actions' }, bouton('Écouter', 'btn-principal', () => { if (!parler(m)) s.textContent = 'Aucune voix japonaise n’est installée : écoute indisponible.'; }, { id: 'vo-ecouter' }), bouton('Plus lentement', 'btn-secondaire', () => parler(m, true))), s);
        if (g.auto) setTimeout(() => { if (vivant && !fini) parler(m); }, 150);
      } else if (q.dir === 'sens-jp' || q.dir === 'saisie') {
        bloc.append(h('p', { class: 'vo-consigne' }, q.dir === 'saisie' ? 'Écrivez ce mot en kana :' : 'Quel est le mot japonais ?'), h('p', { class: 'vo-sens-grand' }, m.sens), h('p', { class: 'aide-courte' }, m.langue === 'fr' ? 'Sens en français' : 'Sens en anglais (JMdict)'));
      } else {
        bloc.append(h('p', { class: 'vo-consigne' }, q.dir === 'lecture' ? 'Comment se lit ce mot ?' : 'Que signifie ce mot ?'), h('p', { class: 'vo-mot-grand' }, motJa(m, { lecture: false })));
        if (g.auto) setTimeout(() => { if (vivant && !fini) parler(m); }, 150);
      }
      return bloc;
    };
    const corrige = (m) => h('div', { class: 'vo-corrige' }, h('p', { class: 'vo-corrige-mot' }, motJa(m)), h('p', {}, h('span', { lang: 'ja' }, m.lecture), ' · ', m.sens), bouton('Écouter', 'btn-secondaire', () => parler(m), { 'aria-label': 'Écouter le mot' }));
    async function enregistrer(q, m, ok) {
      try {
        await enregistrerReponse(ctx.journal, { id: idJournal(m.id), element: idJournal(m.id), facette: q.facette, source: q.dir === 'ecoute' ? 'ecoute' : 'vocab', type: 'qcm' }, { ok, ms: Math.max(0, Math.round(ctx.maintenant() - debut)), ctx: 'pratique' });
        travaille = true;
        return true;
      } catch (e) { ctx.echec?.(e); return false; }
    }
    const suivante = () => { arret?.(); pos++; if (pos >= total) bilan(); else etape(); };
    const suite = (label) => bouton(label, 'btn-principal', suivante, { id: 'vo-suite' });

    function etape() {
      entete();
      const e = etapes[pos];
      debut = ctx.maintenant();
      arret?.(); arret = null;
      if (e.kind === 'fiche') {
        const m = e.m, statut = h('p', { class: 'aide-courte', role: 'status' });
        zone.replaceChildren(h('article', { class: 'vo-fiche vo-fiche-seance' }, h('span', { class: 'vo-clou', 'aria-hidden': 'true' }), h('p', { class: 'vo-consigne' }, 'Mot nouveau à retenir'), h('p', { class: 'vo-fiche-mot' }, motJa(m)),
          h('p', { class: 'vo-corrige' }, h('span', { lang: 'ja' }, m.lecture), ' · ', m.sens),
          h('p', { class: 'barre-actions' }, bouton('Écouter', 'btn-secondaire', () => { if (!parler(m)) statut.textContent = 'Aucune voix japonaise installée.'; }), suite('J’ai lu, suivant')), statut));
        if (g.auto) setTimeout(() => { if (vivant && !fini) parler(m); }, 150);
        zone.querySelector('#vo-suite').focus();
        return;
      }
      const q = e.q, m = D.parId.get(q.motId), retour = h('div', { class: 'vo-retour', role: 'status', 'aria-live': 'polite' });
      const carte = h('article', { class: 'vo-fiche vo-fiche-seance' }, h('span', { class: 'vo-clou', 'aria-hidden': 'true' }), invite(q, m));
      const valider = async (ok, details) => {
        if (!(await enregistrer(q, m, ok))) return false;
        if (ok) juste++; else rate.push(m);
        retour.replaceChildren(h('p', { class: `vo-verdict ${ok ? 'vo-ok' : 'vo-ko'}` }, ok ? 'Juste.' : 'Pas tout à fait.'), details ?? null, corrige(m), h('p', { class: 'barre-actions' }, suite(pos + 1 >= total ? 'Voir le bilan' : 'Question suivante')));
        retour.querySelector('#vo-suite').focus();
        return true;
      };
      if (q.type === 'carte') {
        const verso = h('div', { class: 'vo-verso' }), act = h('p', { class: 'barre-actions' });
        const noter = (ok) => async () => { act.querySelectorAll('button').forEach((b) => { b.disabled = true; }); if (await valider(ok)) act.replaceChildren(); else act.querySelectorAll('button').forEach((b) => { b.disabled = false; }); };
        const retourner = bouton('Retourner la carte', 'btn-principal', () => {
          verso.replaceChildren(corrige(m));
          act.replaceChildren(bouton('Je ne savais pas', 'btn-secondaire', noter(false), { id: 'vo-non' }), bouton('Je savais', 'btn-principal', noter(true), { id: 'vo-oui' }));
          act.querySelector('#vo-oui').focus();
        }, { id: 'vo-retourner' });
        act.append(retourner);
        carte.append(verso, act);
        zone.replaceChildren(carte, retour);
        retourner.focus();
      } else if (q.type === 'saisie') {
        const champ = h('input', { type: 'text', id: 'vo-saisie', class: 'fld-input', lang: 'ja', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
        const geler = (b) => { val.disabled = b; pas.disabled = b; champ.readOnly = b; };
        const val = bouton('Valider', 'btn-principal', async () => {
          const rr = evaluerSaisie(q.attendu, champ.value, { romaji: g.romaji });
          if (rr.vide) { retour.replaceChildren(h('p', { class: 'vo-verdict' }, 'Écrivez une réponse, ou choisissez « Je ne sais pas ».')); champ.focus(); return; }
          geler(true);
          if (!(await valider(rr.ok, rr.ok ? null : h('p', {}, 'Vous avez écrit : ', h('span', { lang: 'ja' }, rr.lu))))) geler(false);
        }, { id: 'vo-valider' });
        const pas = bouton('Je ne sais pas', 'btn-secondaire', async () => { geler(true); if (!(await valider(false))) geler(false); });
        champ.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); val.click(); } });
        carte.append(h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'vo-saisie' }, 'Votre réponse'), champ, h('span', { class: 'fld-aide' }, g.romaji ? 'Kana ou rōmaji.' : 'Kana.')), h('p', { class: 'barre-actions' }, val, pas));
        zone.replaceChildren(carte, retour);
        champ.focus();
      } else {
        const groupe = h('fieldset', { class: 'vo-choix' }, h('legend', { class: 'vo-sr' }, 'Propositions'));
        let choisi = null;
        const val = bouton('Valider', 'btn-principal', async () => {
          if (choisi == null) { retour.replaceChildren(h('p', { class: 'vo-verdict' }, 'Choisissez une proposition.')); return; }
          const o = q.options[choisi], bonne = q.options.find((x) => x.correct);
          groupe.disabled = true; val.disabled = true;
          const ok = await valider(o.correct, o.correct ? null : h('p', {}, 'La bonne réponse était : ', h('strong', { lang: q.dir === 'sens-jp' || q.dir === 'lecture' ? 'ja' : null }, bonne.texte), '.'));
          if (!ok) { groupe.disabled = false; val.disabled = false; return; }
          groupe.querySelectorAll('label').forEach((l, i) => { l.dataset.verdict = q.options[i].correct ? 'bon' : (i === choisi ? 'faux' : ''); });
        }, { id: 'vo-valider' });
        q.options.forEach((o, i) => {
          const id = `vo-o${i}`;
          const inp = h('input', { type: 'radio', name: 'vo-choix', id, class: 'vo-radio', on: { change: () => { choisi = i; } } });
          groupe.append(h('label', { class: 'vo-option', for: id }, inp, h('span', { class: 'vo-option-num', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'vo-option-texte', lang: q.dir === 'sens-jp' || q.dir === 'lecture' ? 'ja' : null }, o.texte)));
        });
        carte.append(groupe, h('p', { class: 'aide-courte' }, 'Touches 1 à 4 pour choisir, Entrée pour valider.'), h('p', { class: 'barre-actions' }, val));
        zone.replaceChildren(carte, retour);
        const clavier = (ev) => {
          if (!vivant || fini || (ev.target.tagName === 'INPUT' && ev.target.type === 'text') || ev.ctrlKey || ev.metaKey || ev.altKey) return;
          if (/^[1-4]$/.test(ev.key) && !groupe.disabled && q.options[Number(ev.key) - 1]) { const r_ = groupe.querySelectorAll('input')[Number(ev.key) - 1]; r_.checked = true; r_.focus(); choisi = Number(ev.key) - 1; }
          else if (ev.key === 'Enter' && !val.disabled && ev.target.tagName !== 'BUTTON' && ev.target.tagName !== 'A') { ev.preventDefault(); val.click(); }
        };
        document.addEventListener('keydown', clavier);
        arret = () => document.removeEventListener('keydown', clavier);
        groupe.querySelector('input').focus();
      }
    }

    function bilan() {
      fini = true; arret?.(); arret = null;
      ecrirePref('vocab.reprise', 'aucune');
      enTete.replaceChildren();
      zone.replaceChildren(h('section', { class: 'vo-bilan', 'aria-labelledby': 'vo-bilan-t' }, h('h2', { id: 'vo-bilan-t', tabindex: '-1' }, 'Séance terminée'),
        h('p', { class: 'chapeau', role: 'status' }, `${pluriel(juste, 'réponse juste', 'réponses justes')} sur ${nq}. Vos réponses sont enregistrées ; l’état de chaque mot est recalculé.`),
        rate.length ? h('div', {}, h('h3', {}, 'À revoir'), h('ul', { class: 'vo-a-revoir' }, ...rate.map((m) => h('li', {}, lien(adresseMot(m.id), [motJa(m, { lecture: false }), ' ', h('span', { lang: 'ja' }, m.lecture), ' · ', m.sens]))))) : h('p', { class: 'aide-courte' }, 'Aucun mot manqué dans cette série.'),
        h('p', { class: 'barre-actions' }, lien(`#/vocab/seance/${modeA}/${sourceA}`, 'Nouvelle série', 'btn btn-principal'), lien(hashPour('vocab', 'seance'), 'Autre séance', 'btn btn-secondaire'), lien(hashPour('vocab'), 'Retour au casier', 'btn btn-secondaire'))));
      zone.querySelector('h2').focus();
    }
    etape();
  }

  function reprisePage() {
    const t = lireJetonReprise(lirePref(ctx.journal, 'vocab.reprise', 'aucune'));
    if (!t) { poserTitre('Reprendre', 'Séances'); corps.replaceChildren(note({ type: 'info', texte: 'Aucune séance interrompue à reprendre.' }), h('p', {}, lien(hashPour('vocab', 'seance'), 'Choisir une séance', 'btn btn-principal'))); return; }
    seance(t.mode, t.source, t);
  }

  chargerMots(ctx).then((d) => {
    if (!vivant) return;
    D = d;
    // Recherche rapide globale (Ctrl+K) : la requête déposée en sessionStorage pré-remplit et lance la recherche, puis la clé est retirée.
    try {
      const q = sessionStorage.getItem('kotonoha2.recherche');
      if (q != null) {
        sessionStorage.removeItem('kotonoha2.recherche');
        if (q.trim()) { ctx._vocabRecherche = q.trim().slice(0, 200); if (sousVue !== 'chercher') { location.hash = hashPour('vocab', 'chercher'); return; } }
      }
    } catch { /* stockage de session indisponible : rien à reprendre */ }
    const a1 = args[1];
    if (sousVue === 'hub') hub();
    else if (sousVue === 'freq') pageFrequence();
    else if (sousVue === 'lecons') pageLecons();
    else if (sousVue === 'liste' && /^jm-\d{2}$/.test(a1 ?? '')) pageRegistre(a1, hashPour('vocab', 'freq'));
    else if (sousVue === 'lecon' && /^\d{1,3}$/.test(a1 ?? '')) pageRegistre(`l${a1}`, hashPour('vocab', 'lecons'));
    else if (sousVue === 'mot' && a1) pageMot(a1);
    else if (sousVue === 'chercher') pageRecherche();
    else if (sousVue === 'seance' && args[2] && args[1]) seance(args[1], args[2]);
    else if (sousVue === 'seance') pageSeance();
    else if (sousVue === 'reprise') reprisePage();
    else { poserTitre('Page introuvable', 'Page introuvable'); corps.replaceChildren(note({ type: 'avertissement', texte: 'Cette page du vocabulaire n’existe pas.' }), h('p', {}, lien(hashPour('vocab'), 'Retour au casier', 'btn btn-principal'))); }
  }).catch((e) => { if (vivant) erreur(e); });
  return v;
}
