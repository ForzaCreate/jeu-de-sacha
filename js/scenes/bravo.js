import * as THREE from 'three';
import { Salle } from '../levels/salle.js';

const COULEURS = [0xffe14d, 0x5dd6ff, 0x8f6bff, 0x7ae06a, 0xff9bd2];

// L'écran « Bravo ! » avec les 3 étoiles (idée de Sacha) : Gobo saute de joie sous les confettis.
export class Bravo extends Salle {
  static musique = 'victoire';

  creer() {
    this.creerSalle({ mur: 0x8d7a98, sol: 0x8f8494 });
    this.scene.add(this.hero.objet);
    this.hero.placer(-7, 0, 1, 0.5);
    this.placerCamera(new THREE.Vector3(0, 3.4, 14), new THREE.Vector3(0, 3, 0));
    this.t = 0; this.prochain = 0.3;
  }

  update(dt) {
    this.t += dt; this.torches(dt);
    const h = this.hero, u = this.t % 0.9, y = Math.max(0, 7 * u - 10 * u * u);
    h.pos.y = y; h.modele.ombre.position.y = 0.02 - y;
    h.modele.anim(dt, { enLair: y > 0.02, vy: 7 - 20 * u });
    if ((this.prochain -= dt) <= 0) {
      this.prochain = 0.5;
      this.fx.jet(new THREE.Vector3((Math.random() - 0.5) * 18, 8, Math.random() * 3), { n: 14, forme: 'confetti', couleurs: COULEURS, vitesse: 3, gravite: 3, vie: 3, taille: 1.3, haut: 0.4 });
    }
  }
}
