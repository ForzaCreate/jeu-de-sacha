import * as THREE from 'three';
import { Niveau } from '../levels/niveau.js';
import { toon } from '../engine/materials.js';
import { creerGiga } from '../models/personnages.js';

// Fin du jeu : le grand cœur violet du jeu de Sacha, Gobo qui danse et des confettis.
export class Victoire extends Niveau {
  static musique = 'victoire';

  creer() {
    const s = this.scene;
    this.fondCiel('#e9c8ff', '#b27ad6');
    this.lumieres({ ciel: 0xffe6ff, sol: 0x9b6bc0, intensite: 1.1 });

    // Le cœur
    const forme = new THREE.Shape();
    forme.moveTo(0, -1.6);
    forme.bezierCurveTo(-0.6, -1.0, -2.2, -0.2, -2.2, 0.8);
    forme.bezierCurveTo(-2.2, 2.0, -0.6, 2.4, 0, 1.3);
    forme.bezierCurveTo(0.6, 2.4, 2.2, 2.0, 2.2, 0.8);
    forme.bezierCurveTo(2.2, -0.2, 0.6, -1.0, 0, -1.6);
    const geo = new THREE.ExtrudeGeometry(forme, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelSegments: 4, curveSegments: 24 });
    geo.center();
    this.coeur = new THREE.Mesh(geo, toon(0xf0b8ff, { emissive: 0x401050 }));
    this.coeur.position.set(-3.5, 4.5, -6);
    this.coeur.scale.setScalar(1.4);
    s.add(this.coeur);
    const sol = new THREE.Mesh(new THREE.CircleGeometry(12, 40), toon(0xd6a6f0));
    sol.rotation.x = -Math.PI / 2; s.add(sol);

    s.add(this.hero.objet);
    this.hero.placer(-5, 0, 1.5, 0.3);
    this.giga = creerGiga();
    this.giga.objet.position.set(-2, 0, 1.2);
    this.giga.objet.scale.setScalar(1.3);
    this.giga.objet.rotation.y = -0.3;
    s.add(this.giga.objet);
    this.placerCamera(new THREE.Vector3(0, 3.2, 13), new THREE.Vector3(0, 2.4, 0));
    this.confettis = 0;
  }

  update(dt) {
    const t = performance.now() / 1000;
    this.coeur.rotation.y = Math.sin(t) * 0.4;
    this.coeur.scale.setScalar(1.4 + Math.sin(t * 4) * 0.06);
    // Gobo danse (petits sauts)
    this.hero.objet.position.y = Math.abs(Math.sin(t * 4)) * 0.8;
    this.hero.objet.rotation.y = t * 2;
    this.hero.modele.anim(dt, { enLair: this.hero.objet.position.y > 0.1, vy: Math.cos(t * 4) * 10 });
    this.giga.objet.position.y = Math.abs(Math.sin(t * 4 + 1)) * 0.5;
    this.giga.anim(dt, { vitesse: 3 });
    this.confettis -= dt;
    if (this.confettis <= 0) {
      this.confettis = 0.15;
      this.fx.jet(new THREE.Vector3((Math.random() - 0.5) * 12, 8, (Math.random() - 0.5) * 4), { n: 6, couleurs: [0xff5d8f, 0xffe14d, 0x5dd6ff, 0x8eff7a, 0xffffff], vitesse: 1.5, gravite: 3, vie: 3, haut: 0, taille: 1.4 });
    }
  }
}
