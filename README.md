# The Wolf of Great Deals (3D)

Le jeu « The Wolf of Great Deals » refait dans le monde 3D de Blood Wolf (Three.js), jouable dans le navigateur sur ordinateur et téléphone.
Un loup malin chaparde la nourriture des fermes, échappe aux chiens de garde, cultive son potager, cuisine des recettes dans sa tanière et l'agrandit pour ouvrir de nouvelles zones.

Le jeu Blood Wolf d'origine est conservé tel quel dans le dossier [`blood-wolf/`](blood-wolf/).

## Le jeu (version 3.0.0, cœur du jeu)
- **Chaparder** : la nourriture brille sur le sol des zones (pommes, pain, œufs, fromage, saucisses). On la ramasse en marchant dessus ; le sac a une place limitée.
- **Chiens de garde** : ils patrouillent dans chaque zone et voient moins loin de nuit, dans les hautes herbes ou quand le loup est accroupi (C). S'ils l'attrapent, ils reprennent la moitié du sac. Il suffit de sprinter (Maj) ou de se cacher pour leur échapper. Aucun combat, aucun sang : les animaux de la ferme sont paisibles.
- **Dépôt** : le cercle doré devant la tanière range le butin au garde-manger.
- **Potager** : marcher sur un champ plante, arrose (eau du puits) et récolte. Blé dès le début, carottes avec la tanière niveau 2.
- **Tanière** (E ou bouton) : garde-manger (vendre, ou tout vendre ×2 avec une pub récompensée), cuisine (8 recettes, +50 % la première fois), agrandissement (5 niveaux : sac, champs, zones, Tanière dorée), livre de recettes.
- **Zones** : la ferme (niveau 1), les pâturages (niveau 2), le grand élevage (niveau 3).
- **Tutoriel guidé** par l'objectif en haut de l'écran, une boussole et une flèche dans le monde.
- **Fin de journée** à la tombée de la nuit (bilan et étoiles), **victoire** avec les 8 recettes et la tanière niveau 5.
- Musique et bruitages composés (pas de bips), icônes dessinées (pas d'emoji), français et anglais.

## Playgama
- SDK Playgama Bridge (`playgama-bridge.js` + `playgama-bridge-config.json`), `game_ready` dès que le monde est prêt, sans écran titre.
- Sauvegarde protégée : stockage de la plateforme + copie de secours dans le navigateur ; au chargement, la sauvegarde la plus avancée gagne.
- Pause et coupure du son quand la plateforme le demande ; pubs interstitielles espacées (pas avant 3 minutes, puis au moins 4 minutes entre deux).
- Télémétrie : étapes du tutoriel, chapardage réussi ou raté, recettes, niveaux de tanière, journées, fin du jeu, mesures de performance.
- Three.js 0.160 est inclus dans `vendor/` : aucun fichier n'est chargé depuis un autre site.

## Structure
- `index.html` — page du jeu (interface).
- `js/main.js` — démarrage, commandes clavier/souris/tactile, boucle.
- `js/deals.js` — règles du jeu : nourriture, chiens, potager, tanière, tutoriel, interface.
- `js/platform.js`, `js/audio.js`, `js/icons.js` — plateforme, son, icônes.
- `js/core.js`, `js/world.js`, `js/models.js`, `js/player.js`, `js/ai.js`, `js/fx.js` — moteur 3D repris de Blood Wolf.
- `tex/` — textures du monde.

## Commandes
- Ordinateur : ZQSD / WASD / flèches pour bouger, Maj pour courir, C pour se cacher, E pour la tanière, souris pour la caméra, Échap pour la pause.
- Téléphone : joystick à gauche, glisser à droite pour la caméra, boutons Courir et Cacher.
