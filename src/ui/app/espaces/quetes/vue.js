// KOTONOHA 2 · espace « Quêtes et trophées » : niveau et XP, quêtes du jour, série (sans punition), trophées de maîtrise.
import { h, NB } from '../../dom.js';
import { enteteVue } from '../../art/ornements.js';
import { bilanCourant, jaugeXp, listeQuetes, mesuresMaitrise, fichesMures, trophees, texteSuivant } from '../../jeu.js';
import { XP, texteXp, seuilNiveau, PALIERS, NIVEAU_MAX, LECONS_CURSUS } from '../../../../core/jeu.js';

const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);
const jours = (n) => `${n}${NB}jour${n > 1 ? 's' : ''}`;

export function vue(ctx) {
  const racine = h('div', { class: 'vue vue-quetes' });
  const zoneNiveau = h('section', { class: 'carte jeu-carte', 'aria-labelledby': 'qt-niveau' });
  const zoneSerie = h('section', { class: 'carte', 'aria-labelledby': 'qt-serie' });
  const zoneTrophees = h('section', { class: 'carte', 'aria-labelledby': 'qt-trophees' }, h('h2', { id: 'qt-trophees' }, 'Trophées de maîtrise'),
    h('p', { role: 'status', class: 'aide-courte' }, 'Calcul des trophées…'));
  const annonce = h('p', { class: 'kds-masque', role: 'status', 'aria-live': 'polite' });
  let actif = true, tour = 0;

  const rendre = () => {
    const n0 = ++tour, B = bilanCourant(ctx), n = B.niveau, s = B.serie;
    zoneNiveau.replaceChildren(
      h('div', { class: 'jeu-tete' }, h('span', { class: 'jeu-k jeu-k-grand', lang: 'ja', 'aria-hidden': 'true' }, n.k),
        h('div', {}, h('h2', { id: 'qt-niveau' }, `Niveau ${n.niveau} · ${n.titre}`),
          h('p', { class: 'jeu-niveau' }, `${texteXp(n.xp)} gagnés · ${texteXp(B.xpAujourdhui)} aujourd’hui`))),
      jaugeXp(n),
      h('p', { class: 'aide-courte jeu-reste' }, texteSuivant(n)),
      h('p', { class: 'aide-courte' }, `Cursus${NB}: ${B.lecons} leçon${B.lecons > 1 ? 's' : ''} terminée${B.lecons > 1 ? 's' : ''} sur ${LECONS_CURSUS} (N5 à N2).`),
      h('h3', {}, 'Quêtes du jour'), listeQuetes(B.quetes),
      h('p', { class: 'aide-courte' }, 'Deux quêtes reviennent chaque jour, la troisième change. Elles se remettent à zéro à minuit.'));
    zoneSerie.replaceChildren(h('h2', { id: 'qt-serie' }, 'Série de jours d’étude'),
      h('dl', { class: 'jeu-chiffres' },
        h('div', {}, h('dt', {}, 'Série en cours'), h('dd', {}, h('span', { lang: 'ja', 'aria-hidden': 'true', class: `jeu-serie${s.aujourdhui ? ' allumee' : ''}` }, '灯 '), jours(s.actuelle))),
        h('div', {}, h('dt', {}, 'Meilleure série'), h('dd', {}, jours(s.record))),
        h('div', {}, h('dt', {}, 'Jours d’étude en tout'), h('dd', {}, jours(s.total)))),
      h('p', { class: 'aide-courte' }, s.pardonne ? 'Un jour sans étude vient d’être pardonné : la série continue. ' : '',
        'Vos jours de repos ne comptent pas, et un jour manqué isolé est toujours pardonné. Le record et le total ne baissent jamais.'));
    // Trophées : mesures réelles, puis fiches mûres (chargement du paquet Anki, plus lent).
    const M = mesuresMaitrise(ctx);
    const dessiner = async () => {
      const T = await trophees(ctx, M);
      if (!actif || n0 !== tour) return;
      const obtenus = T.filter((t) => t.obtenu).length, nouveaux = T.filter((t) => t.nouveau);
      zoneTrophees.replaceChildren(h('h2', { id: 'qt-trophees' }, 'Trophées de maîtrise'),
        h('p', { class: 'jeu-niveau' }, h('b', {}, `${obtenus} sur ${T.length}`), ' obtenus. Ils récompensent ce que vous savez vraiment, pas le temps passé ; un trophée obtenu reste acquis.'),
        h('ul', { class: 'jeu-trophees' }, ...T.map((t) => h('li', { class: `jeu-trophee${t.obtenu ? ' obtenu' : ''}`, dataset: { trophee: t.id } },
          h('span', { class: 'jeu-trophee-k', lang: 'ja', 'aria-hidden': 'true' }, t.k),
          h('span', { class: 'jeu-trophee-t' }, h('b', {}, t.titre), h('span', {}, t.desc),
            h('span', { class: 'jeu-trophee-etat' }, t.obtenu ? 'Obtenu' : t.valeur === null ? 'En calcul' : `${fmt(Math.min(t.valeur, t.but))} sur ${fmt(t.but)}`))))));
      if (nouveaux.length) annonce.textContent = `Nouveau trophée${nouveaux.length > 1 ? 's' : ''} : ${nouveaux.map((t) => t.titre).join(', ')}.`;
    };
    dessiner().then(() => fichesMures(ctx)).then((f) => { if (actif && n0 === tour) { M.fichesMures = f; return dessiner(); } return null; }).catch(() => {});
  };

  racine.append(enteteVue('賞', h('h1', { tabindex: '-1' }, 'Quêtes et trophées'),
      h('p', { class: 'chapeau' }, 'Vos efforts se transforment en points d’expérience et en niveaux ; vos acquis réels, en trophées. Rien ne se perd : un jour sans étude ne retire rien.')),
    annonce,
    h('div', { class: 'jeu-grille' }, zoneNiveau, zoneSerie),
    zoneTrophees,
    h('section', { class: 'carte', 'aria-labelledby': 'qt-regles' }, h('h2', { id: 'qt-regles' }, 'Comment gagner de l’XP'),
      h('ul', { class: 'liste-liens' },
        h('li', {}, `Chaque réponse${NB}: ${texteXp(XP.reponse)}, juste ou non. Se tromper fait partie de l’apprentissage.`),
        h('li', {}, `Chaque section de leçon étudiée${NB}: ${texteXp(XP.section)}.`),
        h('li', {}, `Chaque leçon du cursus terminée${NB}: ${texteXp(XP.lecon)}.`),
        h('li', {}, `Chaque quête du jour terminée${NB}: ${texteXp(XP.quete)}, et ${texteXp(XP.journee)} de plus quand les trois sont faites.`)),
      h('p', { class: 'aide-courte' }, `Le niveau 2 demande ${texteXp(seuilNiveau(1))}, puis chaque niveau ${texteXp(50)} de plus. Chaque niveau demande aussi sa part du cursus (N5 à N2) : quelques leçons au début, puis davantage ; le niveau ${NIVEAU_MAX}, le dernier, s’atteint en terminant les ${LECONS_CURSUS} leçons. Paliers${NB}: `,
        PALIERS.map((p) => `${p.titre} (${p.k}, niveau ${p.des})`).join(', '), '. L’XP mesure l’effort fourni sur KOTONOHA 2 ; la maîtrise, elle, se lit dans les trophées et le Profil.')));
  rendre();
  return { titre: 'Quêtes et trophées', element: racine, maj: rendre, fin: () => { actif = false; } };
}
