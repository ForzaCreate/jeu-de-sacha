# Mission Arrestation — le jeu de Sacha en 3D

Un jeu inventé par **Sacha** (9 ans) sur Scratch, refait en 3D pour jouer directement dans le navigateur.
Le héros **Gobo** traverse une suite de scènes, et chaque scène est un nouveau défi.

👉 **Jouer** : https://forzacreate.github.io/jeu-de-sacha/ (une fois GitHub Pages activé, voir plus bas)
👉 **Voir les personnages en 3D** : https://forzacreate.github.io/jeu-de-sacha/galerie.html

## Les touches

| Touche | Action |
| --- | --- |
| **D** / **Q** (ou flèches ← →) | avancer / reculer |
| **Z** / **S** (ou flèches ↑ ↓) | aller vers le fond / vers l'avant (dans certaines scènes) |
| **Espace** | sauter |
| **N** | sauter d'un mur à l'autre (dans la prairie) |
| **Clic droit** | viser avec l'arc (niveau 9), lancer un shuriken (niveau 14) |
| **3** | prendre un shuriken (niveau 14) |
| **Clic de souris** | toucher Giga, les zombies et le boss, tirer avec l'arc, frapper avec l'épée |
| **Échap** ou **P** | pause |
| **M** | couper / remettre le son |
| **F** | afficher le nombre d'images par seconde |

Les touches marchent aussi bien sur un clavier AZERTY (Z Q S D) que QWERTY (W A S D).

## Les défis (dans l'ordre choisi par Sacha)

1. **La colline** : Gobo avance jusqu'à la maison orange.
2. **Dans la maison** : Gobo va voir Giga… « Un voleur a volé ! »
3. **Le volcan** : sauter par-dessus 10 tambours qui roulent.
4. **La plaine** : Giga file partout, il faut cliquer 10 fois sur elle pendant qu'elle bouge (immobile, ça ne compte pas).
5. **La ville des zombies** : cliquer sur les zombies (ils deviennent des soleils), puis battre le boss zombie (15 clics).
6. **La pluie de jus d'orange** : attraper 10 bouteilles avant qu'elles touchent le sol.

Puis l'écran cœur avec le score total : Giga est enfermée dans une cage. Trois boutons : **Accueil** (retour au salon),
**Recommencer**, et **Suivant**. Avec Suivant, Giga tord les barreaux, s'enfuit, et l'aventure continue :

7. **La prairie** : sauter sur les pierres et par-dessus les pics, grimper entre deux murs avec N, puis dépasser le panneau.
8. **Le souterrain** : éviter les boules à pics, s'abriter sous la planche, sauter sur le bouton rouge, puis sur le grand pic.
9. **La tourelle de l'archer** : éviter les flèches, prendre l'arc, viser (clic droit) et tirer (clic gauche), puis dépasser le panneau.
10. **Le gros ogre** : prendre l'épée, frapper 25 fois (clic gauche), sauter quand la batte tape le sol, sortir du rond rouge ou être en l'air quand il retombe, puis dépasser le panneau.
11. **Le duel avec Giga** : sauter par-dessus les balles de son pistolet-jouet et cliquer 45 fois sur elle.

Puis l'écran « Bravo ! » avec 3 étoiles. Le bouton « Niveau supérieur » continue l'aventure :

12. **Le bureau** : aller jusqu'à l'ascenseur, tout au fond, et choisir Start. En haut, un ninja casse la fenêtre et assomme Gobo (les 3 canards !).
13. **Les shurikens du ninja** : sauter par-dessus les shurikens, sortir des ronds rouges, puis dépasser le panneau.
14. **À toi de lancer !** : prendre un shuriken avec 3, viser avec la souris, lancer avec le clic droit. Toucher le ninja 5 fois. On ne peut pas perdre.

L'écran « Bravo ! » revient, puis un petit film (Espace pour passer) : Gobo joue à une borne d'arcade, la machine bugue, et il rentre dans l'écran.

15. **La mini flèche** : cliquer en haut ou en bas de l'écran pour diriger la flèche, sans toucher les lignes ni les pics, jusqu'au rond qui téléporte.

Ensuite, on choisit son jeu, dans l'ordre qu'on veut (un jeu réussi disparaît de l'écran de choix) :

16. **Buster monstre** : toucher 30 monstres aux bras de pierre avec un pistolet-jouet (clic droit), sans se laisser toucher (Espace pour sauter).
17. **Pas bouger** : avancer quand le feu est vert, s'arrêter quand il est orange, ne surtout pas avancer au rouge, et arriver derrière le feu.

Quand les deux sont réussis, l'écran « Bravo ! » revient. « Niveau supérieur » dit « Bientôt » en attendant la suite.

Comme dans le jeu Scratch, une seule erreur = Game over. Le bouton **Mode facile** de l'écran titre donne 3 vies,
et l'écran Game over permet de **réessayer le niveau** sans tout recommencer.

Astuce pour tester un niveau directement : ajouter `?niveau=3` à la fin de l'adresse (de 1 à 17).

## Des graphismes qui s'adaptent au PC

Le bouton **Graphismes** de l'écran titre a trois positions :
- **auto** (par défaut) : le jeu commence beau et s'allège tout seul s'il passe sous 50 images par seconde ;
- **beaux** : toujours la meilleure qualité ;
- **rapides** : toujours léger, pour un vieux PC.

La touche **F** montre le nombre d'images par seconde et la qualité choisie.

## Publier le jeu sur Internet (GitHub Pages)

1. Sur la page du dépôt GitHub, cliquer sur **Settings** (l'engrenage, en haut à droite).
2. Dans le menu de gauche, cliquer sur **Pages**.
3. Sous **Build and deployment** → **Source**, choisir **Deploy from a branch**.
4. Sous **Branch**, choisir la branche du jeu, laisser **/ (root)**, puis cliquer sur **Save**.
5. Attendre 1 à 2 minutes, puis recharger la page : le lien du jeu s'affiche en haut.

## Comment le jeu est rangé

```
index.html            la page du jeu
galerie.html          la page qui montre les personnages
css/style.css         l'apparence des écrans (titre, Game over…)
js/config.js          réglages faciles : vies, vitesse de Gobo, hauteur du saut
js/game.js            le chef d'orchestre : titre → niveaux → victoire ou Game over
js/hero.js            Gobo et ses déplacements
js/levels/            UN FICHIER PAR NIVEAU
js/levels/index.js    la liste des niveaux, dans l'ordre
js/models/            les personnages et les décors en 3D
js/engine/            les outils : clavier/souris, sons, affichage, transitions, particules
  textures.js         les matières (herbe, bois, brique, roche…) calculées par l'ordinateur
  materials.js        les couleurs, le vent, le contour des personnages
  formes.js           pour fabriquer des formes fines et les coller ensemble (moins de travail pour le PC)
  ciel.js             le ciel et sa lumière
  rendu.js            ombres, halo lumineux et niveaux de qualité
assets/sons/          les voix enregistrées dans le jeu Scratch
assets/musiques/      les musiques, une par ambiance (petit orchestre)
assets/dessins/       les dessins de Sacha (accrochés au mur de la maison)
vendor/               three.js, la bibliothèque 3D
```

### Ajouter un nouveau niveau

1. Copier un niveau existant dans `js/levels/` (par exemple `3-volcan.js`) et le renommer.
2. Changer son titre, sa consigne et sa musique, puis construire le décor dans `creer()`
   et les règles du défi dans `update()`. Appeler `this.gagner()` quand le défi est réussi
   et `this.perdre()` quand Gobo se fait toucher.
3. L'ajouter dans la liste de `js/levels/index.js`, à la place voulue.

Aucune installation n'est nécessaire : il suffit d'ouvrir le jeu avec un petit serveur web
(par exemple `python -m http.server` dans ce dossier, puis http://localhost:8000).

## Merci

- Idées, règles, dessins et voix : **Sacha**.
- 3D : [three.js](https://threejs.org) (licence MIT, voir `vendor/three-LICENSE.txt`).
- Personnages, décors, musiques et bruitages refaits pour ce jeu.
- Sons des instruments des musiques : FluidR3 GM de Frank Wen (licence MIT, voir `assets/musiques/LICENCE-instruments.txt`).
