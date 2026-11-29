// KOTONOHA 2.0 · lecture avec dictionnaire : les mots reconnus d'un texte deviennent des boutons ; leur sens s'affiche
// dans une fiche placée sous le paragraphe. Chargé seulement sur demande (les deux fichiers JMdict pèsent 4,7 Mo), puis à chaque
// lecture si l'apprenant l'a laissé actif (préférence `lecture.dico`). Jamais proposé en examen.
import { h, brut, jaFurigana, furigana, NB } from './dom.js';
import { bouton } from './composants-app.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { construireDico, decouper, entreesAnki, EMPREINTE_JMV, EMPREINTE_JMDICT, LICENCE_JMV } from '../../core/dictionnaire.js';
import { texteBrut } from '../../core/anki.js';
import { etiquetteLecon } from './routeur.js';
import { ankiDe } from './anki-etat.js';

const ADRESSE_JMV = new URL('../../../donnees/catalogue-v1/v1-jmv.json', import.meta.url).href;
const ADRESSE_JMDICT = new URL('../../../donnees/dictionnaire/jmdict-commun.json', import.meta.url).href;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Dictionnaire de la session (une seule construction). L'extrait JMdict est vérifié par son empreinte. */
export function chargerDico(ctx, f = globalThis.fetch) {
  if (ctx._dico) return ctx._dico;
  ctx._dico = (async () => {
    const lecons = ctx.cat.lecons();
    const vocab = lecons.flatMap((l) => l.vocabulaire.map((v) => ({ ...v, lecon: etiquetteLecon(l.numero) })));
    const kanji = lecons.flatMap((l) => l.kanji.map((k) => ({ ...k, lecon: etiquetteLecon(l.numero) })));
    const lireVerifie = async (adresse, empreinte) => {
      const r = await f(adresse);
      if (!r.ok) throw new Error(`dictionnaire indisponible (${r.status})`);
      const texte = await r.text();
      if (hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte))) !== empreinte) throw new Error('dictionnaire altéré (empreinte différente)');
      return JSON.parse(texte);
    };
    const [jmv, jmdict] = await Promise.all([lireVerifie(ADRESSE_JMV, EMPREINTE_JMV), lireVerifie(ADRESSE_JMDICT, EMPREINTE_JMDICT)]);
    let anki = [];
    try {
      const a = ankiDe(ctx);
      if (!(await a.vide())) { const b = await a.brut(); anki = entreesAnki(b.notes.filter((n) => !b.masques.has(n.version)), texteBrut); }
    } catch { /* fiches Anki illisibles : le dictionnaire s'en passe */ }
    return construireDico(vocab, jmv.valeur, { kanji, anki, jmdict });
  })();
  ctx._dico.catch(() => { ctx._dico = null; });
  return ctx._dico;
}

/**
 * Bloc de lecture : paragraphes à furigana, avec la commande du dictionnaire.
 * @param {any} ctx @param {string[]} paras @param {string} id
 */
export function lectureAvecDico(ctx, paras, id) {
  const ps = paras.map((p) => jaFurigana(p, 'p', { class: 'lecture-texte' }));
  const etat = h('p', { class: 'aide-courte', role: 'status', id: `${id}-dico-etat` });
  const fiche = h('div', { class: 'fiche-mot', id: `${id}-fiche`, role: 'region', 'aria-label': 'Sens du mot', hidden: true });
  const mention = h('p', { class: 'aide-courte mention-dico', hidden: true }, LICENCE_JMV);
  let ouvert = null, actif = false;

  const fermer = (rendre = true) => {
    fiche.hidden = true; fiche.replaceChildren();
    if (ouvert) { ouvert.setAttribute('aria-expanded', 'false'); if (rendre) ouvert.focus(); ouvert = null; }
  };
  const montrer = (b, jeton) => {
    if (ouvert === b) { fermer(); return; }
    if (ouvert) ouvert.setAttribute('aria-expanded', 'false');
    ouvert = b; b.setAttribute('aria-expanded', 'true');
    const entrees = jeton.entrees.slice(0, 3);
    fiche.replaceChildren(
      h('p', { class: 'fiche-mot-titre' }, h('span', { lang: 'ja' }, brut(jeton.brut)),
        jeton.compose ? h('span', { class: 'aide-courte' }, ' · mot non répertorié : sens de ses kanji') : null,
        jeton.base !== jeton.brut ? h('span', { class: 'aide-courte' }, ` · forme du dictionnaire${NB}: `, h('span', { lang: 'ja' }, brut(jeton.base))) : null),
      h('ul', {}, ...entrees.map((e) => h('li', {},
        e.mot !== jeton.base || e.lecture ? h('span', { lang: 'ja', class: 'fiche-mot-lecture' }, brut(e.mot !== jeton.base ? `${e.mot} ` : ''), brut(e.lecture ? `【${e.lecture}】` : '')) : null,
        ' ', h('span', e.langue === 'en' ? { lang: 'en' } : {}, brut(e.sens)),
        h('span', { class: 'aide-courte' }, ` (${e.kanji ? 'sens du kanji, ' : ''}${e.langue === 'en' ? 'sens anglais, ' : ''}${e.source})`)))),
      h('div', { class: 'barre-actions' }, bouton('Fermer', 'btn-discret', () => fermer())));
    b.closest('p').after(fiche);
    fiche.hidden = false;
  };
  const rendre = (dico) => {
    ps.forEach((p, k) => {
      const enfants = decouper(dico, paras[k]).map((j) => {
        if (!j.entrees) return furigana(j.texte);
        const b = h('button', { type: 'button', class: 'mot', 'aria-expanded': 'false', 'aria-controls': fiche.id }, furigana(j.texte));
        b.addEventListener('click', () => montrer(b, j));
        return b;
      });
      p.replaceChildren(...enfants);
    });
  };
  const brutes = () => ps.forEach((p, k) => p.replaceChildren(furigana(paras[k])));
  const activer = async (memoriser) => {
    etat.textContent = 'Chargement du dictionnaire…';
    try {
      const dico = await chargerDico(ctx);
      rendre(dico); actif = true; mention.hidden = false;
      cmd.textContent = 'Désactiver le dictionnaire';
      etat.textContent = 'Dictionnaire actif : choisissez un mot souligné pour voir son sens. Certains mots ne sont pas reconnus.';
      if (memoriser) { try { await reglerPref(ctx.journal, 'lecture.dico', true); } catch { /* réglage non enregistré : le dictionnaire reste actif pour cette page */ } }
    } catch (e) { etat.textContent = `Le dictionnaire n’a pas pu être chargé${NB}: ${e.message}. Le texte reste lisible.`; }
  };
  const cmd = bouton('Activer le dictionnaire', 'btn-secondaire', async () => {
    if (!actif) { await activer(true); return; }
    fermer(false); brutes(); actif = false; mention.hidden = true; cmd.textContent = 'Activer le dictionnaire';
    etat.textContent = 'Dictionnaire désactivé.';
    try { await reglerPref(ctx.journal, 'lecture.dico', false); } catch { /* sans effet sur l'affichage */ }
  });
  const racine = h('div', { class: 'lecture-dico' }, h('div', { class: 'barre-actions' }, cmd), etat, ...ps, mention);
  racine.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && ouvert) { ev.stopPropagation(); fermer(); } });
  if (lirePref(ctx.journal, 'lecture.dico', false)) activer(false);
  return racine;
}
