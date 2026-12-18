# Modèles 3D réalistes

Dépose ici des fichiers .glb (rigged + animés de préférence). Chaque fichier présent remplace automatiquement la version dessinée en code ; un fichier absent = version actuelle.

| Fichier | Animal / personnage |
|---|---|
| loup.glb | le loup du joueur (et sa meute) |
| mouton.glb | mouton (et agneau, en plus petit) |
| belier.glb | bélier |
| vache.glb | vache (et veau, en plus petit) |
| poule.glb | poule |
| coq.glb | coq |
| chien.glb | chien de berger |
| fermier.glb | fermier |

Animations reconnues d'après leur nom : idle/stand, walk, run/gallop/trot, attack/bite, eat/graze, jump.
Taille et orientation se règlent dans `models.json` (facultatif), par exemple :

```json
{ "loup": { "h": 1.45, "yaw": 180 } }
```

`h` = hauteur dans le jeu (mètres), `yaw` = rotation en degrés si le modèle regarde à l'envers.
Exporte sans compression Draco pour que l'aperçu Claude les affiche aussi.
