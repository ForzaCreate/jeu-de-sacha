import * as THREE from 'three';
import { Niveau } from '../levels/niveau.js';
import { basic, mat, mesh, perso } from '../engine/materials.js';
import { Assemblage, tour, tube } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { fleurs, nuages } from '../models/decor.js';
import { creerGiga } from '../models/personnages.js';

// Fin du jeu : le grand cœur violet du jeu de Sacha, Gobo qui danse et des confettis.
export class Victoire extends Niveau {
  static musique = 'victoire';

  creer() {
    const s = this.scene, r = alea(88);
    this.ciel({ haut: '#8a4fd0', milieu: '#d9a0f0', bas: '#ffd6ec', sol: '#b880d8', soleil: [-5, 5, -9], cSoleil: '#fff0d0', nuages: 0.5, cNuage: '#fff0fa', cOmbre: '#c49ae6' });
    s.fog = new THREE.Fog(0xf0c4ee, 30, 150);
    this.lumieres({ ambiance: 0.7, ciel: 0xffe6ff, sol: 0xb880d8, douce: 0.5, soleil: 0xfff0dc, force: 2.7, dir: [4, 8, 8], zone: 30 });

    // Le cœur
    const forme = new THREE.Shape();
    forme.moveTo(0, -1.6);
    forme.bezierCurveTo(-0.6, -1.0, -2.2, -0.2, -2.2, 0.8);
    forme.bezierCurveTo(-2.2, 2.0, -0.6, 2.4, 0, 1.3);
    forme.bezierCurveTo(0.6, 2.4, 2.2, 2.0, 2.2, 0.8);
    forme.bezierCurveTo(2.2, -0.2, 0.6, -1.0, 0, -1.6);
    const geo = new THREE.ExtrudeGeometry(forme, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.35, bevelSegments: 12, curveSegments: 48 });
    geo.center();
    this.coeur = new THREE.Mesh(geo, perso(0xe884ff, { emissive: 0xb030e0, emissiveIntensity: 0.35, roughness: 0.16 }));
    this.coeur.position.set(-3.5, 4.5, -6);
    this.coeur.scale.setScalar(1.4);
    s.add(this.coeur);
    this.coeur.castShadow = true;
    // Une île-podium dans les nuages, avec des fleurs, des étoiles et des ballons
    const a = new Assemblage(), or = mat(0xffcf4a, { roughness: 0.25, metalness: 0.7 }), rose = mat(0xf3b6f0, { tex: 'enduit', roughness: 0.6 }), violet = mat(0xa868d8, { tex: 'enduit', roughness: 0.6 });
    a.ajouter(tour([[0.0001, 0], [8.6, 0], [8.8, -0.08], [8.8, -0.5], [0.0001, -0.5]].reverse(), 80), rose, 0, 0, 0);
    a.ajouter(tour([[0.0001, -0.5], [10, -0.5], [10.2, -0.6], [10.2, -1.1], [6, -3.2], [0.0001, -4.2]].reverse(), 80), violet, 0, 0, 0);
    a.ajouter(new THREE.TorusGeometry(8.8, 0.1, 10, 90).rotateX(Math.PI / 2), or, 0, -0.1, 0); a.ajouter(new THREE.TorusGeometry(10.2, 0.12, 10, 90).rotateX(Math.PI / 2), or, 0, -0.7, 0);
    s.add(a.finir());
    const fl = []; for (let i = 0; i < 130; i++) { const t = r() * 6.28, q = 9.0 + r() * 0.9; fl.push({ x: Math.cos(t) * q, y: -0.52, z: Math.sin(t) * q, ry: r() * 6, s: 1.3 + r() * 0.6 }); }
    s.add(fleurs(fl, [0xff5d8f, 0xffd93d, 0xffffff, 0x8f6bff]));
    this.ballons = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group(), c = [0xff4a6e, 0xffc93d, 0x4ab8ff, 0x7ae06a, 0xff8a3d][i % 5];
      const m = mesh(new THREE.SphereGeometry(0.55, 28, 20).scale(1, 1.2, 1), perso(c, { roughness: 0.12 }), 0, 0, 0, g); m.castShadow = true;
      mesh(tube([[0, -0.66, 0], [0.08, -1.3, 0], [-0.06, -2, 0]], 0.012, 10, 5), basic(0xffffff), 0, 0, 0, g);
      g.position.set(-11 + i * 2.7, 4.5 + r() * 3, -7 - r() * 4); g.userData.y = g.position.y; s.add(g); this.ballons.push(g);
    }
    s.add(nuages(14, 42, -9, 0xffeefa));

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
    this.ballons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 0.8 + i * 1.7) * 0.5; b.rotation.z = Math.sin(t * 0.7 + i) * 0.1; });
    this.confettis -= dt;
    if (this.confettis <= 0) {
      this.confettis = 0.15;
      this.fx.jet(new THREE.Vector3((Math.random() - 0.5) * 12, 8, (Math.random() - 0.5) * 4), { n: 6, forme: 'confetti', couleurs: [0xff5d8f, 0xffe14d, 0x5dd6ff, 0x8eff7a, 0xffffff], vitesse: 1.5, gravite: 3, vie: 3, haut: 0, taille: 1.4 });
    }
  }
}
