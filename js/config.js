// Réglages faciles à changer pour tout le jeu.
export const CONFIG = {
  // Dans le jeu Scratch de Sacha, une seule erreur = Game over. On garde ça.
  viesNormal: 1,
  // Option « Mode facile » (bouton sur l'écran titre) : quelques vies en plus.
  viesFacile: 3,

  // Héros
  vitesseGobo: 7,        // unités par seconde
  forceSaut: 11.5,
  gravite: 30,

  // Qualité graphique : on baisse automatiquement si le PC rame.
  pixelRatioMax: 1.75,
  fpsCible: 60,
};
