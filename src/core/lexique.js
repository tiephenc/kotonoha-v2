// KOTONOHA 2.0 · questions de rappel du vocabulaire et des kanji d'une leçon (domaine pur). Rien n'est rédigé : la question,
// la bonne réponse, les leurres et l'explication viennent tous des listes de la leçon (mot, lecture, sens ; kanji, sens,
// lectures, exemples). Chaque mot a deux facettes (sens, lecture), chaque kanji une (sens) : leurs réponses alimentent la
// répétition espacée comme celles des autres exercices.

export const FACETTES_LEXIQUE = Object.freeze({ 'V-SEN': 'sens du mot', 'V-LEC': 'lecture du mot', 'K-SEN': 'sens du kanji' });
const NB_LEURRES = 3;
const NB = ' '; // espace insécable : ces textes sont rendus tels quels (melange), sans la typographie automatique
const elementDe = (loc) => loc.replace(/#/g, '~');

/** Leurres : valeurs des autres entrées de la leçon, distinctes de la bonne réponse et entre elles, dans un ordre fixe (rang suivant). */
function leurres(liste, k, valeur) {
  const bonne = valeur(liste[k]), vus = new Set([bonne]), out = [];
  for (let d = 1; d < liste.length && out.length < NB_LEURRES; d++) {
    const v = valeur(liste[(k + d) % liste.length]);
    if (v && !vus.has(v)) { vus.add(v); out.push(v); }
  }
  return out.length === NB_LEURRES ? [bonne, ...out] : null;
}

/** Items de rappel d'une leçon du catalogue servi (`vocabulaire[]`, `kanji[]`). La bonne réponse est l'option 0 avant mélange. */
export function poolLexique(l) {
  const base = { statut: l.statutNiveau, niveau: l.niveau, lecon: l.numero };
  const out = [];
  l.vocabulaire.forEach((v, k, liste) => {
    const cite = `«${NB}${v.mot}${NB}»`;
    const sens = leurres(liste, k, (x) => x.sens);
    if (sens) out.push({ ...base, id: `${v.loc}#sens`, source: 'vocabulaire', element: elementDe(v.loc), facette: 'V-SEN',
      question: `Que signifie ${cite} (${v.lecture})${NB}?`, options: sens, reponse: 0, explication: `${v.mot} (${v.lecture})${NB}: ${v.sens}.` });
    if (v.lecture && v.lecture !== v.mot) {
      const lec = leurres(liste, k, (x) => (x.lecture !== x.mot ? x.lecture : ''));
      if (lec) out.push({ ...base, id: `${v.loc}#lecture`, source: 'vocabulaire', element: elementDe(v.loc), facette: 'V-LEC',
        question: `Comment se lit ${cite}${NB}?`, options: lec, reponse: 0, explication: `${v.mot} se lit ${v.lecture} (${v.sens}).` });
    }
  });
  l.kanji.forEach((c, k, liste) => {
    const sens = leurres(liste, k, (x) => x.sens);
    if (!sens) return;
    const lectures = [c.on, c.kun].filter(Boolean).join(`${NB}; `);
    out.push({ ...base, id: `${c.loc}#sens`, source: 'kanji', element: elementDe(c.loc), facette: 'K-SEN',
      question: `Quel est le sens du kanji «${NB}${c.caractere}${NB}»${NB}?`, options: sens, reponse: 0,
      explication: `${c.caractere}${NB}: ${c.sens}.${lectures ? ` Lectures${NB}: ${lectures}.` : ''}${c.exemples ? ` Exemples${NB}: ${c.exemples}.` : ''}` });
  });
  return out;
}
