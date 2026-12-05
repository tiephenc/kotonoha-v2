// KOTONOHA 2 · espace ATELIER (#/atelier) : l'écritoire. Routes : #/atelier (accueil), #/atelier/ecrire/<sujet> (rédaction ; `libre`,
// `unite-<n>`), #/atelier/production/<id> (reprendre une production), #/atelier/scene/<situation> (conversation).
// Aucune correction par IA : aucun service n'est connecté (point d'extension `correcteurExterne` dans correction.js).
import { h, brut, NB } from '../../dom.js';
import { bouton, lien } from '../../composants-app.js';
import { ecritoire } from './decor.js';
import { bandeauJeu } from '../../jeu.js';
import { ATELIER } from './donnees.js';
import { NIVEAUX, SEGMENT } from './logique.js';
import { vueEcriture, adresseProduction, listerProductions } from './ecriture.js';
import { vueScene, adresseScene } from './conversation.js';

const quand = (t) => { try { return new Date(t).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };

function hub(ctx) {
  const prods = h('ul', { class: 'atelier-productions', id: 'atelier-productions' });
  const etat = h('p', { class: 'chargement', role: 'status' }, 'Chargement de vos productions…');
  const corbeille = h('details', { class: 'atelier-corbeille', hidden: true }, h('summary', {}, 'Corbeille'));
  const listeCorbeille = h('ul', {});
  corbeille.append(listeCorbeille);

  const titreDe = (d) => d.data.titre || 'Texte libre';
  // Bandeau de jeu : productions écrites (terminées et brouillons), relues après chaque chargement.
  let nTextes = 0, nFinis = 0;
  const jeu = bandeauJeu(ctx, () => ({ titre: 'Textes écrits', valeur: String(nTextes), detail: nTextes ? `${nFinis} terminé${nFinis > 1 ? 's' : ''} · ${nTextes - nFinis} brouillon${nTextes - nFinis > 1 ? 's' : ''}` : 'Votre premier texte vous attend.' }));
  const charger = async () => {
    const [vives, mortes] = await Promise.all([listerProductions(ctx), listerProductions(ctx, { corbeille: true })]);
    const textes = vives.filter((d) => d.data?.genre !== 'conversation');
    nTextes = textes.length; nFinis = textes.filter((d) => d.data.etat === 'termine').length; jeu.maj();
    etat.classList.remove('chargement');
    etat.textContent = textes.length ? `${textes.length} production${textes.length > 1 ? 's' : ''}.` : 'Aucune production pour l’instant. Choisissez un sujet : votre texte est gardé au fil de l’écriture.';
    prods.replaceChildren(...textes.slice(0, 30).map((d) => h('li', { class: 'atelier-production' },
      h('a', { class: 'lnk', href: adresseProduction(d.id) }, h('span', { lang: 'ja' }, brut(titreDe(d)))),
      h('span', { class: 'aide-courte' }, ` · ${quand(d.t)} · ${d.data.longueur ?? 0} caractères · ${d.data.etat === 'termine' ? 'terminée' : 'brouillon'}`),
      d.conflits?.length ? h('span', { class: 'etiquette atelier-conflit-badge' }, 'En conflit : deux versions') : null)));
    corbeille.hidden = !mortes.length;
    corbeille.firstChild.textContent = `Corbeille (${mortes.length})`;
    listeCorbeille.replaceChildren(...mortes.map((d) => h('li', {}, h('span', { lang: 'ja' }, brut(d.data?.genre === 'conversation' ? `Conversation · ${d.data.titre}` : titreDe(d))), ' ',
      bouton('Restaurer', 'btn-discret', async () => { try { await ctx.docs.restaurer(d.id); await charger(); ctx.notifier('Production restaurée.'); } catch (e) { ctx.echec(e); } }))));
  };
  charger().catch((e) => { etat.textContent = `Vos productions n’ont pas pu être lues${NB}: ${e.message}.`; });

  // ——— Sujets par niveau ———
  const sujets = NIVEAUX.map((lv) => [lv, ATELIER.sujets.filter((s) => s.lv === lv)]).filter(([, l]) => l.length).map(([lv, l]) => h('details', { class: 'atelier-niveau', open: lv === 'N4' },
    h('summary', {}, h('span', { class: 'atelier-niveau-nom' }, lv), ` ${l.length} sujets`),
    h('ul', { class: 'atelier-sujets' }, ...l.map((s) => h('li', {}, h('a', { class: 'atelier-sujet', href: `#/atelier/ecrire/${s.id}` },
      h('span', { class: 'atelier-sujet-titre' }, s.t), h('span', { class: 'aide-courte' }, s.c), h('span', { class: 'aide-courte' }, `Points visés${NB}: ${s.g.map((g) => `〜${g}`).join(' ')} · ${s.len[0]} à ${s.len[1]} caractères`)))))));

  // ——— Écrire avec une leçon ———
  const champLecon = h('input', { id: 'atelier-lecon', class: 'fld-input atelier-lecon-champ', type: 'number', min: '1', max: '210', inputmode: 'numeric' });
  const msgLecon = h('p', { class: 'aide-courte', role: 'status' });
  const ouvrirLecon = () => {
    const n = Number(champLecon.value);
    if (!Number.isInteger(n) || n < 1 || n > 210) { msgLecon.textContent = 'Indiquez un numéro de leçon entre 1 et 210.'; champLecon.focus(); return; }
    location.hash = `#/atelier/ecrire/unite-${n}`;
  };
  champLecon.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ouvrirLecon(); } });

  // ——— Situations de conversation ———
  const scenes = NIVEAUX.map((lv) => [lv, ATELIER.scenarios.filter((s) => s.lv === lv)]).filter(([, l]) => l.length).map(([lv, l]) => h('div', { class: 'atelier-scenes-niveau' },
    h('h3', {}, lv),
    h('ul', { class: 'atelier-scenes' }, ...l.map((s) => h('li', {}, h('a', { class: 'atelier-scene', href: adresseScene(s.id) },
      h('span', { class: 'atelier-scene-titre' }, s.t), h('span', { class: 'aide-courte' }, `${s.cat} · registre ${s.reg} · ${s.turns.length} répliques`)))))));

  const element = h('div', { class: 'vue vue-atelier atelier-hub' },
    h('header', { class: 'atelier-entete' },
      h('div', {}, h('h1', { tabindex: '-1' }, 'Atelier'),
        h('p', { class: 'chapeau' }, 'Écrivez en japonais sur un sujet de votre niveau, comparez avec des exemples des leçons, puis jouez des situations de conversation. Vos textes sont gardés dans votre journal personnel.'),
        h('p', { class: 'aide-courte atelier-honnete' }, 'Aucune correction automatique : aucun service de correction n’est connecté et votre texte n’est envoyé nulle part. Les vérifications portent sur la forme (longueur, registre, ponctuation, points visés) ; la grille d’auto-évaluation est à cocher par vous.')),
      ecritoire()),
    jeu.element,
    h('div', { class: 'atelier-grille' },
      h('section', { class: 'atelier-bloc atelier-ecrire', 'aria-labelledby': 'atelier-et' },
        h('h2', { id: 'atelier-et' }, 'Écrire'),
        h('div', { class: 'barre-actions' }, h('a', { class: 'btn btn-principal', id: 'atelier-libre', href: '#/atelier/ecrire/libre' }, 'Texte libre')),
        ...sujets,
        h('div', { class: 'atelier-lecon' }, h('h3', {}, 'Écrire avec une leçon'),
          h('p', { class: 'aide-courte' }, 'Les points de grammaire d’une leçon du parcours deviennent les points visés.'),
          h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'atelier-lecon' }, 'Numéro de leçon (1 à 210)'), champLecon),
          h('div', { class: 'barre-actions' }, bouton('Écrire avec cette leçon', 'btn-secondaire', ouvrirLecon)), msgLecon)),
      h('section', { class: 'atelier-bloc atelier-scenes-bloc', 'aria-labelledby': 'atelier-ct' },
        h('h2', { id: 'atelier-ct' }, 'Converser'),
        h('p', { class: 'aide-courte' }, 'Une situation, des répliques à écouter, puis votre réponse à comparer avec des modèles commentés.'),
        ...scenes)),
    h('section', { class: 'atelier-bloc', 'aria-labelledby': 'atelier-pt' }, h('h2', { id: 'atelier-pt' }, 'Mes productions'), etat, prods, corbeille));
  return { titre: 'Atelier · KOTONOHA', element, maj: () => { charger().catch(() => {}); } };
}

export function vue(ctx, r) {
  const [a, b] = r.args ?? [];
  if (!a) return hub(ctx);
  if (a === 'ecrire' && b) return vueEcriture(ctx, b, null);
  if (a === 'production' && b && SEGMENT.test(b)) return vueEcriture(ctx, null, b);
  if (a === 'scene' && b) return vueScene(ctx, b);
  return { titre: 'Introuvable · Atelier', element: h('div', { class: 'vue vue-atelier' }, h('h1', { tabindex: '-1' }, 'Page introuvable'), h('p', {}, 'Cette page de l’atelier n’existe pas.'), lien('#/atelier', '← Retour à l’atelier')) };
}
