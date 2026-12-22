// La suite des niveaux, dans l'ordre choisi par Sacha.
// Pour ajouter un niveau : créer le fichier (copier un niveau existant) et l'ajouter ici.
import { Colline } from './1-colline.js';
import { Maison } from './2-maison.js';
import { Volcan } from './3-volcan.js';
import { Plaine } from './4-plaine.js';
import { Ville } from './5-ville.js';
import { Beton } from './6-beton.js';
import { Prairie } from './7-prairie.js';
import { Souterrain } from './8-souterrain.js';
import { Tourelle } from './9-tourelle.js';
import { Ogre } from './10-ogre.js';
import { Duel } from './11-duel.js';

export const NIVEAUX = [Colline, Maison, Volcan, Plaine, Ville, Beton, Prairie, Souterrain, Tourelle, Ogre, Duel];

// Après ce nombre de niveaux : l'écran cœur, où Giga est en cage. La suite commence quand elle s'enfuit.
export const PREMIERE_PARTIE = 6;
