# Direction artistique · « La maison au fil du jour »

KOTONOHA 2 est une vieille maison de campagne (kominka) dans le satoyama. On n'empile pas des cartes : chaque écran est un lieu de la maison, composé (titre, rythme, colonne de lecture, panneau en marge sur PC).

## Principes
- **Cadre commun** : poutre en bois teint (en-tête), onglets en noren, bande de rubriques en *nafuda* (plaquettes de bois sous la poutre), grand idéogramme de l'onglet en filigrane (`main::before`, décor), frise de satoyama posée sur le pied.
- **En-tête de vue** : un sceau teint (kanji du lieu, `aria-hidden`) à gauche de l'unique `h1` (`enteteVue(k, h1, …)` de `art/ornements.js`).
- **Accueil « Aujourd'hui »** : noren et grande scène SVG (`art/scene.js`) qui suit le moment (matin, jour, soir, nuit) et la saison ; le thème nuit allume la maison (fenêtres, lanternes, tōrō). La séance du jour au premier plan (enseigne teinte avec Kitsune, `art/renard.js`), la reprise, puis les espaces présentés comme les pièces de la maison (façade de shoji entre des poteaux).
- **Écrans d'étude** : colonne de lecture (≈ 70 caractères), panneau latéral collant à partir de 1080 px (avancement, sommaire), une seule feuille continue plutôt que des cartes identiques.
- **Matières** : bois veiné, washi, kakishibu, indigo la nuit, mousse, pierre. Garance `#A3302A`, papier `#F7F0E0`, fond `#ECE2CB`. Shippori Mincho B1 (titres), Zen Kaku Gothic New (texte).
- **Mouvement** : fondu d'entrée des vues, scène vivante (fumée, pétales, flocons, lucioles, lueurs) ; tout est coupé par `prefers-reduced-motion` et `html[data-mouvement="reduit"]`.
- **Téléphone** : onglets en barre de bois fixe en bas ; rubriques défilables sous la poutre ; scène sous le noren ; aucun défilement horizontal à 320 px.

## Classes partagées (monde.css, spécificité nulle via `:where()`, surchargeables)
| Classe | Usage |
|---|---|
| `.papier` | feuille de washi : surface, filet d'encre, ombre de papier, marges généreuses |
| `.planche` | planche de bois veiné, texte en réserve (enseigne, étagère, socle) |
| `.teinture` | tissu teint kakishibu (indigo la nuit), texte en réserve |
| `.etiquette-bois` | plaquette de bois (nafuda) pour un libellé court |
| `.sceau` | carré teint portant un kanji (décoratif, `aria-hidden`) |
| `.entete-vue` / `.entete-vue-texte` | en-tête composé : sceau + h1 + chapeau (voir `enteteVue`) |
| `.frise` | bande de satoyama (collines, cèdres, maison) à poser sous une section |
| `.scene` (+ `data-moment`, `data-saison`) | conteneur de scène SVG ; couleurs par variables `--sc-*` |

Aides JS : `art/svg.js` (`svg()` balisage interne → nœud, compatible CSP ; `alea()` graine stable), `art/scene.js` (`elementScene`), `art/renard.js` (`renard(pose)`), `art/ornements.js` (`sceau`, `enteteVue`).
