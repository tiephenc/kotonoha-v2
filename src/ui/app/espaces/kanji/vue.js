// KOTONOHA 2 · espace Kanji (#/kanji…) : l'écritoire. Parcourir les kanji des leçons, ouvrir une fiche (sens, on, kun, exemples, ordre des traits
// KanjiVG animé), chercher, puis s'exercer à les écrire : copie guidée, puis tracé de mémoire. La correction (core/kana-trace.js, via zone-trace.js)
// compare chaque trait au modèle ; chaque tentative est une réponse du journal (`kanji:u<point de code>`, facette K-ECR). États dérivés du journal.
// Adresses : #/kanji · /parcourir[/n4] · /liste/<tout|n4|l12> · /fiche/<u98df> · /chercher · /ecrire · /ecrire/<copie|memoire>/<source|u98df>
import { h, furigana } from '../../dom.js';
import { note } from '../../composants-app.js';
import { bandeauJeu } from '../../jeu.js';
import { hashPour, etiquetteLecon } from '../../routeur.js';
import { creerZoneTrace, calqueModele, svgModele } from '../../zone-trace.js';
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { enregistrerReponse } from '../../../../app/reponses.js';
import { consolidate } from '../../../../core/consolidation.js';
import { jourLocal } from '../../../../core/revision.js';
import { indexerFacettes, ETATS, LIBELLE_ETAT, EXPLICATION_ETAT } from '../vocab/logique.js';
import { chargerKanji, chargerTraces, MENTION_KVG } from './donnees.js';
import {
  ESPACE_ID, FACETTE, ID_VALIDE, SOURCE_SERIE, idJournal, etatKanji, modeleKanji, corrigerKanji, phraseCorrection, LIBELLE_TRAIT,
  rechercherKanji, choisirKanjiSerie, resoudreSerie,
} from './logique.js';

const NIVEAUX = ['N5', 'N4', 'N3', 'N2', 'N1'];
const TAILLES = [5, 8, 12];
const GLYPHE = { nouveau: '○', 'en-cours': '◐', maitrise: '●', 'a-revoir': '△' };
const adr = (...s) => `#/${ESPACE_ID}${s.map((x) => `/${x}`).join('')}`;
const lien = (hash, contenu, classe = 'lnk', extra = {}) => h('a', { class: classe, href: hash, ...extra }, contenu);
const bouton = (texte, classe, run, extra = {}) => h('button', { type: 'button', class: `btn ${classe}`, on: { click: run }, ...extra }, texte);
const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;
const fixer = (el, k, v) => { el.style.setProperty(k, String(v)); return el; };
const etiquetteEtat = (e) => h('span', { class: 'kj-etat', 'data-etat': e }, h('span', { class: 'kj-glyphe', 'aria-hidden': 'true' }, GLYPHE[e]), LIBELLE_ETAT[e]);
const explication = (e) => EXPLICATION_ETAT[e].replace(/ \(état M3[^)]*\)/, '');

/** Un exemple de la source (« 起{お}きる ») avec le kanji masqué : indice du tracé de mémoire. */
const masquerExemple = (texte, car) => texte.split(car).join('〇').replace(/\{([^}]*)\}/g, '（$1）');
const NOM_MODE = { copie: 'Copie guidée', memoire: 'De mémoire' };

const pinceau = () => {
  const NS = 'http://www.w3.org/2000/svg';
  const s = (tag, a) => { const e = document.createElementNS(NS, tag); for (const [k, x] of Object.entries(a)) e.setAttribute(k, x); return e; };
  const svg = s('svg', { viewBox: '0 0 160 26', class: 'kj-pinceau', 'aria-hidden': 'true', focusable: 'false' });
  svg.append(s('rect', { x: 2, y: 9, width: 96, height: 8, rx: 4, class: 'kj-pinceau-manche' }), s('rect', { x: 96, y: 8, width: 14, height: 10, rx: 2, class: 'kj-pinceau-virole' }),
    s('path', { d: 'M110 7 C128 6 146 11 158 13 C146 15 128 20 110 19 Z', class: 'kj-pinceau-poils' }));
  return svg;
};

export function vue(ctx, r) {
  const racine = h('div', { class: 'vue vue-kanji' });
  const titre = h('h1', { tabindex: '-1' }, 'Kanji');
  const corps = h('div', { class: 'kj-corps' });
  const args = r?.args ?? [];
  const sousVue = args[0] ?? 'hub';
  let vivant = true, rafraichir = null, D = null;
  const v = { titre: 'Kanji', element: racine, fin: () => { vivant = false; }, maj: () => { if (vivant && rafraichir) rafraichir(); } };
  const poserTitre = (t, titreVue = 'Kanji') => { titre.textContent = titreVue; v.titre = t; if (vivant) document.title = `${t} · KOTONOHA`; };

  // ——— Données dérivées du journal ———
  const jour = () => jourLocal(ctx.maintenant());
  const index = () => { try { return indexerFacettes(consolidate(ctx.journal.derived, { dayOf: jourLocal }).facets); } catch { return new Map(); } };
  const bilan = (liste, idx, j) => { const b = { nouveau: 0, 'en-cours': 0, maitrise: 0, 'a-revoir': 0, total: liste.length }; for (const k of liste) b[etatKanji(idx, k.id, j)]++; return b; };
  const frise = (b) => {
    const texte = `${pluriel(b.nouveau, 'nouveau', 'nouveaux')}, ${b['en-cours']} en cours, ${pluriel(b.maitrise, 'maîtrisé', 'maîtrisés')}, ${b['a-revoir']} à revoir`;
    const el = h('span', { class: 'kj-frise', role: 'img', 'aria-label': texte });
    for (const e of ETATS) el.append(fixer(h('span', { class: 'kj-seg', 'data-etat': e }), '--n', b[e]));
    return el;
  };

  const nav = () => {
    const entrees = [['hub', 'L’écritoire', adr()], ['parcourir', 'Parcourir', adr('parcourir')], ['chercher', 'Chercher', adr('chercher')], ['ecrire', 'S’exercer', adr('ecrire')]];
    const groupe = { liste: 'parcourir', fiche: 'parcourir' }[sousVue] ?? sousVue;
    return h('nav', { class: 'kj-nav', 'aria-label': 'Sections des kanji' }, h('ul', {}, ...entrees.map(([k, t, a]) => h('li', {}, h('a', { href: a, ...(k === groupe ? { 'aria-current': 'page' } : {}) }, t))),
      h('li', {}, h('a', { href: hashPour('vocab') }, 'Vocabulaire'))));
  };
  const pied = () => h('footer', { class: 'kj-pied' },
    h('p', { class: 'aide-courte', id: 'kj-licence' }, MENTION_KVG, ' ', h('a', { class: 'lnk', href: 'https://kanjivg.tagaini.net/', rel: 'noopener noreferrer' }, 'kanjivg.tagaini.net')),
    h('p', { class: 'aide-courte' }, 'Les états des kanji (nouveau, en cours, maîtrisé, à revoir) sont calculés à partir de vos tracés enregistrés ; rien n’est stocké à part. Sens, lectures et exemples viennent des leçons.'));
  racine.append(titre, nav(), corps, pied());
  corps.append(h('p', { class: 'chargement', role: 'status' }, h('span', { class: 'chargement-trait', 'aria-hidden': 'true' }), 'Ouverture de l’écritoire…'));

  const erreur = (e) => corps.replaceChildren(note({ type: 'erreur', texte: `Les kanji n’ont pas pu être ouverts. Vos données ne sont pas touchées. Détail : ${e?.message ?? 'inconnu'}` }),
    h('p', {}, bouton('Réessayer', 'btn-principal', () => { ctx._kanjiEsp = null; location.reload(); })));
  const noteTraces = (e) => note({ type: 'avertissement', texte: `Les tracés KanjiVG n’ont pas pu être lus : ${e?.message ?? 'inconnu'}. Vous pouvez parcourir les fiches, mais pas écrire pour l’instant.` });
  const introuvable = () => { poserTitre('Page introuvable', 'Page introuvable'); corps.replaceChildren(note({ type: 'avertissement', texte: 'Cette page des kanji n’existe pas.' }), h('p', {}, lien(adr(), 'Retour à l’écritoire', 'btn btn-principal'))); };

  // ——— Éléments communs ———
  /** Tuile d'un kanji : le caractère en grand, son sens, son état en toutes lettres. */
  const tuile = (k, idx, j) => {
    const e = etatKanji(idx, k.id, j);
    return h('li', { class: 'kj-item' }, h('a', { class: 'kj-tuile', href: adr('fiche', k.id), 'data-etat': e },
      h('span', { class: 'kj-tuile-car', lang: 'ja' }, k.car), h('span', { class: 'kj-tuile-sens' }, k.sens), etiquetteEtat(e)));
  };
  /** Grille filtrable de kanji. */
  function grille(kanji, idx, j, vide) {
    let filtre = 'tous';
    const liste = h('ol', { class: 'kj-grille' });
    const compte = h('p', { class: 'aide-courte', role: 'status', 'aria-live': 'polite' });
    const puces = h('div', { class: 'kj-filtres', role: 'group', 'aria-label': 'Filtrer par état' });
    const rendre = () => {
      const vus = filtre === 'tous' ? kanji : kanji.filter((k) => etatKanji(idx, k.id, j) === filtre);
      liste.replaceChildren(...(vus.length ? vus.map((k) => tuile(k, idx, j)) : [h('li', { class: 'kj-vide' }, filtre === 'tous' ? vide : `Aucun kanji « ${LIBELLE_ETAT[filtre].toLowerCase()} » ici.`)]));
      compte.textContent = `${pluriel(vus.length, 'kanji affiché', 'kanji affichés')} sur ${kanji.length}.`;
      puces.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === filtre)));
    };
    for (const [f, t] of [['tous', 'Tous'], ...ETATS.map((e) => [e, LIBELLE_ETAT[e]])]) puces.append(h('button', { type: 'button', class: 'kj-puce', 'data-f': f, 'aria-pressed': 'false', on: { click: () => { filtre = f; rendre(); } } }, t));
    rendre();
    return h('div', { class: 'kj-grille-bloc' }, puces, compte, liste);
  }
  const lienFiche = (k) => lien(adr('fiche', k.id), [h('span', { lang: 'ja', class: 'kj-mini-car' }, k.car), ` ${k.sens}`], 'lnk kj-lien-fiche');
  const entree = (glyphe, nom, detail, href) => h('a', { class: 'kj-entree', href },
    h('span', { class: 'kj-plaque' }, h('span', { class: 'kj-plaque-glyphe', lang: 'ja', 'aria-hidden': 'true' }, glyphe), h('span', { class: 'kj-plaque-nom' }, nom)), h('span', { class: 'kj-entree-detail' }, detail));

  // ——— Écritoire (hub) ———
  function hub() {
    poserTitre('Kanji');
    const idx = index(), j = jour(), tous = D.liste;
    if (!tous.length) { corps.replaceChildren(note({ type: 'avertissement', texte: 'Aucun kanji n’est disponible dans le catalogue pour l’instant.' })); return; }
    const b = bilan(tous, idx, j);
    const vedette = tous.find((k) => etatKanji(idx, k.id, j) === 'a-revoir') ?? tous.find((k) => etatKanji(idx, k.id, j) === 'nouveau') ?? tous[0];
    const ev = etatKanji(idx, vedette.id, j);
    const modele = h('div', { class: 'kj-vedette-trace' }, h('p', { class: 'kj-attente', role: 'status' }, 'Chargement des tracés…'));
    const parNiveau = NIVEAUX.map((n) => [n, tous.filter((k) => k.niveau === n)]).filter(([, l]) => l.length);
    const ligne = (nom, liste, href) => { const bb = bilan(liste, idx, j); return h('tr', {}, h('th', { scope: 'row' }, lien(href, nom)), h('td', {}, String(bb.total)), ...ETATS.map((e) => h('td', { 'data-etat': e }, String(bb[e]))), h('td', { class: 'kj-td-frise' }, frise(bb))); };
    const jeu = bandeauJeu(ctx, () => ({ titre: 'Kanji maîtrisés', valeur: `${b.maitrise} / ${b.total}`, detail: `${b.maitrise} maîtrisé${b.maitrise > 1 ? 's' : ''} · ${b['en-cours']} en cours · ${b['a-revoir']} à revoir`, part: b.total ? b.maitrise / b.total : 0 }));
    corps.replaceChildren(jeu.element,
      h('p', { class: 'chapeau' }, 'Une feuille de washi quadrillée, un pinceau : choisissez un kanji, regardez l’ordre de ses traits, recopiez-le, puis écrivez-le de mémoire. La correction compare le nombre de traits, leur sens, leur position et leur ordre.'),
      h('section', { class: 'kj-ecritoire', 'aria-labelledby': 'kj-vedette-t' },
        h('div', { class: 'kj-feuille' }, h('div', { class: 'kj-cadre' }, modele)),
        h('div', { class: 'kj-vedette-texte' },
          pinceau(),
          h('h2', { id: 'kj-vedette-t' }, ev === 'a-revoir' ? 'À reprendre' : ev === 'nouveau' ? 'Prochain kanji à découvrir' : 'Un kanji à relire'),
          h('p', { class: 'kj-vedette-sens' }, h('span', { lang: 'ja', class: 'kj-vedette-car' }, vedette.car), ' ', vedette.sens), h('p', {}, etiquetteEtat(ev)),
          h('p', { class: 'kj-lectures' }, h('span', {}, 'On : '), h('span', { lang: 'ja' }, vedette.on.join('、') || '—'), h('span', {}, ' · kun : '), h('span', { lang: 'ja' }, vedette.kun.join('、') || '—')),
          h('p', { class: 'barre-actions' }, lien(adr('ecrire', 'copie', vedette.id), 'Le recopier', 'btn btn-principal'), lien(adr('ecrire', 'memoire', vedette.id), 'L’écrire de mémoire', 'btn btn-secondaire'), lien(adr('fiche', vedette.id), 'Ouvrir la fiche', 'btn btn-secondaire')))),
      h('section', { class: 'kj-casier', 'aria-label': 'Les entrées' },
        entree('覧', 'Parcourir', `${tous.length} kanji, par niveau et par leçon`, adr('parcourir')),
        entree('探', 'Chercher', 'Par caractère, sens ou lecture', adr('chercher')),
        entree('写', 'Copie guidée', 'Recopier avec le gabarit', adr('ecrire')),
        entree('憶', 'De mémoire', 'Écrire depuis le sens et la lecture', adr('ecrire'))),
      h('section', { class: 'kj-livre', 'aria-labelledby': 'kj-livre-t' }, h('h2', { id: 'kj-livre-t' }, 'Votre feuille de route'),
        h('div', { class: 'kj-defile', tabindex: '0', role: 'region', 'aria-label': 'Tableau des kanji par état (défilable)' }, h('table', { class: 'kj-table' }, h('caption', {}, 'Kanji par état, selon vos tracés enregistrés'),
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Niveau'), h('th', { scope: 'col' }, 'Kanji'), ...ETATS.map((e) => h('th', { scope: 'col' }, LIBELLE_ETAT[e])), h('th', { scope: 'col' }, 'Répartition'))),
          h('tbody', {}, ...parNiveau.map(([n, l]) => ligne(n, l, adr('liste', n.toLowerCase()))), ligne('Tous', tous, adr('liste', 'tout'))))),
        h('dl', { class: 'kj-legende' }, ...ETATS.flatMap((e) => [h('dt', {}, etiquetteEtat(e)), h('dd', {}, explication(e))])),
        b['a-revoir'] ? h('p', {}, lien(adr('ecrire', 'memoire', 'revoir'), `Reprendre les ${b['a-revoir']} kanji à revoir`, 'btn btn-secondaire')) : null));
    chargerTraces(ctx).then((kvg) => {
      if (!vivant || !modele.isConnected) return;
      const ch = kvg.traits(vedette.car);
      modele.replaceChildren(ch.length ? svgModele(ch, { anime: true, titre: `Ordre des traits de ${vedette.car}` }) : h('p', { class: 'kj-attente' }, 'Tracé indisponible pour ce kanji.'));
    }).catch((e) => { if (vivant && modele.isConnected) modele.replaceChildren(h('p', { class: 'kj-attente', role: 'alert' }, `Tracés indisponibles : ${e.message}`)); });
    rafraichir = hub;
  }

  // ——— Parcourir ———
  function pageParcourir() {
    poserTitre('Parcourir les kanji', 'Parcourir');
    const idx = index(), j = jour();
    const dispo = NIVEAUX.filter((n) => D.liste.some((k) => k.niveau === n));
    if (!dispo.length) { corps.replaceChildren(note({ type: 'info', texte: 'Aucun kanji à parcourir pour l’instant.' })); return; }
    const choisi = dispo.includes((args[1] ?? '').toUpperCase()) ? args[1].toUpperCase() : dispo.includes('N4') ? 'N4' : dispo[0];
    const lecons = [...D.parLecon.values()].filter((l) => l.niveau === choisi);
    const nbNiveau = D.liste.filter((k) => k.niveau === choisi).length;
    corps.replaceChildren(
      h('p', { class: 'chapeau' }, 'Les kanji des leçons, sans doublon : un kanji apparaît dans la première leçon qui l’enseigne.'),
      h('div', { class: 'kj-niveaux', role: 'group', 'aria-label': 'Niveau' }, ...dispo.map((n) => h('a', { class: 'kj-niveau', href: adr('parcourir', n.toLowerCase()), ...(n === choisi ? { 'aria-current': 'true' } : {}) }, n)),
        lien(adr('liste', 'tout'), `Tous (${D.liste.length})`, 'kj-niveau')),
      h('p', {}, lien(adr('liste', choisi.toLowerCase()), `Voir les ${pluriel(nbNiveau, 'kanji', 'kanji')} du niveau ${choisi}`, 'btn btn-secondaire')),
      lecons.length ? h('ol', { class: 'kj-lecons' }, ...lecons.map((l) => {
        const ks = l.ids.map((i) => D.parId.get(i));
        return h('li', {}, h('a', { class: 'kj-lecon', href: adr('liste', `l${l.numero}`) }, h('span', { class: 'kj-lecon-num' }, etiquetteLecon(l.numero)),
          h('span', { class: 'kj-lecon-titre' }, l.titre ?? `Leçon ${l.numero}`), h('span', { class: 'kj-lecon-kanji', lang: 'ja' }, ks.map((k) => k.car).join(' ')), frise(bilan(ks, idx, j))));
      })) : note({ type: 'info', texte: 'Aucune leçon de ce niveau n’enseigne de kanji pour l’instant.' }));
    rafraichir = pageParcourir;
  }

  // ——— Liste ———
  function pageListe() {
    const idx = index(), j = jour(), src = args[1] ?? 'tout';
    const s = /^(tout|revoir|nouveaux|l\d{1,3}|n[1-5])$/.test(src) ? resoudreSerie(D, src, idx, j) : null;
    if (!s) { introuvable(); return; }
    poserTitre(s.titre, s.titre);
    const retour = /^n[1-5]$/.test(src) ? adr('parcourir', src) : /^l/.test(src) ? adr('parcourir', (D.parLecon.get(Number(src.slice(1)))?.niveau ?? 'N4').toLowerCase()) : adr('parcourir');
    corps.replaceChildren(
      h('p', {}, lien(retour, '← Parcourir')),
      h('p', { class: 'barre-actions' }, lien(adr('ecrire', 'copie', src), 'Copie guidée', 'btn btn-secondaire'), lien(adr('ecrire', 'memoire', src), 'De mémoire', 'btn btn-principal')),
      grille(s.kanji, idx, j, 'Aucun kanji dans cette liste pour l’instant.'));
    rafraichir = pageListe;
  }

  // ——— Fiche ———
  function pageFiche(id) {
    const k = ID_VALIDE.test(id ?? '') ? D.parId.get(id) : null;
    if (!k) { introuvable(); return; }
    poserTitre(`Kanji ${k.car} · ${k.sens}`, `Kanji ${k.car}`);
    const idx = index(), j = jour(), e = etatKanji(idx, k.id, j);
    const trace = h('div', { class: 'kj-fiche-trace' }, h('p', { class: 'kj-attente', role: 'status' }, 'Chargement du tracé…'));
    const rejouer = h('button', { type: 'button', class: 'btn btn-secondaire', id: 'kj-rejouer', disabled: true }, 'Rejouer l’animation');
    const exemples = k.exemples.length ? h('ul', { class: 'kj-exemples' }, ...k.exemples.map((x) => h('li', { lang: 'ja' }, furigana(x)))) : h('p', { class: 'aide-courte' }, 'Pas d’exemple pour ce kanji dans la leçon.');
    const i = D.liste.indexOf(k), prec = D.liste[i - 1], suiv = D.liste[i + 1];
    const nbTraits = h('p', { class: 'aide-courte', role: 'status' });
    corps.replaceChildren(h('article', { class: 'kj-fiche', 'aria-labelledby': 'kj-fiche-t' },
      h('div', { class: 'kj-fiche-feuille' }, h('div', { class: 'kj-feuille' }, h('div', { class: 'kj-cadre' }, trace)), h('p', { class: 'barre-actions' }, rejouer), nbTraits),
      h('div', { class: 'kj-fiche-texte' },
        h('p', { class: 'kj-fiche-sous' }, etiquetteEtat(e), k.niveau ? ` Niveau ${k.niveau}` : ''),
        h('p', { class: 'kj-fiche-car', id: 'kj-fiche-t', lang: 'ja' }, k.car),
        h('p', { class: 'kj-fiche-sens' }, k.sens),
        h('dl', { class: 'kj-champs' },
          h('dt', {}, 'Lecture on'), h('dd', { lang: 'ja' }, k.on.join('、') || '—'),
          h('dt', {}, 'Lecture kun'), h('dd', { lang: 'ja' }, k.kun.join('、') || '—'),
          h('dt', {}, 'Exemples'), h('dd', {}, exemples),
          h('dt', {}, 'Leçons'), h('dd', {}, k.lecons.map((n, ix) => [ix ? ', ' : '', lien(hashPour('lecon', n), `leçon ${etiquetteLecon(n)}`)]))),
        h('p', { class: 'aide-courte' }, explication(e)),
        h('p', { class: 'barre-actions' }, lien(adr('ecrire', 'copie', k.id), 'Le recopier', 'btn btn-principal'), lien(adr('ecrire', 'memoire', k.id), 'L’écrire de mémoire', 'btn btn-secondaire')))),
    h('nav', { class: 'kj-voisins', 'aria-label': 'Kanji voisins' }, prec ? lien(adr('fiche', prec.id), [h('span', { 'aria-hidden': 'true' }, '← '), 'Précédent ', h('span', { lang: 'ja' }, prec.car)], 'btn btn-secondaire') : h('span'), lien(adr('liste', 'tout'), 'Tous les kanji', 'lnk'),
      suiv ? lien(adr('fiche', suiv.id), ['Suivant ', h('span', { lang: 'ja' }, suiv.car), h('span', { 'aria-hidden': 'true' }, ' →')], 'btn btn-secondaire') : h('span')));
    const montrer = (ch) => {
      const dessiner = () => trace.replaceChildren(svgModele(ch, { anime: true, titre: `Ordre des traits de ${k.car}` }));
      dessiner(); rejouer.disabled = false; rejouer.addEventListener('click', dessiner);
      nbTraits.textContent = `${pluriel(ch.length, 'trait', 'traits')}, numérotés dans l’ordre d’écriture.`;
    };
    chargerTraces(ctx).then((kvg) => {
      if (!vivant) return;
      const ch = kvg.traits(k.car);
      if (ch.length) montrer(ch); else trace.replaceChildren(h('p', { class: 'kj-attente' }, 'Le tracé de ce kanji n’est pas dans les données KanjiVG.'));
    }).catch((err) => { if (vivant) trace.replaceChildren(noteTraces(err)); });
    rafraichir = () => pageFiche(id);
  }

  // ——— Recherche ———
  function pageRecherche() {
    poserTitre('Chercher un kanji', 'Chercher un kanji');
    const champ = h('input', { type: 'search', id: 'kj-q', class: 'fld-input', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'kj-q-aide' });
    champ.value = ctx._kanjiRecherche ?? '';
    const sortie = h('div', { class: 'kj-resultats' });
    const lancer = () => {
      const q = champ.value.trim(); ctx._kanjiRecherche = champ.value;
      if (!q) { sortie.replaceChildren(h('p', { class: 'aide-courte', role: 'status' }, 'Tapez un kanji, un sens en français, ou une lecture en kana ou en rōmaji.')); return; }
      const idx = index(), j = jour(), res = rechercherKanji(D.liste, q, 60);
      sortie.replaceChildren(
        h('p', { class: 'aide-courte', role: 'status', 'aria-live': 'polite' }, res.length ? `${pluriel(res.length, 'résultat', 'résultats')} pour « ${q} ».` : `Aucun kanji pour « ${q} ». Essayez le sens en français ou la lecture en kana.`),
        ...(res.length ? [h('ol', { class: 'kj-grille' }, ...res.map((k) => tuile(k, idx, j)))] : []));
    };
    corps.replaceChildren(h('form', { class: 'kj-recherche', role: 'search', on: { submit: (e) => { e.preventDefault(); lancer(); } } },
      h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'kj-q' }, 'Chercher un kanji'), champ, h('span', { class: 'fld-aide', id: 'kj-q-aide' }, 'Caractère, sens (français), lecture on ou kun en kana ou en rōmaji.')),
      h('button', { type: 'submit', class: 'btn btn-principal' }, 'Chercher')), sortie);
    lancer();
    rafraichir = lancer;
  }

  // ——— Choix de séance ———
  function pageEcrire() {
    poserTitre('S’exercer à écrire', 'S’exercer à écrire');
    const idx = index(), j = jour(), taille = lirePref(ctx.journal, 'kanji.taille', 8);
    const n = (src) => resoudreSerie(D, src, idx, j)?.kanji.length ?? 0;
    const sources = [['revoir', 'À reprendre', 'les kanji dont le dernier tracé était à revoir'], ['nouveaux', 'Nouveaux', 'les kanji jamais tracés'], ['tout', 'Tous les kanji', 'les plus fragiles d’abord'],
      ...NIVEAUX.filter((nv) => D.liste.some((k) => k.niveau === nv)).map((nv) => [nv.toLowerCase(), `Niveau ${nv}`, `les kanji enseignés au niveau ${nv}`])];
    const bloc = (mode, intro) => h('section', { class: 'kj-livre', 'aria-labelledby': `kj-m-${mode}` }, h('h2', { id: `kj-m-${mode}` }, NOM_MODE[mode]), h('p', { class: 'aide-courte' }, intro),
      h('ul', { class: 'kj-sources' }, ...sources.map(([s, nom, det]) => { const c = n(s); return h('li', {}, c ? lien(adr('ecrire', mode, s), [h('strong', {}, nom), ` · ${pluriel(c, 'kanji', 'kanji')}, ${det}`], 'kj-source') : h('span', { class: 'kj-source kj-source-vide' }, h('strong', {}, nom), ' · aucun kanji pour l’instant')); })));
    const choixTaille = h('div', { class: 'kj-filtres', role: 'group', 'aria-label': 'Nombre de kanji par série' }, ...TAILLES.map((t) => h('button', { type: 'button', class: 'kj-puce', 'aria-pressed': String(t === taille), on: { click: async () => { try { await reglerPref(ctx.journal, 'kanji.taille', t); } catch (e) { ctx.echec?.(e); return; } if (vivant) pageEcrire(); } } }, String(t))));
    corps.replaceChildren(
      h('p', { class: 'chapeau' }, 'Deux façons de s’exercer : recopier avec un gabarit gris sous le pinceau, puis écrire de mémoire à partir du sens et des lectures. Chaque tracé validé est enregistré ; une réussite aidée (modèle montré avant de tracer) ne compte pas comme un rappel.'),
      h('section', { class: 'kj-livre', 'aria-labelledby': 'kj-taille-t' }, h('h2', { id: 'kj-taille-t' }, 'Taille d’une série'), choixTaille),
      bloc('copie', 'Le kanji est affiché avec son ordre de traits ; le gabarit reste visible sous votre tracé.'),
      bloc('memoire', 'On vous donne le sens, les lectures et des exemples dont le kanji est masqué ; le modèle est caché.'));
    rafraichir = pageEcrire;
  }

  // ——— Séance d'écriture ———
  async function serie(mode, source) {
    if (!NOM_MODE[mode] || !(SOURCE_SERIE.test(source) || ID_VALIDE.test(source))) { introuvable(); return; }
    poserTitre(NOM_MODE[mode], NOM_MODE[mode]);
    corps.replaceChildren(h('p', { class: 'chargement', role: 'status' }, h('span', { class: 'chargement-trait', 'aria-hidden': 'true' }), 'Préparation des tracés…'));
    let kvg;
    try { kvg = await chargerTraces(ctx); } catch (e) {
      if (!vivant) return;
      corps.replaceChildren(noteTraces(e), h('p', { class: 'barre-actions' }, bouton('Réessayer', 'btn-principal', () => { serie(mode, source); }), lien(adr(), 'Retour à l’écritoire', 'btn btn-secondaire')));
      return;
    }
    if (!vivant) return;
    const idx = index(), j = jour();
    let cands, nomSerie;
    if (ID_VALIDE.test(source)) { const k = D.parId.get(source); if (!k) { introuvable(); return; } cands = [k]; nomSerie = `Kanji ${k.car}`; } else { const s = resoudreSerie(D, source, idx, j); if (!s) { introuvable(); return; } cands = s.kanji; nomSerie = s.titre; }
    const ecrivables = cands.filter((k) => kvg.traits(k.car).length > 0);
    const choisis = choisirKanjiSerie(ecrivables, idx, j, lirePref(ctx.journal, 'kanji.taille', 8));
    poserTitre(`${NOM_MODE[mode]} · ${nomSerie}`, NOM_MODE[mode]);
    if (!choisis.length) {
      corps.replaceChildren(note({ type: 'info', texte: cands.length ? 'Aucun de ces kanji n’a de tracé dans les données KanjiVG.' : 'Rien à écrire dans cette sélection pour l’instant : aucun kanji n’y correspond.' }),
        h('p', { class: 'barre-actions' }, lien(adr('ecrire'), 'Choisir une autre série', 'btn btn-principal'), lien(adr(), 'Retour à l’écritoire', 'btn btn-secondaire')));
      return;
    }
    const resultats = [], total = choisis.length;
    let pos = 0, debut = ctx.maintenant();
    rafraichir = null;

    async function enregistrer(k, ok, aid) {
      try {
        await enregistrerReponse(ctx.journal, { id: idJournal(k.id), element: idJournal(k.id), facette: FACETTE, source: 'kanji', type: 'trace', copie: mode === 'copie' },
          { ok, ms: Math.max(0, Math.round(ctx.maintenant() - debut)), ctx: 'pratique', aid });
        return true;
      } catch (e) { ctx.echec?.(e); return false; }
    }

    function etape() {
      const k = choisis[pos], chemins = kvg.traits(k.car), modele = modeleKanji(chemins);
      debut = ctx.maintenant();
      let fini = false, gabarit = null;
      const valider = h('button', { type: 'button', class: 'btn btn-principal', id: 'kj-valider', disabled: true }, 'Valider le tracé');
      const zone = creerZoneTrace({ id: 'kj-zone', chemins, etiquette: mode === 'copie' ? `Zone d’écriture : recopiez le kanji ${k.car}` : `Zone d’écriture : kanji « ${k.sens} »`, surChangement: (nb) => { valider.disabled = nb === 0 || fini; } });
      if (mode === 'copie') { const svg = zone.element.querySelector('.zt-svg'); gabarit = calqueModele(chemins, { guide: true }); svg.insertBefore(gabarit, svg.querySelector('.zt-user')); }
      const retour = h('div', { class: 'kj-retour', role: 'status', 'aria-live': 'polite' });
      const oublie = mode === 'memoire' ? h('button', { type: 'button', class: 'btn btn-secondaire', id: 'kj-oubli' }, 'Je ne m’en souviens pas') : null;

      async function conclure(res, ok, aid) {
        if (fini) return;
        valider.disabled = true; if (oublie) oublie.disabled = true;
        if (!(await enregistrer(k, ok, aid))) { valider.disabled = zone.nbTraits() === 0; if (oublie) oublie.disabled = false; return; }
        fini = true; gabarit?.remove(); zone.corriger(res);
        resultats[pos] = { k, ok };
        const derniere = pos + 1 >= total, aide = aid === 'decisive';
        retour.replaceChildren(
          h('p', { class: res.reussi ? 'kj-verdict kj-ok' : 'kj-verdict kj-ko' }, res.reussi ? (aide ? 'Réussi avec le modèle : enregistré comme aidé.' : 'Juste.') : res.abandon ? 'Pas de souci.' : 'À revoir.'),
          h('p', {}, phraseCorrection(res, mode === 'copie')),
          res.abandon ? null : h('ol', { class: 'kj-bilan-traits', 'aria-label': 'Bilan trait par trait' }, ...res.bilan.map((b) => h('li', { 'data-statut': b.statut }, h('span', { class: 'kj-trait-glyphe', 'aria-hidden': 'true' }, b.statut === 'ok' ? '✓' : '✕'), ` Trait ${b.trait} : ${LIBELLE_TRAIT[b.statut]}`))),
          h('p', { class: 'barre-actions' }, res.reussi ? null : bouton('Réessayer ce kanji', 'btn-secondaire', () => etape(), { id: 'kj-reessayer' }),
            bouton(derniere ? 'Voir le bilan' : 'Kanji suivant', 'btn-principal', () => { pos++; if (pos >= total) bilanFinal(); else etape(); }, { id: 'kj-suite' }), lien(adr('fiche', k.id), 'Fiche du kanji', 'btn btn-secondaire')));
        retour.querySelector('#kj-suite')?.focus();
      }
      valider.addEventListener('click', () => {
        const traces = zone.traces();
        if (!traces.length) return;
        const res = corrigerKanji(modele, traces);
        conclure(res, res.reussi, mode === 'memoire' && zone.aMontreModele() ? 'decisive' : undefined);
      });
      oublie?.addEventListener('click', () => conclure({ reussi: false, abandon: true, score: 0, diagnostics: [], fautifs: [], bilan: [], nbAttendus: chemins.length, nbTraces: zone.nbTraits() }, false, undefined));
      if (oublie) zone.actions.append(oublie);

      const consigne = mode === 'copie'
        ? [h('p', { class: 'kj-consigne' }, 'Recopiez ce kanji : le gabarit gris est sous votre pinceau. Suivez l’ordre des traits.'),
          h('div', { class: 'kj-copie-modele' }, h('span', { class: 'kj-grand', lang: 'ja' }, k.car), svgModele(chemins, { anime: true, titre: `Ordre des traits de ${k.car}` })),
          h('p', { class: 'kj-sens-ligne' }, k.sens)]
        : [h('p', { class: 'kj-consigne' }, 'Écrivez de mémoire le kanji qui correspond :'),
          h('p', { class: 'kj-sens-grand' }, k.sens),
          h('p', { class: 'kj-lectures' }, h('span', {}, 'On : '), h('span', { lang: 'ja' }, k.on.join('、') || '—'), h('span', {}, ' · kun : '), h('span', { lang: 'ja' }, k.kun.join('、') || '—')),
          k.exemples.length ? h('p', { class: 'kj-indices', lang: 'ja' }, k.exemples.map((x) => masquerExemple(x, k.car)).join('・')) : null,
          h('p', { class: 'aide-courte' }, 'Si vous montrez le modèle avant de tracer, la réponse est enregistrée comme aidée.')];
      corps.replaceChildren(
        h('div', { class: 'kj-seance-tete' }, h('p', { class: 'kj-progression' }, `${nomSerie} · kanji ${pos + 1} sur ${total}`), h('div', { class: 'kj-barre', 'aria-hidden': 'true' }, fixer(h('span', { class: 'kj-barre-rempli' }), '--p', `${Math.round((pos / total) * 100)}%`))),
        h('div', { class: 'kj-seance' }, h('div', { class: 'kj-seance-texte' }, ...consigne), h('div', { class: 'kj-seance-zone' }, h('div', { class: 'kj-feuille kj-feuille-ecriture' }, zone.element), h('p', { class: 'barre-actions' }, valider)), retour),
        h('p', {}, lien(adr('ecrire'), 'Quitter la série')));
    }

    function bilanFinal() {
      const faits = resultats.filter(Boolean), bons = faits.filter((x) => x.ok), rates = faits.filter((x) => !x.ok);
      poserTitre('Série terminée', 'Série terminée');
      corps.replaceChildren(h('section', { class: 'kj-livre kj-bilan', 'aria-labelledby': 'kj-bilan-t' },
        h('h2', { id: 'kj-bilan-t' }, 'Bilan de la série'),
        h('p', {}, `${pluriel(bons.length, 'kanji juste', 'kanji justes')} sur ${faits.length}. Vos tracés sont enregistrés ; les kanji ratés reviennent dans « À reprendre ».`),
        rates.length ? h('div', {}, h('h3', {}, 'À revoir'), h('ul', { class: 'kj-a-revoir' }, ...rates.map((x) => h('li', {}, lienFiche(x.k))))) : h('p', {}, 'Aucun kanji à revoir dans cette série.'),
        h('p', { class: 'barre-actions' }, bouton('Une autre série', 'btn-principal', () => { serie(mode, source); }), lien(adr('ecrire'), 'Choisir autre chose', 'btn btn-secondaire'), lien(adr(), 'Retour à l’écritoire', 'btn btn-secondaire'))));
    }
    etape();
  }

  try { D = chargerKanji(ctx); } catch (e) { erreur(e); return v; }
  queueMicrotask(() => {
    if (!vivant) return;
    const a1 = args[1];
    try {
      if (sousVue === 'hub') hub();
      else if (sousVue === 'parcourir') pageParcourir();
      else if (sousVue === 'liste') pageListe();
      else if (sousVue === 'fiche' && a1) pageFiche(a1);
      else if (sousVue === 'chercher') pageRecherche();
      else if (sousVue === 'ecrire' && a1 && args[2]) serie(a1, args[2]);
      else if (sousVue === 'ecrire') pageEcrire();
      else introuvable();
    } catch (e) { erreur(e); }
  });
  return v;
}
