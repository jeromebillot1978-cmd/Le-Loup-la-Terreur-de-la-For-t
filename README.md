# Blood Wolf : la Terreur des Fermes

Jeu de survie 3D en monde ouvert (Three.js), jouable dans le navigateur sur ordinateur et téléphone.
Tu incarnes un loup gris sauvage qui chasse les animaux des fermes et des forêts pour survivre et devenir le prédateur dominant de la vallée.

## Contenu
- **5 zones reliées par des chemins** : forêt sombre (tanière), ferme (poulailler, granges, mare, enclos), pâturages (bergerie, troupeaux), grand élevage (vaches, silos), montagnes enneigées (loups rivaux, alpha noir, ours).
- **13 espèces** : poule, coq, canard, lapin, agneau, mouton, bélier, chèvre, cheval, vache, veau, cerf, sanglier — chacune avec sa vitesse, sa peur, sa défense (charge, ruade, coups de bec) et son refuge (poulailler, bergerie, mare).
- **Chiens de berger et de garde, fermiers** qui patrouillent, sonnent l'alerte et attaquent avec torche ou fourche ; la défense se renforce quand tu chasses dans une zone.
- **Loup** : marche, course, sprint, discrétion (accroupi, caché dans les hautes herbes), saut, bond sur la proie, morsures en combo, attaque féroce, grognement, hurlement à la lune, manger, dormir, se relever.
- **4 jauges** : santé, faim, endurance, puissance. Expérience, niveaux et 6 compétences.
- **10 missions** + 3 défis quotidiens, territoires à conquérir, tanière à agrandir, meute à recruter.
- **Jour/nuit** (lever, journée, coucher, nuit, pleine lune) et **météo** (pluie, orage, brouillard).
- Sang stylisé (gouttes et traces temporaires), sans mutilation.
- 3 niveaux de qualité graphique (Bas / Moyen / Élevé).

## Structure
- `index.html` — interface, menus, commandes tactiles
- `js/core.js` outils et état · `js/world.js` monde, ciel, météo · `js/models.js` loup et animaux · `js/ai.js` comportements · `js/player.js` loup du joueur et caméra · `js/game.js` progression, missions, sauvegarde · `js/fx.js` effets et sons · `js/main.js` démarrage et boucle
- `tex/` textures (Gemini) · `models/` modèles .glb facultatifs (voir `models/LISEZMOI.md`)

Aucune étape de compilation : la page se sert telle quelle (Vercel, GitHub Pages…).
