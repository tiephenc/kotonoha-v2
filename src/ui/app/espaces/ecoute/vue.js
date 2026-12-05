// KOTONOHA 2 · espace Écoute (#/ecoute) : le laboratoire d'écoute, une engawa le soir avec un poste de radio.
// Adresses : #/ecoute (niveau en cours), #/ecoute/n4 (programme d'un niveau), #/ecoute/l12[/shadowing|dictee|comprendre] (une écoute).
import { h, jaFurigana } from '../../dom.js';
import { note, lien } from '../../composants-app.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { niveauCourant } from '../../vue-parcours.js';
import { etiquetteLecon } from '../../routeur.js';
import { synthese } from '../../voix.js';
import { listerEcoutes, compterParNiveau, NIVEAUX, aDesQuestions } from './ecoutes.js';
import { sceneEngawa } from './engawa.js';
import { bandeauVoix } from './lecteur.js';
import { MODES, adresse, adresseNiveau, avancement, pluriel } from './commun.js';
import { pageEcouter } from './page-ecouter.js';
import { bandeauJeu } from '../../jeu.js';
import { pageShadowing } from './page-shadowing.js';
import { pageDictee } from './page-dictee.js';
import { pageComprendre } from './page-comprendre.js';

const PAGES = { ecouter: pageEcouter, shadowing: pageShadowing, dictee: pageDictee, comprendre: pageComprendre };
const PAS = 15;
const LIBELLE_STATUT = { 'estime-v1': 'niveau estimé', 'estime-editorial-nouveau': 'niveau estimé, choix éditorial', verifie: 'niveau vérifié' };

function resumeAvancement(a, e) {
  const p = [];
  if (a.dicteeEssayees) p.push(`dictée : ${a.dicteeReussies} réussie${a.dicteeReussies > 1 ? 's' : ''} sur ${a.dicteeEssayees} essayée${a.dicteeEssayees > 1 ? 's' : ''}`);
  if (a.questionsRepondues) p.push(`questions : ${a.questionsReussies} sur ${e.questions.length}`);
  if (a.shadowing) p.push('shadowing noté');
  return p.length ? p.join(' · ') : 'pas encore travaillée';
}

function pageAccueil(ctx, ecoutes, args) {
  const comptes = compterParNiveau(ecoutes);
  const demande = /^n[1-5]$/.test(args[0] ?? '') ? args[0].toUpperCase() : null;
  const courant = niveauCourant(ctx, ctx.prefs()).n;
  const niveau = demande ?? (comptes[courant] ? courant : NIVEAUX.find((n) => comptes[n]) ?? 'N5');
  const liste = ecoutes.filter((e) => e.niveau === niveau);
  const avs = new Map(liste.map((e) => [e.id, avancement(ctx.journal, e)]));
  const suivante = liste.find((e) => avs.get(e.id).vide);
  // Écoutes travaillées (au moins un mode essayé), par niveau : jauges des plaques et bandeau de jeu.
  const faitesPar = Object.fromEntries(NIVEAUX.map((n) => [n, 0]));
  for (const e of ecoutes) if (!(e.niveau === niveau ? avs.get(e.id) : avancement(ctx.journal, e)).vide) faitesPar[e.niveau] = (faitesPar[e.niveau] ?? 0) + 1;
  const nFaites = Object.values(faitesPar).reduce((a, b) => a + b, 0);
  const jeu = bandeauJeu(ctx, () => ({ titre: 'Écoutes travaillées', valeur: `${nFaites} / ${ecoutes.length}`, detail: `${nFaites} sur ${ecoutes.length}, tous niveaux`, part: ecoutes.length ? nFaites / ecoutes.length : 0 }));
  const jauge = (p) => { const i = h('i', {}); i.style.setProperty('--l', `${Math.round(p * 100)}%`); return h('span', { class: 'module-jauge', 'aria-hidden': 'true' }, i); };
  const niveaux = h('nav', { 'aria-label': 'Niveaux d’écoute' }, h('ul', { class: 'ec-niveaux' }, ...NIVEAUX.map((n) =>
    h('li', {}, h('a', { class: 'ec-plaque-niv', href: adresseNiveau(n), ...(n === niveau ? { 'aria-current': 'page' } : {}) }, h('strong', {}, n), h('span', {}, pluriel(comptes[n], 'écoute')),
      comptes[n] ? jauge((faitesPar[n] ?? 0) / comptes[n]) : null)))));
  let montrees = PAS;
  const ol = h('ol', { class: 'ec-programme' });
  const plus = h('button', { type: 'button', class: 'btn btn-secondaire' }, '');
  const dessiner = () => {
    ol.replaceChildren(...liste.slice(0, montrees).map((e, i) => {
      const a = avs.get(e.id);
      return h('li', { class: 'ec-prog-ligne', dataset: { fait: a.vide ? '0' : '1' } },
        h('span', { class: 'ec-prog-n', 'aria-hidden': 'true' }, String(i + 1)),
        h('div', { class: 'ec-prog-corps' },
          h('a', { class: 'ec-prog-titre', href: adresse(e.id), lang: 'ja' }, jaFurigana(e.titre)),
          h('p', { class: 'aide-courte' }, `${e.methode ? 'Unité d’entraînement' : 'Leçon'} ${etiquetteLecon(e.lecon)} · ${e.lignes.length} répliques · ${aDesQuestions(e) ? pluriel(e.questions.length, 'question') : 'sans question'} · ${resumeAvancement(a, e)}`)));
    }));
    const reste = liste.length - montrees;
    plus.hidden = reste <= 0; plus.textContent = `Voir les ${Math.min(PAS, Math.max(reste, 0))} suivantes (${Math.max(reste, 0)} restantes)`;
  };
  plus.addEventListener('click', () => { montrees += PAS; dessiner(); });
  dessiner();
  const methodes = h('ul', { class: 'ec-methodes' },
    h('li', {}, h('strong', {}, 'Écouter'), ' : le dialogue à vitesse réglable, réplique par réplique, avec la transcription cachée.'),
    h('li', {}, h('strong', {}, 'Shadowing'), ' : une réplique, puis un temps minuté pour la redire à voix haute.'),
    h('li', {}, h('strong', {}, 'Dictée'), ' : écrire ce qu’on entend, en kana, complète ou à trous.'),
    h('li', {}, h('strong', {}, 'Comprendre'), ' : les questions de compréhension orale du dialogue.'));
  const noeuds = [
    h('section', { class: 'ec-accroche' }, h('div', { class: 'ec-scene-cadre' }, sceneEngawa()),
      h('div', { class: 'ec-accroche-texte' }, h('p', { class: 'chapeau' }, 'Le soir, sur l’engawa, le poste de radio joue des dialogues du parcours. Écoutez d’abord sans lire, puis vérifiez : transcription, shadowing, dictée, questions.'), methodes)),
    jeu.element,
    niveaux,
    // Prochaine étape (V1) : la première écoute non travaillée du niveau, un seul bouton principal.
    suivante ? h('section', { class: 'carte ec-suite etape-suivante', 'aria-labelledby': 'ec-suite-t' }, h('div', { class: 'etape-suivante-tete' },
      h('div', {}, h('p', { class: 'etape-suivante-t' }, 'Prochaine étape'), h('h2', { id: 'ec-suite-t' }, 'À écouter ensuite'),
        h('p', {}, h('a', { class: 'lnk', href: adresse(suivante.id), lang: 'ja' }, jaFurigana(suivante.titre)), ` · ${niveau}, leçon ${etiquetteLecon(suivante.lecon)}`),
        h('p', { class: 'aide-courte' }, 'La première écoute de ce niveau que vous n’avez pas encore travaillée.')),
      h('a', { class: 'btn btn-principal', href: adresse(suivante.id) }, 'Écouter'))) : null,
    h('section', { 'aria-labelledby': 'ec-prog-t' }, h('h2', { id: 'ec-prog-t' }, `Programme ${niveau}`),
      h('p', { class: 'aide-courte' }, `${pluriel(liste.length, 'écoute')} dans ce niveau, dans l’ordre du parcours. Le niveau indiqué est estimé, non certifié.`),
      ol, plus),
  ];
  return { noeuds };
}

/** @param {any} ctx @param {{args?: string[]}} r */
export function vue(ctx, r) {
  const args = r?.args ?? [];
  const racine = h('div', { class: 'vue vue-ecoute' });
  const fins = [];
  let corps = null, titre = 'Écoute';
  let ecoutes = [];
  try { ecoutes = listerEcoutes(ctx.cat); } catch (err) {
    racine.append(h('h1', { tabindex: '-1' }, 'Écoute'), note({ type: 'erreur', texte: `Les écoutes n’ont pas pu être lues : ${err.message}. Vos données ne sont pas touchées.` }));
    return { titre, element: racine };
  }
  const voix = bandeauVoix(ctx);
  fins.push(voix.fin);
  const id = args[0];
  const estNiveau = /^n[1-5]$/.test(id ?? '');
  const e = id && !estNiveau ? ecoutes.find((x) => x.id === id) : null;
  if (id && !estNiveau && !e) {
    voix.fin();
    racine.append(h('h1', { tabindex: '-1' }, 'Écoute introuvable'), note({ type: 'info', texte: 'Cette écoute n’existe pas dans le catalogue.' }), h('p', {}, lien('#/ecoute', 'Retour au laboratoire d’écoute')));
    return { titre: 'Écoute introuvable', element: racine };
  }
  if (e) {
    const mode = MODES.some((m) => m[0] === args[1]) ? args[1] : 'ecouter';
    titre = `Écoute · ${sansFurigana(e.titre)}`;
    corps = PAGES[mode]({ ctx, e, voix });
    fins.push(corps.fin);
    const modes = h('nav', { 'aria-label': 'Manières de travailler cette écoute' }, h('ul', { class: 'ec-modes' }, ...MODES.map(([m, nom]) =>
      h('li', {}, h('a', { class: 'ec-mode', href: adresse(e.id, m), ...(m === mode ? { 'aria-current': 'page' } : {}) }, nom)))));
    racine.append(h('p', {}, lien(adresseNiveau(e.niveau), `← Programme ${e.niveau}`)),
      h('h1', { tabindex: '-1', lang: 'ja' }, jaFurigana(e.titre)),
      h('p', { class: 'aide-courte' }, `${e.niveau} · ${e.methode ? 'unité d’entraînement' : 'leçon'} ${etiquetteLecon(e.lecon)} · ${LIBELLE_STATUT[e.statut] ?? e.statut}, non certifié · ${e.lignes.length} répliques`),
      modes, ...corps.noeuds);
  } else {
    const p = pageAccueil(ctx, ecoutes, args);
    racine.append(h('h1', { tabindex: '-1' }, 'Écoute'), ...p.noeuds, h('section', { class: 'ec-voix-pied' }, h('h2', {}, 'La voix du poste'), voix.element));
  }
  return {
    titre, element: racine,
    fin: () => { for (const f of fins) { try { f(); } catch { /* arrêt en douceur */ } } try { synthese()?.cancel(); } catch { /* rien à arrêter */ } },
    maj: () => { voix.maj(); corps?.maj?.(); },
  };
}
