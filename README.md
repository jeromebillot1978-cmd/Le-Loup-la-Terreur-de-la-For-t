# Le Loup : la Grande Évasion (3D)

Jeu d'infiltration et de course-poursuite dans le monde 3D de Blood Wolf (Three.js), jouable dans le navigateur sur ordinateur et téléphone.
Le loup se glisse dans une ferme gardée, vole le butin doré et file vers la sortie verte sans se faire attraper par les chiens.

Le jeu Blood Wolf d'origine est conservé tel quel dans le dossier [`blood-wolf/`](blood-wolf/).

## Le jeu (version 4.0.0)
- **9 niveaux courts** sur 3 zones (la ferme, les pâturages, le grand élevage), dont 3 de nuit. Chaque niveau terminé ouvre le suivant.
- **Objectif** : voler le butin doré (avec son rayon de lumière), puis rejoindre la sortie verte. Une flèche, une boussole et la mini-carte guident le joueur.
- **Chiens de garde** : rondes autour du butin, cône de vision visible (au sol et sur la mini-carte). Blanc au calme, jaune avec un « ? » quand le chien a un doute, rouge avec un « ! » quand il poursuit. Le gros dogue voit plus loin mais court moins vite.
- **Se cacher** : accroupi (C) dans les hautes herbes, les chiens voient très mal ; de nuit ils voient moins loin. Un chien qui perd le loup va fouiller l'endroit puis reprend sa ronde.
- **Fuir** : le sprint (Maj) va plus vite que les chiens mais vide l'endurance (barre verte).
- **3 étoiles par niveau** : finir, battre le temps visé, ramasser les 3 os dorés. Record de temps par niveau.
- **Attrapé** : rejouer, ou continuer une fois grâce à une pub récompensée.
- Recommencer à tout moment (R ou bouton ↻), choix des niveaux (bouton trophée).
- Pas de combat ni de sang. Musique composée, icônes dessinées (pas d'emoji), français et anglais.

## Playgama
- SDK Playgama Bridge (`playgama-bridge.js` + `playgama-bridge-config.json`), `game_ready` dès que le monde est prêt, sans écran titre.
- Sauvegarde protégée : stockage de la plateforme + copie de secours dans le navigateur ; au chargement, la sauvegarde la plus avancée gagne.
- Pause et coupure du son quand la plateforme le demande ; pubs interstitielles espacées (pas avant 3 minutes, puis au moins 4 minutes entre deux).
- Télémétrie : début, réussite (étoiles, temps, os, repéré ou non) et échec de chaque niveau, fin du jeu, mesures de performance.
- Three.js 0.160 est inclus dans `vendor/` : aucun fichier n'est chargé depuis un autre site.

## Structure
- `index.html` — page du jeu (interface).
- `js/main.js` — démarrage, commandes clavier/souris/tactile, boucle.
- `js/escape.js` — règles du jeu : niveaux, chiens et vision, butin, os, sortie, étoiles, interface.
- `js/platform.js`, `js/audio.js`, `js/icons.js` — plateforme, son, icônes.
- `js/core.js`, `js/world.js`, `js/models.js`, `js/player.js`, `js/ai.js`, `js/fx.js` — moteur 3D repris de Blood Wolf.
- `tex/` — textures du monde.

## Commandes
- Ordinateur : ZQSD / WASD / flèches pour bouger, Maj pour sprinter, C pour se cacher, R pour recommencer, souris pour la caméra, Échap pour la pause.
- Téléphone : joystick à gauche, glisser à droite pour la caméra, boutons Sprint et Cacher.
