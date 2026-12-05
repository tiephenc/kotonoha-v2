// KOTONOHA 2 · « Prolonger la leçon » (V1 app/lecons.js) : des liens vers des espaces V2 existants, proposés selon ce que la leçon
// contient réellement. Domaine pur ; rien n'est bloqué, aucun contenu nouveau.
const ESPACE_NIVEAU = (niveau) => String(niveau ?? '').toLowerCase();

/** @param {any} l leçon du catalogue @returns {{k: string, titre: string, desc: string, hash: string}[]} */
export function liensProlonger(l) {
  const liens = [];
  if (l.ecoute) liens.push({ k: '聴', titre: 'Écouter', desc: `Les écoutes du niveau ${l.niveau} : vitesse, répétition, dictée.`, hash: `#/ecoute/${ESPACE_NIVEAU(l.niveau)}` });
  liens.push({ k: '書', titre: 'Écrire avec cette leçon', desc: 'Un court texte qui emploie sa grammaire, avec une consigne de relecture.', hash: '#/atelier' });
  if (l.lecture) liens.push({ k: '読', titre: 'Lire', desc: 'D’autres textes, puis vos propres lectures, avec le dictionnaire au toucher.', hash: '#/lire' });
  if (l.vocabulaire?.length) liens.push({ k: '語', titre: 'Réviser le vocabulaire', desc: 'Fiches et séries sur les mots de cette leçon et des précédentes.', hash: '#/vocab' });
  liens.push({ k: '図', titre: 'Carte de la leçon', desc: 'Grammaire, kanji, leçons voisines et kanji partagés reliés.', hash: `#/carte/${l.numero}` });
  if (l.kanji?.length) liens.push({ k: '字', titre: 'Tracer ses kanji', desc: `${l.kanji.slice(0, 6).map((k) => k.caractere).join(' ')}${l.kanji.length > 6 ? '…' : ''}`, hash: '#/kanji/ecrire' });
  return liens;
}
