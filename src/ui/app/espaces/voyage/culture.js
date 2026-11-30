// KOTONOHA 2 · CULTURE (#/culture) : l'almanach (koyomi) du Japon, éphéméride à feuilles détachables (himekuri).
// Jour et semaine : saisons (24 sekki), jours fériés calculés selon la loi (reports, équinoxes), fêtes et coutumes, jalons historiques, avec
// leurs sources. Les données sont datées et séparées du calcul (culture-donnees.js, culture-calendrier.js) pour pouvoir être actualisées.
import { h, jaFurigana, melange } from '../../dom.js';
import { META, SOURCES } from './culture-donnees.js';
import {
  cleLocale, jourSemaine, evenementsAPartir, semaineDe, sekkiDu, sekkiAnnee, jalonsDu, reiwa, lacunes, anneeCalculable, ecartJours, equinoxePubliee,
  SEMAINE_JA, SEMAINE_FR, MOIS_FR,
} from './culture-calendrier.js';

const dateLongue = (k) => { const [y, m, d] = k.split('-').map(Number); return `${SEMAINE_FR[jourSemaine(k)]} ${d === 1 ? '1er' : d} ${MOIS_FR[m - 1]} ${y}`; };
const dateCourte = (k) => { const [, m, d] = k.split('-').map(Number); return `${d === 1 ? '1er' : d} ${MOIS_FR[m - 1]}`; };
const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.mouvement === 'reduit';
const quand = (n) => (n === 0 ? 'aujourd’hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 0 ? `dans ${n} jours` : `il y a ${-n} jours`);
const lienSource = (src) => h('a', { href: src[1], target: '_blank', rel: 'noopener noreferrer' }, src[0]);
const GENRE = { shuku: '祝日 · jour férié', gyoji: '行事 · fête ou coutume' };

export function vue(ctx) {
  const racine = h('div', { class: 'vue vue-culture' });
  let vivant = true, page = 0;
  const aujourdhui = () => cleLocale(ctx.maintenant());

  function feuille(k, evt, aujourd) {
    const dow = jourSemaine(k), [y, m, d] = k.split('-').map(Number), ere = reiwa(k), rouge = dow === 0 || (evt && evt.t === 'shuku');
    const sk = anneeCalculable(y) ? sekkiDu(k) : null, jalons = jalonsDu(k);
    return h('article', { class: `cu-feuille${rouge ? ' cu-rouge' : ''}`, 'data-jour': k },
      h('header', { class: 'cu-haut' }, h('span', { class: 'cu-an' }, String(y), ere ? ' · ' : '', ere ? h('span', { lang: 'ja' }, ere.texte) : null), h('span', { class: 'cu-mois' }, h('b', { lang: 'ja' }, `${m}月`), ` ${MOIS_FR[m - 1]}`)),
      h('div', { class: 'cu-jour' }, h('span', { class: 'cu-num' }, String(d)), h('span', { class: 'cu-sem' }, h('b', { lang: 'ja' }, `${SEMAINE_JA[dow]}曜日`), ` ${SEMAINE_FR[dow]}`)),
      evt
        ? h('div', { class: 'cu-evt' }, h('span', { class: 'cu-genre' }, GENRE[evt.t]), h('p', { class: 'cu-evt-nom' }, jaFurigana(evt.j)), h('p', { class: 'cu-evt-desc' }, melange(evt.f)),
          h('p', { class: 'cu-pied' }, h('span', { class: 'cu-quand' }, `${dateLongue(k)}, ${quand(ecartJours(aujourd, k))}`), ' · ', lienSource(evt.src)))
        : h('div', { class: 'cu-evt cu-evt-calme' }, h('p', { class: 'cu-evt-desc' }, 'Pas de jour férié ni de fête ce jour-là : une page tranquille.')),
      sk ? h('p', { class: 'cu-sekki' }, h('span', { class: 'cu-genre' }, '二十四節気'), ' ', h('span', { lang: 'ja', class: 'cu-sekki-ja' }, sk.actuelle.j), ` (${sk.actuelle.r}) : ${sk.actuelle.fr.toLowerCase()}`) : null,
      jalons.length ? h('div', { class: 'cu-jalons' }, h('span', { class: 'cu-genre' }, 'Ce jour dans l’histoire'), jalons.map((j) => h('p', {}, h('strong', {}, `${j.an} · `), j.f, ' ', lienSource(j.src)))) : null);
  }

  function rendre() {
    const k = aujourdhui(), annee = Number(k.slice(0, 4));
    racine.replaceChildren(h('h1', { tabindex: '-1' }, 'Le Japon au fil de l’année'));
    if (!anneeCalculable(annee)) {
      racine.append(h('p', { class: 'chapeau' }, `L’éphéméride couvre les années ${META.premiereAnneeCalcul} à ${META.derniereAnneeCalcul} ; l’année ${annee} est hors de cette plage.`)); return;
    }
    const venir = evenementsAPartir(k, 365), jourEvt = venir.find((e) => e.k === k) || null, pages = [jourEvt, ...venir.filter((e) => e.k !== k)];
    page = Math.min(page, pages.length - 1);
    const semaine = semaineDe(k), sk = sekkiDu(k), lac = lacunes(annee);
    const duree = Math.max(1, ecartJours(sk.actuelle.k, sk.suivante.k)), ecoules = Math.min(duree, sk.joursEcoules);
    const cur = pages[page];
    const feuilleCourante = h('div', { class: 'cu-courante', 'aria-live': 'polite' }, feuille(page === 0 ? k : cur.k, cur, k));
    const prec = h('button', { type: 'button', class: 'btn btn-secondaire', id: 'cu-prec', disabled: page === 0 }, 'Page précédente');
    const suiv = h('button', { type: 'button', class: 'btn btn-principal', id: 'cu-suiv', disabled: page >= pages.length - 1 }, 'Arracher la page');
    const aller = (d) => {
      const fait = () => { page = Math.max(0, Math.min(pages.length - 1, page + d)); rendre(); const b = racine.querySelector(d > 0 ? '#cu-suiv:not([disabled])' : '#cu-prec:not([disabled])') || racine.querySelector('.cu-outils .btn:not([disabled])'); if (b) b.focus(); };
      const f = racine.querySelector('.cu-feuille');
      if (d > 0 && f && !reduit()) { f.classList.add('cu-arrachee'); setTimeout(() => { if (vivant) fait(); }, 520); } else fait();
    };
    prec.addEventListener('click', () => aller(-1)); suiv.addEventListener('click', () => aller(1));

    racine.append(
      h('p', { class: 'chapeau' }, 'Un éphéméride à feuilles détachables, comme les himekuri des maisons japonaises : le jour et la semaine, la période solaire en cours, les jours fériés selon la loi japonaise (reports compris), les fêtes et coutumes, quelques dates d’histoire. Chaque information indique sa source ; certaines coutumes varient selon les régions.'),
      h('div', { class: 'cu-almanach' },
        h('section', { class: 'cu-bloc', 'aria-label': 'Feuille du jour' },
          h('div', { class: 'cu-barre', 'aria-hidden': 'true' }, h('i', {}), h('i', {})), h('div', { class: 'cu-pile', 'aria-hidden': 'true' }, h('i', {}), h('i', {}), h('i', {})), feuilleCourante,
          h('div', { class: 'cu-outils' }, suiv, prec, h('span', { class: 'cu-page' }, `Page ${page + 1} sur ${pages.length}`)),
          h('p', { class: 'cu-aide' }, page === 0 ? 'La première page est celle d’aujourd’hui ; chaque page détachée montre la prochaine fête ou le prochain jour férié.' : 'Les pages suivantes montrent les prochains jours fériés et les prochaines fêtes.')),
        h('div', { class: 'cu-cote' },
          h('section', { class: 'cu-carte cu-saison', 'aria-labelledby': 'cu-saison-t' },
            h('h2', { id: 'cu-saison-t' }, 'La saison en cours'),
            h('p', { class: 'cu-sekki-nom' }, h('span', { lang: 'ja', class: 'cu-sekki-gros' }, sk.actuelle.j), h('span', {}, ` ${sk.actuelle.r} · ${sk.actuelle.fr}`)),
            h('p', { class: 'cu-saison-p' }, `Période solaire ${sk.actuelle.saison === 'été' ? 'd’été' : `de ${sk.actuelle.saison}`}, commencée vers le ${dateCourte(sk.actuelle.k)}. Prochaine : `, h('span', { lang: 'ja' }, sk.suivante.j), ` (${sk.suivante.fr.toLowerCase()}), vers le ${dateCourte(sk.suivante.k)}.`),
            h('div', { class: 'cu-jauge', role: 'img', 'aria-label': `Jour ${ecoules} sur environ ${duree} de la période solaire` }, jaugeSaison(ecoules / duree))),
          h('section', { class: 'cu-carte cu-semaine', 'aria-labelledby': 'cu-sem-t' },
            h('h2', { id: 'cu-sem-t' }, 'Cette semaine'),
            h('ol', { class: 'cu-jours' }, semaine.map((j) => h('li', { class: `cu-j${j.k === k ? ' cu-j-auj' : ''}${j.dow === 0 || j.evts.some((e) => e.t === 'shuku') ? ' cu-j-rouge' : ''}`, 'data-jour': j.k },
              h('span', { class: 'cu-j-date' }, h('b', { lang: 'ja' }, SEMAINE_JA[j.dow]), ` ${SEMAINE_FR[j.dow].slice(0, 3)}. ${dateCourte(j.k)}`, j.k === k ? h('span', { class: 'cu-j-badge' }, ' · aujourd’hui') : null),
              h('span', { class: 'cu-j-evt' }, j.evts.length || j.jalons.length ? [j.evts.map((e) => h('span', { class: 'cu-j-e' }, jaFurigana(e.j), ` (${e.t === 'shuku' ? 'férié' : 'coutume'})`)), j.jalons.map((x) => h('span', { class: 'cu-j-e' }, `Histoire : ${x.an}`))] : h('span', { class: 'cu-j-rien' }, '—')))))))),
      h('details', { class: 'cu-details' }, h('summary', {}, 'Tout ce qui vient dans l’année'),
        h('ul', { class: 'cu-annee' }, venir.map((e) => h('li', { class: `cu-ligne cu-${e.t}` }, h('time', { datetime: e.k }, dateLongue(e.k)), h('span', { class: 'cu-genre' }, GENRE[e.t]), h('span', { class: 'cu-ligne-nom' }, jaFurigana(e.j)), h('span', { class: 'cu-ligne-desc' }, melange(e.f)), lienSource(e.src))))),
      h('details', { class: 'cu-details' }, h('summary', {}, 'Les vingt-quatre périodes solaires (二十四節気)'),
        h('ol', { class: 'cu-sekki-liste' }, sekkiAnnee(annee).map((x) => h('li', { class: x.k === sk.actuelle.k ? 'cu-sekki-cour' : '' }, h('span', { class: 'cu-sk-date' }, dateCourte(x.k)), h('span', { lang: 'ja', class: 'cu-sk-ja' }, x.j), h('span', { class: 'cu-sk-fr' }, `${x.r} · ${x.fr}`)))),
        h('p', { class: 'cu-note' }, 'Les dates sont usuelles, à un jour près selon les années ; l’Observatoire astronomique national publie les dates exactes. Les équinoxes (春分, 秋分) sont celles des jours fériés. Cette liste a été ajoutée dans KOTONOHA 2 ; les traductions sont à relire.')),
      h('section', { class: 'cu-sources', 'aria-labelledby': 'cu-src-t' }, h('h2', { id: 'cu-src-t' }, 'Sources et mise à jour'),
        h('ul', {}, h('li', {}, 'Jours fériés : loi sur les jours fériés nationaux (国民の祝日に関する法律), telle que présentée par le ', lienSource(SOURCES.cao), '.'),
          h('li', {}, 'Équinoxes : ', lienSource(SOURCES.nao), equinoxePubliee(annee, 'printemps') ? ` (dates ${annee} publiées).` : ` ; pour ${annee}, date calculée par la formule de l’Observatoire (valable jusqu’en ${META.derniereAnneeCalcul}).`),
          h('li', {}, 'Périodes solaires : ', lienSource(SOURCES.naoSekki), '.'), h('li', {}, 'Fêtes, coutumes et jalons : un article Wikipédia (ja) par entrée, cité à chaque fois.')),
        h('p', { class: 'cu-note' }, `Données de l’éphéméride mises à jour le ${new Date(META.misAJour + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} ; fêtes à date mobile relues pour ${META.couvertureVerifiee[0]} à ${META.couvertureVerifiee[1]}.`),
        lac.length ? h('p', { class: 'cu-note cu-lacune' }, 'Pour ', String(annee), ', la date de ', lac.map((j, i) => [i ? ', ' : '', jaFurigana(j)]), ' n’est pas encore renseignée : elle n’apparaît pas plutôt que d’être devinée.') : null));
  }
  rendre();
  return { titre: 'Culture · éphéméride', element: racine, fin() { vivant = false; }, maj() { /* l'éphéméride ne dépend pas du journal */ } };
}

/** Petite jauge de saison en SVG : trait d'encre avec un sceau à la position du jour. */
function jaugeSaison(part) {
  const NS = 'http://www.w3.org/2000/svg', e = (t, a) => { const n = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); return n; };
  const svg = e('svg', { viewBox: '0 0 200 20', class: 'cu-jauge-svg', 'aria-hidden': 'true', focusable: 'false' });
  svg.append(e('line', { x1: 6, y1: 10, x2: 194, y2: 10, class: 'cu-j-trait' }), e('line', { x1: 6, y1: 10, x2: 6 + 188 * part, y2: 10, class: 'cu-j-fait' }), e('circle', { cx: 6 + 188 * part, cy: 10, r: 6, class: 'cu-j-sceau' }));
  return svg;
}
