# Direction artistique · « Socle V2, visage V1 »

KOTONOHA 2 garde son moteur et reprend l'apparence de KOTONOHA V1 (`app/theme.css` de la V1 : « un vieil izakaya de campagne, au pochoir »). La direction précédente, « La maison au fil du jour » (scène SVG du satoyama, plaques de bois, shoji), est abandonnée.

## Où vit le visuel
- `src/ui/app/visage-v1.css`, chargée **en dernier** (`link[data-visage]` dans `index.html` ; `coquille.js` et `recherche.js` insèrent les feuilles d'espace et de recherche **avant** elle). Elle redéfinit le vocabulaire du « monde » de `monde.css` (`--veine`, `--plaque`, `--teinture`, `--grain`, `--washi`, `--frise`…) avec les valeurs de la V1 : les espaces suivent sans être réécrits, puis elle restyle le cadre commun, l'accueil, le parcours et la leçon.
- `monde.css` reste la base de mise en page ; ses règles de scène (`.scene`) ne servent plus.

## Principes repris de la V1
- **En-tête** : la barre a la couleur du fond (écru le jour, presque noire la nuit), filet teint kaki dessous ; marque = tête de Kitsune + 言の葉 ; onglets avec idéogramme garance (`#92271F` / nuit `#F28B78`), onglet courant = pan de noren teint (`#5E331C`, nuit indigo `#1B2640`) avec point de lanterne. Téléphone : barre teinte fixe en bas, onglet courant en garance.
- **Rubriques** : texte gras, filet garance sous la rubrique courante, alignées à gauche.
- **Accueil** : affiche (champ garance `#A3302A`, nuit indigo, semé de kamon), salut en Dela Gothic One, KOTONOHA en Anton, 言の葉 vertical, grand Kitsune, bandeau de réserve (date, présentation) ; la séance : perche de bois, tête de noren 本日の稽古 + « Séance du jour », étapes en pans teints numérotés en pastille ; espaces en « stations » à emblème teint ; lisière du jardin au pied.
- **Matières** : coton écru et fibres (`--v1-grain`), coton teint (`--v1-cloth`), feuilles réservées (`--v1-leaves`). Cartes de papier à 6 px, boutons garance à 3 px, secondaire à l'encre.
- **Polices** : Shippori Mincho B1 (titres), Zen Kaku Gothic New (texte), Dela Gothic One et Anton (affiche seulement, sous-ensembles dans `polices/`, OFL).
- **Contraste** : le rouge d'affiche ne porte que du texte de réserve (`#F4EAD6`, 6,2:1) ; aucune valeur `#D2233F` / `#F2E8D8`.
- **Mouvement** : entrée des vues en glissé, KOTONOHA qui monte, Kitsune qui flotte ; coupé par `prefers-reduced-motion`.

## Aides JS restantes
`art/svg.js` (`svg()` compatible CSP), `art/renard.js` (`renard(pose)`), `art/ornements.js` (`sceau`, `enteteVue` ; le sceau est masqué par le visage V1), `art/scene.js` (`momentDe` : salut et pose de Kitsune).
