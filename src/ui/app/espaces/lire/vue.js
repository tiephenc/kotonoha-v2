// KOTONOHA 2 · espace LIRE (#/lire) : pupitre de lecture. Routes : #/lire (accueil), #/lire/lecon/<n> (texte du parcours),
// #/lire/texte/<id> (texte de l'apprenant), #/lire/nouveau, #/lire/modifier/<id>, #/lire/fusion/<id> (conflit), #/lire/corbeille.
// Aucun article n'est récupéré en ligne : l'apprenant colle ses textes, qui restent dans son journal (documents `texte`).
import { h, brut, NB, jaFurigana } from '../../dom.js';
import { bouton, lien } from '../../composants-app.js';
import { etiquetteLecon } from '../../routeur.js';
import { sectionEtudiee } from '../../../../core/parcours.js';
import { pupitre } from './decor.js';
import { bandeauJeu } from '../../jeu.js';
import { niveauCourant } from '../../vue-parcours.js';
import { vueLecon } from './lecon.js';
import { vueTexte, vueNouveau, vueModifier, vueFusion, vueCorbeille } from './personnel.js';
import { chercherTextes, textesParNiveau, segmentDeDoc, statistiques, dateFr, motsRetenus } from './logique.js';

function hub(ctx) {
  const listeTextes = h('ul', { class: 'lire-feuillets', id: 'lire-textes' });
  const etatTextes = h('p', { class: 'chargement', role: 'status' }, 'Chargement de vos textes…');
  const recherche = h('input', { id: 'lire-recherche', class: 'fld-input', type: 'search', autocomplete: 'off' });
  const zoneRecherche = h('div', { class: 'fld lire-recherche', hidden: true }, h('label', { class: 'fld-label', for: 'lire-recherche' }, 'Retrouver un texte'), recherche);
  const lienCorbeille = h('a', { class: 'lnk', href: '#/lire/corbeille', id: 'lire-corbeille' }, 'Corbeille');
  const listeMots = h('ul', { class: 'lire-mots-liste', id: 'lire-mes-mots' });
  const etatMots = h('p', { class: 'aide-courte', role: 'status' });
  let docs = [], notes = [];

  const adresseSource = (d) => {
    const s = d.data.source;
    if (s?.sorte === 'texte') return `#/lire/texte/${s.ref}`;
    if (s?.sorte === 'lecon') { const l = ctx.cat.lecons().find((x) => x.lecture?.loc === s.ref); return l ? `#/lire/lecon/${l.numero}` : null; }
    return null;
  };
  const rendreTextes = () => {
    const vus = chercherTextes(docs, recherche.value);
    zoneRecherche.hidden = docs.length < 4;
    etatTextes.textContent = !docs.length ? 'Aucun texte pour l’instant. Collez un extrait que vous lisez (article, page, message) : il sera gardé ici, avec ses mots et vos observations.' : !vus.length ? 'Aucun texte ne correspond à cette recherche.' : `${vus.length} texte${vus.length > 1 ? 's' : ''}.`;
    listeTextes.replaceChildren(...vus.map((d) => {
      const st = statistiques(d.data.texte);
      return h('li', { class: 'lire-feuillet' },
        h('a', { href: `#/lire/texte/${segmentDeDoc(d.id)}`, class: 'lire-feuillet-lien' }, h('span', { class: 'lire-feuillet-titre', lang: 'ja' }, brut(d.data.titre))),
        h('span', { class: 'lire-meta' }, `${d.data.source || 'Source non précisée'}${d.data.date ? ` · ${dateFr(d.data.date)}` : ''} · ${st.caracteres.toLocaleString('fr-FR')} caractères`),
        d.conflits.length ? h('span', { class: 'lire-badge' }, 'En conflit : deux versions') : null);
    }));
  };
  recherche.addEventListener('input', rendreTextes);
  const rendreMots = () => {
    const mots = motsRetenus(notes);
    etatMots.textContent = mots.length ? `${mots.length} mot${mots.length > 1 ? 's' : ''} retenu${mots.length > 1 ? 's' : ''}.` : 'Aucun mot retenu. Dans un texte, activez le dictionnaire, touchez un mot puis « Retenir ce sens ».';
    listeMots.replaceChildren(...mots.slice(0, 40).map((d) => {
      const a = adresseSource(d);
      return h('li', { class: 'lire-mot-ligne' },
        h('span', { lang: 'ja', class: 'lire-mot' }, brut(d.data.mot)), d.data.lecture ? h('span', { lang: 'ja', class: 'aide-courte' }, brut(`【${d.data.lecture}】`)) : null,
        h('span', d.data.langue === 'en' ? { lang: 'en' } : {}, brut(d.data.sens)),
        a ? h('a', { class: 'lnk aide-courte', href: a }, `vu dans « ${d.data.source.titre} »`) : null,
        bouton('Retirer', 'btn-discret', async () => {
          try {
            const r = await ctx.docs.corbeille(d.id);
            if (!r.saved) { ctx.confirmer(r, ''); return; }
            window.KDS.toast(`« ${d.data.mot} » retiré de vos mots.`, { type: 'succes', action: { libelle: 'Annuler', run: async () => { try { await ctx.docs.restaurer(d.id); await charger(); } catch (e) { ctx.echec(e); } } } });
            await charger();
          } catch (e) { ctx.echec(e); }
        }));
    }));
  };
  const charger = async () => {
    [docs, notes] = await Promise.all([ctx.docs.lister('texte'), ctx.docs.lister('note')]);
    const nb = (await ctx.docs.lister('texte', { corbeille: true })).length;
    lienCorbeille.textContent = nb ? `Corbeille (${nb})` : 'Corbeille';
    rendreTextes(); rendreMots();
  };
  charger().catch((e) => { etatTextes.textContent = `Vos textes n’ont pas pu être lus${NB}: ${e.message}.`; });

  // ——— Casier des textes du parcours ———
  const groupes = textesParNiveau(ctx.cat);
  const estLu = (l) => sectionEtudiee(ctx.prefs(), l.numero, 'reading');
  const jaugeLus = (p) => { const i = h('i', {}); i.style.setProperty('--l', `${Math.round(p * 100)}%`); return h('span', { class: 'module-jauge', 'aria-hidden': 'true' }, i); };
  const casier = groupes.map((g) => {
    const lus = g.lecons.filter(estLu).length;
    return h('details', { class: 'lire-niveau', open: g.niveau === 'N4' },
      h('summary', {}, h('span', { class: 'lire-niveau-nom' }, g.niveau), ` ${g.lecons.length} textes · ${lus} lu${lus > 1 ? 's' : ''}`, jaugeLus(g.lecons.length ? lus / g.lecons.length : 0)),
      h('ol', { class: 'lire-lecons' }, ...g.lecons.map((l) => {
        const lu = sectionEtudiee(ctx.prefs(), l.numero, 'reading'), nq = l.lecture.qs?.length ?? 0;
        return h('li', {}, h('a', { href: `#/lire/lecon/${l.numero}`, class: 'lire-lecon-lien' },
          jaFurigana(l.lecture.title, 'span', { class: 'lire-lecon-titre' }),
          h('span', { class: 'lire-meta' }, `Leçon ${etiquetteLecon(l.numero)} · ${nq} question${nq > 1 ? 's' : ''}${lu ? ' · lu' : ''}`)));
      })));
  });

  // Bandeau de jeu et prochain texte (V1) : le premier texte non lu du niveau en cours, sinon du premier niveau qui en a.
  const toutes = groupes.flatMap((g) => g.lecons), nLus = toutes.filter(estLu).length;
  const jeu = bandeauJeu(ctx, () => ({ titre: 'Lectures', valeur: `${nLus} / ${toutes.length}`, detail: `${nLus} texte${nLus > 1 ? 's' : ''} du parcours lu${nLus > 1 ? 's' : ''} sur ${toutes.length}`, part: toutes.length ? nLus / toutes.length : 0 }));
  let nivCour = null; try { nivCour = niveauCourant(ctx, ctx.prefs()).n; } catch { /* catalogue partiel */ }
  const suite = (groupes.find((g) => g.niveau === nivCour)?.lecons.find((l) => !estLu(l))) ?? toutes.find((l) => !estLu(l)) ?? null;
  const etape = h('section', { class: 'carte etape-suivante', 'aria-labelledby': 'lire-suite-t' },
    h('div', { class: 'etape-suivante-tete' },
      h('div', {}, h('p', { class: 'etape-suivante-t' }, suite ? 'Prochain texte' : 'Tous les textes du parcours sont lus'),
        suite ? jaFurigana(suite.lecture.title, 'h2', { id: 'lire-suite-t' }) : h('h2', { id: 'lire-suite-t' }, 'Bravo : continuez avec vos propres lectures.'),
        suite ? h('p', { class: 'aide-courte' }, `Niveau ${suite.niveau} · Leçon ${etiquetteLecon(suite.numero)} · ${suite.lecture.qs?.length ?? 0} question${(suite.lecture.qs?.length ?? 0) > 1 ? 's' : ''}`) : null),
      suite ? h('a', { class: 'btn btn-principal', href: `#/lire/lecon/${suite.numero}` }, 'Lire ce texte') : h('a', { class: 'btn btn-principal', href: '#/lire/nouveau' }, 'Ajouter un texte')));

  const element = h('div', { class: 'vue vue-lire lire-hub' },
    h('header', { class: 'lire-entete' },
      h('div', {}, h('h1', { tabindex: '-1' }, 'Lire'),
        h('p', { class: 'chapeau' }, 'Les textes du parcours, du N5 au N1, et vos propres lectures : un article, une page, un message. Touchez un mot pour son sens, retenez ceux qui comptent, notez ce que vous remarquez.')),
      pupitre()),
    jeu.element, etape,
    h('div', { class: 'lire-grille' },
      h('section', { class: 'lire-bloc lire-pupitre', 'aria-labelledby': 'lire-mt' },
        h('h2', { id: 'lire-mt' }, 'Mes textes'),
        h('div', { class: 'barre-actions' }, h('a', { class: 'btn btn-secondaire', href: '#/lire/nouveau', id: 'lire-ajouter' }, 'Ajouter un texte'), lienCorbeille),
        zoneRecherche, etatTextes, listeTextes,
        h('p', { class: 'aide-courte lire-prive' }, 'Vos textes restent privés : gardés dans votre journal personnel, jamais publiés ni partagés. KOTONOHA ne récupère aucun article en ligne : collez l’extrait que vous lisez.')),
      h('section', { class: 'lire-bloc lire-casier', 'aria-labelledby': 'lire-ct' },
        h('h2', { id: 'lire-ct' }, 'Textes du parcours'),
        casier.length ? casier : h('p', { class: 'aide-courte' }, 'Aucun texte de lecture dans le catalogue.'))),
    h('section', { class: 'lire-bloc', 'aria-labelledby': 'lire-wt' }, h('h2', { id: 'lire-wt' }, 'Mes mots'), etatMots, listeMots));
  return { titre: 'Lire · KOTONOHA', element, maj: () => { jeu.maj(); charger().catch(() => {}); } };
}

export function vue(ctx, r) {
  const [a, b] = r.args ?? [];
  if (!a) return hub(ctx);
  if (a === 'lecon' && b) return vueLecon(ctx, b);
  if (a === 'texte' && b) return vueTexte(ctx, b);
  if (a === 'nouveau') return vueNouveau(ctx);
  if (a === 'modifier' && b) return vueModifier(ctx, b);
  if (a === 'fusion' && b) return vueFusion(ctx, b);
  if (a === 'corbeille') return vueCorbeille(ctx);
  return { titre: 'Introuvable · Lire', element: h('div', { class: 'vue vue-lire' }, h('h1', { tabindex: '-1' }, 'Page introuvable'), h('p', {}, 'Cette page de Lire n’existe pas.'), lien('#/lire', '← Retour à Lire')) };
}
