// KOTONOHA 2 · espace Lire : la page de lecture (feuille de washi posée sur le pupitre). Sert aux textes du parcours (notation
// 漢字{かんじ}) comme aux textes collés par l'apprenant (japonais brut). Furigana commutables (préférence commune du site), lecture
// verticale en option sur écran large, dictionnaire intégré (mot touché -> lecture et sens), voix du navigateur, et un bouton
// « Retenir » par sens proposé : le mot rejoint « mes mots » (document `note` de genre « mot »).
import { h, brut, furigana, NB } from '../../dom.js';
import { interrupteur, bouton } from '../../composants-app.js';
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { chargerDico } from '../../lecture-dico.js';
import { decouper, LICENCE_JMV } from '../../../../core/dictionnaire.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { voixJaponaise, surVoix, lire as lireVoix, VITESSE_LENTE } from '../../voix.js';
import { phraseContenant } from './logique.js';

/**
 * @param {any} ctx
 * @param {{paras: string[], id: string, retenus: () => Set<string>, retenir: (e: {mot: string, lecture: string, sens: string, langue: string}, phrase: string) => Promise<'ajoute'|'deja'|'echec'>}} o
 * `retenus()` : clés `mot|lecture` des mots déjà dans « mes mots » ; `retenir` écrit la note.
 * @returns {{element: HTMLElement, majRetenus: () => void, fin: () => void}}
 */
export function lecteur(ctx, { paras, id, retenus, retenir }) {
  const ps = paras.map((p) => h('p', { class: 'lecture-texte lire-para', lang: 'ja' }, furigana(p)));
  const page = h('div', { class: 'lire-page', id: `${id}-page`, role: 'region', 'aria-label': 'Texte à lire', tabindex: '0' }, ...ps);
  const etat = h('p', { class: 'aide-courte lire-etat', role: 'status', id: `${id}-etat` });
  const fiche = h('div', { class: 'fiche-mot lire-fiche', id: `${id}-fiche`, role: 'region', 'aria-label': 'Sens du mot', hidden: true });
  const mention = h('p', { class: 'aide-courte', hidden: true }, LICENCE_JMV);
  const boutons = [];
  let ouvert = null, actif = false, arret = null;

  // ——— Réglages de lecture (préférences communes du site) ———
  const swFur = interrupteur(`${id}-furigana`, 'Furigana', lirePref(ctx.journal, 'affichage.furigana', true), async (on) => {
    try { const r = await reglerPref(ctx.journal, 'affichage.furigana', on); ctx.confirmer(r, on ? 'Furigana affichés.' : 'Furigana masqués.'); } catch (e) { ctx.echec(e); swFur.regler(!on); }
  });
  const swVer = interrupteur(`${id}-vertical`, 'Lecture verticale', lirePref(ctx.journal, 'lecture.vertical', false), async (on) => {
    page.classList.toggle('vertical', on);
    try { await reglerPref(ctx.journal, 'lecture.vertical', on); } catch (e) { ctx.echec(e); page.classList.toggle('vertical', !on); swVer.regler(!on); }
  });
  swFur.regler(lirePref(ctx.journal, 'affichage.furigana', true)); swVer.regler(lirePref(ctx.journal, 'lecture.vertical', false));
  page.classList.toggle('vertical', lirePref(ctx.journal, 'lecture.vertical', false));

  // ——— Voix ———
  const cmdVoix = bouton('Écouter', 'btn-secondaire', () => {
    if (arret) { arret(); arret = null; cmdVoix.textContent = 'Écouter'; return; }
    cmdVoix.textContent = 'Arrêter l’écoute';
    arret = lireVoix(paras.map(sansFurigana), { fin: () => { arret = null; cmdVoix.textContent = 'Écouter'; }, erreur: () => { arret = null; cmdVoix.textContent = 'Écouter'; etat.textContent = 'La lecture à voix haute n’a pas pu démarrer sur cet appareil.'; } });
  });
  const majVoix = () => {
    const ok = !!voixJaponaise();
    cmdVoix.hidden = !ok;
    voixNote.hidden = ok;
  };
  const voixNote = h('p', { class: 'aide-courte' }, 'Aucune voix japonaise n’est installée sur cet appareil : l’écoute à voix haute est indisponible.');
  const deVoix = surVoix(majVoix);

  // ——— Dictionnaire ———
  const fermer = (rendre = true) => {
    fiche.hidden = true; fiche.replaceChildren();
    if (ouvert) { ouvert.setAttribute('aria-expanded', 'false'); if (rendre) ouvert.focus(); ouvert = null; }
  };
  const cle = (e) => `${e.mot}|${e.lecture || ''}`;
  const marquer = () => {
    const r = retenus();
    for (const { b, j } of boutons) {
      const dans = j.entrees.some((e) => r.has(cle({ mot: e.mot, lecture: e.lecture })));
      b.classList.toggle('retenu', dans);
      const marque = b.querySelector('.sr');
      if (dans && !marque) b.append(h('span', { class: 'sr' }, ' (dans mes mots)'));
      if (!dans && marque) marque.remove();
    }
  };
  const montrer = (b, jeton, p) => {
    if (ouvert === b) { fermer(); return; }
    if (ouvert) ouvert.setAttribute('aria-expanded', 'false');
    ouvert = b; b.setAttribute('aria-expanded', 'true');
    const phrase = phraseContenant(p, jeton.brut);
    const r = retenus();
    fiche.replaceChildren(
      h('p', { class: 'fiche-mot-titre' }, h('span', { lang: 'ja' }, brut(jeton.brut)),
        jeton.compose ? h('span', { class: 'aide-courte' }, ' · mot non répertorié : sens de ses kanji') : null,
        jeton.base !== jeton.brut ? h('span', { class: 'aide-courte' }, ` · forme du dictionnaire${NB}: `, h('span', { lang: 'ja' }, brut(jeton.base))) : null),
      h('ul', { class: 'lire-sens' }, ...jeton.entrees.slice(0, 3).map((e) => {
        const deja = r.has(cle(e));
        const texte = h('span', { class: 'lire-sens-texte' },
          e.mot !== jeton.base || e.lecture ? h('span', { lang: 'ja', class: 'fiche-mot-lecture' }, brut(e.mot !== jeton.base ? `${e.mot} ` : ''), brut(e.lecture ? `【${e.lecture}】` : '')) : null,
          ' ', h('span', e.langue === 'en' ? { lang: 'en' } : {}, brut(e.sens)),
          h('span', { class: 'aide-courte' }, ` (${e.kanji ? 'sens du kanji, ' : ''}${e.langue === 'en' ? 'sens anglais, ' : ''}${e.source})`));
        const cmd = bouton(deja ? 'Dans mes mots' : 'Retenir ce sens', deja ? 'btn-discret' : 'btn-secondaire', async () => {
          const res = await retenir({ mot: e.mot, lecture: e.lecture || '', sens: e.sens, langue: e.langue || '' }, phrase);
          if (res === 'ajoute') { cmd.textContent = 'Dans mes mots'; cmd.className = 'btn btn-discret'; }
          marquer();
        });
        cmd.append(h('span', { class: 'sr' }, ` : « ${jeton.brut} », ${e.sens.slice(0, 50)}`));
        if (deja) cmd.setAttribute('aria-disabled', 'true');
        return h('li', { class: 'lire-sens-ligne' }, texte, cmd);
      })),
      h('div', { class: 'barre-actions' }, bouton('Fermer', 'btn-discret', () => fermer())));
    fiche.hidden = false;
  };
  const rendre = (dico) => {
    boutons.length = 0;
    ps.forEach((p, k) => {
      const enfants = decouper(dico, paras[k]).map((j) => {
        if (!j.entrees) return furigana(j.texte);
        const b = h('button', { type: 'button', class: 'mot', 'aria-expanded': 'false', 'aria-controls': fiche.id }, furigana(j.texte));
        b.addEventListener('click', () => montrer(b, j, paras[k]));
        boutons.push({ b, j });
        return b;
      });
      p.replaceChildren(...enfants);
    });
    marquer();
  };
  const brutes = () => { boutons.length = 0; ps.forEach((p, k) => p.replaceChildren(furigana(paras[k]))); };
  const activer = async (memoriser) => {
    etat.textContent = 'Chargement du dictionnaire…';
    try {
      const dico = await chargerDico(ctx);
      rendre(dico); actif = true; mention.hidden = false;
      cmd.textContent = 'Désactiver le dictionnaire';
      etat.textContent = 'Dictionnaire actif : touchez un mot souligné pour voir son sens. Certains mots ne sont pas reconnus.';
      if (memoriser) { try { await reglerPref(ctx.journal, 'lecture.dico', true); } catch { /* préférence non enregistrée : le dictionnaire reste actif pour cette page */ } }
    } catch (e) { etat.textContent = `Le dictionnaire n’a pas pu être chargé${NB}: ${e.message}. Le texte reste lisible.`; }
  };
  const cmd = bouton('Activer le dictionnaire', 'btn-principal', async () => {
    if (!actif) { await activer(true); return; }
    fermer(false); brutes(); actif = false; mention.hidden = true; cmd.textContent = 'Activer le dictionnaire';
    etat.textContent = 'Dictionnaire désactivé.';
    try { await reglerPref(ctx.journal, 'lecture.dico', false); } catch { /* sans effet sur l'affichage */ }
  });

  const barre = h('div', { class: 'lire-barre' },
    h('div', { class: 'lire-reglages' }, swFur.element, h('div', { class: 'lire-sw-vertical' }, swVer.element)),
    h('div', { class: 'barre-actions' }, cmd, cmdVoix));
  const racine = h('div', { class: 'lire-bureau' }, h('div', { class: 'lire-feuille' }, barre, etat, page), fiche, mention, voixNote);
  racine.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && ouvert) { ev.stopPropagation(); fermer(); } });
  majVoix();
  if (lirePref(ctx.journal, 'lecture.dico', false)) activer(false);
  return {
    element: racine,
    majRetenus: marquer,
    fin: () => { if (arret) arret(); arret = null; deVoix(); },
  };
}
