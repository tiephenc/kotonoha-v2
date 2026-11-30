// KOTONOHA 2 · espace Écoute, mode « Écouter » : le poste de radio (lecture, vitesse, boucle) et la bande de papier de la
// transcription, ligne par ligne. La transcription est cachée par défaut : on écoute d'abord, on vérifie ensuite.
import { h, jaFurigana } from '../../dom.js';
import { bouton, caseACocher } from '../../composants-app.js';
import { posteRadio } from './engawa.js';
import { creerLecteur, choixVitesse, vitesseCourante, etatVoix, nomLocuteur } from './lecteur.js';

const NB = ' ';

/** @param {{ctx: any, e: any, voix: any}} env @returns {{noeuds: Node[], fin: () => void, maj: () => void}} */
export function pageEcouter({ ctx, e, voix }) {
  const etat = h('p', { class: 'ec-statut', role: 'status', id: 'ec-statut' }, 'Prêt. Choisissez une vitesse, puis lancez le dialogue.');
  const lis = [];
  const montres = new Set();
  const montrerTout = caseACocher('ec-tout', 'Afficher la transcription', false, (v) => { e.lignes.forEach((_, k) => montrer(k, v)); });
  let boucle = false;

  function montrer(k, oui) {
    if (oui) montres.add(k); else montres.delete(k);
    const li = lis[k];
    li.texte.hidden = !oui; li.voile.hidden = oui;
    li.afficher.textContent = oui ? 'Masquer' : 'Afficher';
    li.afficher.setAttribute('aria-expanded', String(oui));
    li.afficher.setAttribute('aria-label', `${oui ? 'Masquer' : 'Afficher'} le texte de la réplique ${k + 1}`);
    montrerTout.input.checked = montres.size === e.lignes.length;
  }

  const lecteur = creerLecteur({
    lignes: e.lignes,
    vitesse: () => vitesseCourante(ctx.journal),
    surLigne: (k) => {
      lis.forEach((x, i) => { x.li.dataset.actif = i === k ? '1' : '0'; if (i === k) x.li.setAttribute('aria-current', 'true'); else x.li.removeAttribute('aria-current'); });
      if (k >= 0) etat.textContent = `Lecture en cours : réplique ${k + 1} sur ${e.lignes.length}.`;
    },
    surFin: () => { etat.textContent = 'Lecture terminée. Réécoutez, ou affichez la transcription pour vérifier.'; majBoutons(); },
    surErreur: () => { etat.textContent = 'La lecture a échoué : la voix du navigateur n’a pas répondu. Le texte reste lisible.'; majBoutons(); },
  });

  const verifierVoix = () => {
    const v = etatVoix(ctx.journal);
    if (!v.possible) { etat.textContent = v.actif ? 'Écoute indisponible : aucune voix japonaise n’est utilisable ici. Affichez la transcription pour lire le dialogue.' : 'La synthèse vocale est désactivée dans les réglages.'; return false; }
    return true;
  };
  const toutLire = bouton('Écouter le dialogue', 'btn-principal', async () => {
    if (lecteur.enCours) { lecteur.arreter(); etat.textContent = 'Lecture arrêtée.'; majBoutons(); return; }
    if (!verifierVoix()) return;
    lecteur.jouer(e.lignes.map((_, k) => k), { boucle });
    majBoutons();
  });
  const majBoutons = () => { toutLire.textContent = lecteur.enCours ? 'Arrêter la lecture' : 'Écouter le dialogue'; };
  const cBoucle = caseACocher('ec-boucle', 'Lire en boucle', false, (v) => { boucle = v; if (lecteur.enCours) { lecteur.jouer(e.lignes.map((_, k) => k), { boucle }); } });

  e.lignes.forEach((l, k) => {
    const ecouter = h('button', { type: 'button', class: 'btn btn-discret ec-bt', 'aria-label': `Écouter la réplique ${k + 1}` }, 'Écouter');
    ecouter.addEventListener('click', () => { if (!verifierVoix()) return; lecteur.jouer([k]); majBoutons(); });
    const repeter = h('button', { type: 'button', class: 'btn btn-discret ec-bt', 'aria-label': `Répéter ×3 la réplique ${k + 1}` }, 'Répéter ×3');
    repeter.addEventListener('click', () => { if (!verifierVoix()) return; lecteur.jouer([k, k, k]); majBoutons(); });
    const afficher = h('button', { type: 'button', class: 'btn btn-discret ec-bt', 'aria-expanded': 'false', 'aria-label': `Afficher le texte de la réplique ${k + 1}` }, 'Afficher');
    afficher.addEventListener('click', () => montrer(k, !montres.has(k)));
    const texte = h('span', { class: 'ec-texte', id: `ec-texte-${k}`, hidden: true }, jaFurigana(l.texte));
    const voile = h('span', { class: 'ec-voile', 'aria-hidden': 'true' });
    const li = h('li', { class: 'ec-ligne', dataset: { actif: '0' } },
      h('span', { class: 'ec-num', 'aria-hidden': 'true' }, String(k + 1)),
      h('span', { class: 'ec-loc' }, h('span', { class: 'sr-seul' }, `Réplique ${k + 1}, `), nomLocuteur(l.loc)),
      h('span', { class: 'ec-ruban' }, texte, voile),
      h('span', { class: 'ec-actions' }, ecouter, repeter, afficher));
    lis.push({ li, texte, voile, afficher });
  });

  const poste = h('section', { class: 'ec-poste', 'aria-labelledby': 'ec-poste-t' },
    h('div', { class: 'ec-poste-tete' }, posteRadio(), h('h2', { id: 'ec-poste-t' }, 'Le poste')),
    h('div', { class: 'ec-poste-corps' },
      h('div', { class: 'barre-actions' }, toutLire, cBoucle.element),
      choixVitesse(ctx, 'ec-v'),
      etat, voix.element));
  const bande = h('section', { class: 'ec-bande', 'aria-labelledby': 'ec-bande-t' },
    h('div', { class: 'ec-bande-tete' }, h('h2', { id: 'ec-bande-t' }, 'La transcription'), montrerTout.element),
    h('p', { class: 'aide-courte' }, `Elle est cachée au départ : écoutez d’abord, sans lire. Vous pouvez la découvrir ligne par ligne, ou en entier.${NB}`.trim()),
    h('ol', { class: 'ec-lignes' }, ...lis.map((x) => x.li)));
  return { noeuds: [poste, bande], fin: () => lecteur.arreter(), maj: () => majBoutons() };
}
