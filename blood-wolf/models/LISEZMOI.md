# Modèles 3D réalistes (facultatif)

Le jeu fonctionne sans aucun fichier ici : les animaux sont sculptés en code et texturés avec les images de `tex/`.
Pour remplacer un animal par un vrai modèle 3D animé :

1. Dépose le fichier `.glb` dans ce dossier avec l'un de ces noms :
   `loup`, `mouton`, `belier`, `agneau`, `vache`, `veau`, `poule`, `coq`, `canard`, `chevre`, `cheval`, `cerf`, `sanglier`, `lapin`, `chien`, `ours`, `fermier` (+ `.glb`).
2. Ajoute son nom dans `liste.json`, par exemple : `["loup","mouton"]`.
3. Facultatif : règle la taille et l'orientation dans `models.json`, ex. `{"loup":{"h":1.45,"yaw":180}}`
   (`h` = hauteur en mètres, `yaw` = rotation en degrés si le modèle regarde à l'envers).

Animations reconnues d'après leur nom : idle/stand, walk, run/gallop/trot, attack/bite, eat/graze, jump, howl, sleep/lie, sit, death/die.
Exporte sans compression Draco.
