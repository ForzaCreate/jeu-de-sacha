import { Game } from './game.js';
import { transition } from './engine/transition.js';

// Point de départ du jeu.
transition.noir();
const game = new Game(document.getElementById('jeu'));
window.jeu = game; // pratique pour tester dans la console du navigateur

// Astuce pour tester : index.html?niveau=3 ouvre directement le niveau 3.
const n = parseInt(new URLSearchParams(location.search).get('niveau'), 10);
if (n >= 1) {
  document.getElementById('chargement').classList.add('cache');
  document.getElementById('ecran-titre').classList.add('cache');
  game.nouvellePartie(n - 1);
  addEventListener('pointerdown', () => game.audio.demarrer(), { once: true });
  addEventListener('keydown', () => game.audio.demarrer(), { once: true });
} else {
  game.afficherTitre();
}
