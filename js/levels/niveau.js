import * as THREE from 'three';
import { nettoyer, ciel } from '../engine/materials.js';

// Modèle commun à tous les niveaux.
// Pour créer un nouveau niveau : copier un fichier de ce dossier, changer
// les infos statiques (titre, consigne…), remplir creer() et update(),
// puis l'ajouter dans la liste de js/levels/index.js. C'est tout !
export class Niveau {
  static titre = 'Sans nom';
  static icone = '⭐';       // petite image sur le chemin des défis
  static consigne = '';
  static musique = 'calme';
  static clics = false;   // true = on vise avec la souris (affiche le viseur)

  constructor(game) {
    this.game = game;
    this.hero = game.hero;
    this.audio = game.audio;
    this.hud = game.hud;
    this.camera = game.camera;
    this.scene = new THREE.Scene();
    this.temps = 0;           // secondes depuis le début du défi
    this.minuteries = [];
    this.camCible = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
  }

  // --- À remplir dans chaque niveau ---
  creer() {}            // construire le décor, placer Gobo et les personnages
  demarrer() {}         // le défi commence (après l'écran de présentation)
  update(dt) {}         // à chaque image
  clic(rayon) {}        // clic de souris : rayon = THREE.Ray qui part de la caméra

  // --- Outils pratiques ---
  get fx() { return this.game.fx; }

  // Faire quelque chose dans X secondes (s'arrête si on met pause).
  apres(secondes, fn) { this.minuteries.push({ t: secondes, fn }); }

  tick(dt, enJeu) {
    if (enJeu) {
      this.temps += dt;
      for (const m of this.minuteries) { m.t -= dt; if (m.t <= 0 && !m.fait) { m.fait = true; m.fn(); } }
      this.minuteries = this.minuteries.filter((m) => !m.fait);
    }
  }

  // Lumière de base : soleil + ciel
  lumieres({ ciel: cCiel = 0xbfe6ff, sol: cSol = 0x6b8f3a, intensite = 1.0, soleil = 0xffffff, dir = [5, 10, 6] } = {}) {
    this.scene.add(new THREE.HemisphereLight(cCiel, cSol, 1.5 * intensite));
    const d = new THREE.DirectionalLight(soleil, 1.8 * intensite);
    d.position.set(...dir);
    this.scene.add(d);
  }

  fondCiel(haut, bas, milieu) { this.scene.add(ciel(haut, bas, milieu)); }

  // La caméra suit doucement un point.
  suivreCamera(cible, decalage, dt, lissage = 5, regardDecalage = new THREE.Vector3(0, 1, 0)) {
    const k = dt == null ? 1 : 1 - Math.exp(-dt * lissage);
    this.camPos.copy(cible).add(decalage);
    this.camera.position.lerp(this.camPos, k);
    this.camCible.lerp(new THREE.Vector3().copy(cible).add(regardDecalage), k);
    this.camera.lookAt(this.camCible);
  }
  placerCamera(pos, regard) {
    this.camera.position.copy(pos);
    this.camCible.copy(regard);
    this.camera.lookAt(regard);
  }

  // Le clic a-t-il touché un objet ? (on est généreux : une grosse bulle autour)
  cibleTouchee(rayon, cibles) {
    let meilleure = null, dMin = Infinity;
    const c = new THREE.Vector3();
    for (const cible of cibles) {
      c.copy(cible.objet.position); c.y += cible.centreY || 1;
      const r = cible.rayonClic || 1.2;
      if (rayon.distanceSqToPoint(c) < r * r) {
        const d = rayon.origin.distanceTo(c);
        if (d < dMin) { dMin = d; meilleure = cible; }
      }
    }
    return meilleure;
  }

  ajouterScore(n, pos) {
    this.game.ajouterScore(n);
    if (pos) this.hud.flottant(pos, (n > 0 ? '+' : '') + n);
  }
  objectif(texte) { this.hud.objectif(texte); }
  gagner() { this.game.niveauReussi(); }
  perdre(raison) { this.game.perdreVie(raison); }
  get enJeu() { return this.game.etat === 'jeu'; }

  detruire() { nettoyer(this.scene); this.scene.clear(); }
}
