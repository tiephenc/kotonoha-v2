// KOTONOHA 2.0 · table de correspondance V1 → V2 pour la migration (08 §5.3), dérivée du catalogue servi. Rien n'est
// deviné : une carte V1 n'a de cible que si l'élément V2 existe et porte le même mot (ou le même kanji) au même rang.
// Établi le 2026-11-29 par comparaison avec index.html de la V1 (lecture seule) : 2 355 mots et 785 kanji identiques,
// les identifiants V1 `v<unité>-<rang>` et `k<unité>-<rang>` (index.html, l. 9242-9244) ayant le rang de la liste.
//  - `v<n>-<i>` (vocabulaire) → `kc:v1:vocab:<n>~<i>` : facette V-SEN, la même que le rappel du sens (core/lexique.js) ;
//  - `k<n>-<i>` (kanji) → `kc:v1:kanji:<n>~<i>` : facette K-SEN ;
//  - `g<n>-<i>` (grammaire), nids Anki `@…`, kanji importés, JMdict : aucune cible V2 aujourd'hui, donc « non rattachés »
//    dans le rapport de migration (leur état V1 reste archivé, rien n'est perdu ni inventé).

const elementDe = (loc) => loc.replace(/#/g, '~');

/**
 * @param {any[]} lecons leçons du catalogue servi (`numero`, `vocabulaire[].loc`, `kanji[].loc`)
 * @returns {{unites: string[], cartes: Record<string, string>, ankid: {}, kanjiImportes: {}, jmdict: {}}} au format de `normaliserCatalogue`
 */
export function catalogueMigration(lecons) {
  const unites = [], cartes = {};
  for (const l of lecons) {
    if (!(l.numero >= 1 && l.numero <= 210)) continue; // unités de la V1 seulement (N5 et N1 de la version 2 : aucun état V1)
    unites.push(String(l.numero));
    for (const [prefixe, liste, motif] of [['v', l.vocabulaire, /^v1:vocab:(\d+)#(\d+)$/], ['k', l.kanji, /^v1:kanji:(\d+)#(\d+)$/]]) {
      for (const x of liste) {
        const m = motif.exec(x.loc);
        if (m) cartes[`${prefixe}${m[1]}-${m[2]}`] = `kc:${elementDe(x.loc)}`;
      }
    }
  }
  return { unites, cartes, ankid: {}, kanjiImportes: {}, jmdict: {} };
}
