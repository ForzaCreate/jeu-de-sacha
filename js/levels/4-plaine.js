import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { toon, mesh } from '../engine/materials.js';
import { arbres, nuages, instances } from '../models/decor.js';
import { GEOS as G, creerGiga } from '../models/personnages.js';

// Niveau 4 — la plaine. Dans Scratch : Giga dit « Touche-moi ! » et file partout ;
// il faut cliquer dessus 10 fois.
export class Plaine extends Niveau {
  static titre = 'La plaine';
  static icone = '🌾';
  static consigne = 'Giga file partout ! <b>Clique sur elle 10 fois</b> avec la souris.';
  static musique = 'plaine';
  static clics = true;

  creer() {
    const s = this.scene;
    this.fondCiel('#7ab8ff', '#ffd9a0', '#ffeacc');
    s.fog = new THREE.Fog(0xffe2b8, 40, 150);
    this.lumieres({ ciel: 0xfff0d0, sol: 0x5a7a20, soleil: 0xffe0b0, dir: [-8, 6, -4] });

    const herbe = mesh(G.boite, toon(0x5f9e2a), 0, -0.5, -40, s); herbe.scale.set(220, 1, 140);
    // Touffes d'herbe (une seule instance pour des centaines)
    const touffes = [];
    for (let i = 0; i < 700; i++) touffes.push({ x: -60 + Math.random() * 120, y: 0.15, z: 8 - Math.random() * 70, sx: 0.08, sy: 0.25 + Math.random() * 0.3, sz: 0.08, rz: (Math.random() - 0.5) * 0.6 });
    s.add(instances(G.cone, toon(0x7cc23a), touffes));
    // Collines au loin, arbres, nuages
    const coll = [];
    for (let i = 0; i < 9; i++) coll.push({ x: -90 + i * 22, y: -2, z: -80 - Math.random() * 20, sx: 18 + Math.random() * 10, sy: 7 + Math.random() * 6, sz: 10 });
    s.add(instances(G.sphere, toon(0x4c7a30), coll));
    const pa = [];
    for (let i = 0; i < 30; i++) pa.push({ x: -50 + Math.random() * 100, z: -25 - Math.random() * 35, s: 1 + Math.random() });
    s.add(arbres(pa, 0x3e8f3a));
    s.add(nuages(12, 90, 30, 0xfff4e6));

    // Giga
    this.giga = creerGiga();
    this.giga.objet.position.set(3, 0, -6);
    this.giga.objet.scale.setScalar(1.4);
    s.add(this.giga.objet);
    this.giga.rayonClic = 1.8; this.giga.centreY = 1.3;
    this.depart = new THREE.Vector3();
    this.arrivee = new THREE.Vector3();
    this.tGlisse = 0;
    this.touches = 0;
    this.bouge = false;

    // Gobo à gauche
    s.add(this.hero.objet);
    this.hero.placer(-6, 0, 0, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -12, maxX: 12, minZ: -14, maxZ: 5 }, profondeur: true });
    this.placerCamera(new THREE.Vector3(0, 6, 14), new THREE.Vector3(0, 1, -3));
  }

  demarrer() {
    this.objectif('Giga touchée : 0 / 10');
    this.hud.bulle(this.giga.objet, 'Touche-moi !', 2.2, 2.4);
    this.audio.voix('touche-moi');
    this.apres(2, () => { this.bouge = true; this.nouvelleCible(); });
  }

  nouvelleCible() {
    // « glisser en 0.8 s à une position au hasard »
    this.depart.copy(this.giga.objet.position);
    this.arrivee.set(-10 + Math.random() * 20, 0, -9 + Math.random() * 11);
    this.tGlisse = 0;
    this.dureeGlisse = 0.8;
    this.hauteurSaut = 0.5 + Math.random() * 2.5;
  }

  clic(rayon) {
    if (!this.enJeu || this.touches >= 10) return;
    const c = this.cibleTouchee(rayon, [this.giga]);
    if (!c) return;
    this.touches++;
    this.giga.touchee();
    this.audio.voix('aie', 1.3);
    const p = this.giga.objet.position.clone(); p.y += 2.8;
    this.fx.jet(p, { n: 18, couleurs: [0xffe14d, 0xffffff, 0xd9232e], vitesse: 4 });
    this.ajouterScore(1, p);
    this.objectif(`Giga touchée : ${this.touches} / 10`);
    if (this.touches >= 10) {
      this.bouge = false;
      this.apres(1.0, () => this.gagner());
    }
  }

  update(dt) {
    const g = this.giga;
    let vitesse = 0;
    if (this.bouge) {
      this.tGlisse += dt;
      const k = Math.min(1, this.tGlisse / this.dureeGlisse);
      g.objet.position.lerpVectors(this.depart, this.arrivee, k);
      g.objet.position.y = Math.sin(k * Math.PI) * this.hauteurSaut;
      g.ombre.position.y = -g.objet.position.y + 0.02;
      const dx = this.arrivee.x - this.depart.x, dz = this.arrivee.z - this.depart.z;
      g.objet.rotation.y = Math.atan2(dx, dz);
      vitesse = Math.hypot(dx, dz) / this.dureeGlisse;
      if (k >= 1) this.nouvelleCible();
      // petite traînée d'étincelles derrière Giga
      this.trainee = (this.trainee || 0) - dt;
      if (this.trainee <= 0) {
        this.trainee = 0.04;
        const p = g.objet.position.clone(); p.y += 0.8;
        this.fx.jet(p, { n: 1, couleurs: [0xffe14d, 0xff8bd1, 0xffffff], vitesse: 0.5, gravite: 1, haut: 0.3, vie: 0.6, taille: 0.9 });
      }
    } else {
      g.objet.position.y = Math.max(0, g.objet.position.y - dt * 5);
      g.ombre.position.y = -g.objet.position.y + 0.02;
      // regarde la caméra
      g.objet.rotation.y += (Math.atan2(this.camera.position.x - g.objet.position.x, this.camera.position.z - g.objet.position.z) - g.objet.rotation.y) * Math.min(1, dt * 5);
    }
    g.anim(dt, { vitesse, vole: g.objet.position.y > 0.2 });
    this.suivreCamera(new THREE.Vector3(this.hero.pos.x * 0.25, 0, -3), new THREE.Vector3(0, 6, 15), dt, 2, new THREE.Vector3(0, 1, -2));
  }
}
