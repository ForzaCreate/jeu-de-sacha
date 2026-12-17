import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { toon, basic, mesh } from '../engine/materials.js';
import { immeuble, instances } from '../models/decor.js';
import { GEOS as G, creerBouteille } from '../models/personnages.js';

// Niveau 6 — la ville en béton. Dans Scratch : des bouteilles de jus d'orange tombent du ciel,
// Gobo doit les attraper. Si une bouteille touche le sol : perdu. 10 bouteilles = gagné.
export class Beton extends Niveau {
  static titre = 'La pluie de jus d’orange';
  static icone = '🧃';
  static consigne = 'Attrape <b>10 bouteilles de jus d’orange</b> avant qu’elles touchent le sol !<br>Bouge avec <b>Q</b> et <b>D</b>.';
  static musique = 'beton';

  creer() {
    const s = this.scene;
    this.fondCiel('#3f8fe0', '#e6f2ff');
    s.fog = new THREE.Fog(0xcfdcea, 40, 150);
    this.lumieres({ ciel: 0xeef4ff, sol: 0x606060, dir: [6, 12, 5] });

    // Place en béton
    const dalle = mesh(G.boite, toon(0x9a9a9a), 0, -0.5, -10, s); dalle.scale.set(160, 1, 80);
    const joints = [];
    for (let i = -8; i <= 8; i++) joints.push({ x: i * 3, y: 0.01, z: 0, sx: 0.06, sy: 0.02, sz: 14 });
    for (let j = -2; j <= 2; j++) joints.push({ x: 0, y: 0.01, z: j * 3, sx: 50, sy: 0.02, sz: 0.06 });
    s.add(instances(G.boite, basic(0x7a7a7a), joints));
    // Grands immeubles gris
    for (let i = 0; i < 14; i++) {
      const h = 22 + Math.random() * 30;
      const b = immeuble(9, h, 9, '#a9aab0', '#59616e');
      const cote = i % 2 ? 1 : -1;
      b.position.set(cote * (16 + Math.random() * 14), h / 2, -14 - (i >> 1) * 10);
      s.add(b);
    }
    // Le pont en béton (comme sur la photo du décor)
    const pont = mesh(G.boite, toon(0x8c8c90), 0, 9, -24, s); pont.scale.set(80, 1.4, 6);
    const piliers = [];
    for (let i = -4; i <= 4; i++) piliers.push({ x: i * 9, y: 4.2, z: -24, sx: 1.4, sy: 8.4, sz: 1.4 });
    s.add(instances(G.boite, toon(0x7d7d82), piliers));
    const rambarde = mesh(G.boite, toon(0x6c6c70), 0, 10.1, -21.2, s); rambarde.scale.set(80, 0.8, 0.3);

    // Gobo en bas au milieu (x = 0, y = -150 dans Scratch). Il bouge de gauche à droite.
    s.add(this.hero.objet);
    this.hero.placer(0, 0, 0, 0);
    this.hero.reglages({ limites: { minX: -11, maxX: 11, minZ: 0, maxZ: 0 }, profondeur: false, vitesse: 9 });
    this.placerCamera(new THREE.Vector3(0, 6, 17), new THREE.Vector3(0, 4.5, 0));

    // La bouteille et la marque au sol qui montre où elle va tomber
    this.bouteille = creerBouteille();
    this.bouteille.objet.visible = false;
    s.add(this.bouteille.objet);
    this.cible = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.6, 24), basic(0xff8a00, { transparent: true, opacity: 0.7 }));
    this.cible.rotation.x = -Math.PI / 2; this.cible.position.y = 0.03; this.cible.visible = false;
    s.add(this.cible);
    this.attrapees = 0;
    this.tombe = false;
  }

  demarrer() {
    this.objectif('Bouteilles : 0 / 10  ·  Q ← → D');
    this.audio.voix('jus-d-orange'); // enregistré par Sacha
    this.apres(2, () => this.lancerBouteille(0));
  }

  lancerBouteille(x) {
    const b = this.bouteille.objet;
    b.position.set(x, 13, 0);
    b.rotation.set(0, 0, 0);
    b.visible = true;
    this.cible.position.x = x;
    this.cible.visible = true;
    this.tombe = true;
    // Comme Scratch (4 pas à chaque image) au début, puis de plus en plus vite.
    this.vitesse = Math.min(5.4, 4.2 + this.attrapees * 0.15);
  }

  update(dt) {
    if (!this.tombe) return;
    const b = this.bouteille.objet;
    if (this.enJeu) b.position.y -= this.vitesse * dt;
    b.rotation.y += dt * 2;
    b.rotation.z = Math.sin(this.temps * 5) * 0.2;
    const k = 1 - b.position.y / 13;
    this.cible.scale.setScalar(0.6 + k * 0.8);

    // Attrapée ?
    if (this.enJeu && this.hero.touche(b.position, 0.45, 1.4)) {
      this.tombe = false;
      b.visible = false; this.cible.visible = false;
      this.attrapees++;
      this.audio.sfx('point');
      this.fx.jet(b.position, { n: 18, couleurs: [0xffa51e, 0xffd36b, 0xffffff], vitesse: 3 });
      this.ajouterScore(1, b.position.clone().add(new THREE.Vector3(0, 1.5, 0)));
      this.objectif(`Bouteilles : ${this.attrapees} / 10  ·  Q ← → D`);
      if (this.attrapees >= 10) this.apres(0.5, () => this.gagner());
      else this.lancerBouteille(-10 + Math.random() * 20); // x au hasard, comme dans Scratch
      return;
    }
    // Touchée le sol ? (dans Scratch : le lutin « Sol » → Game over)
    if (this.enJeu && b.position.y <= 0) {
      this.tombe = false;
      b.visible = false; this.cible.visible = false;
      this.audio.sfx('splash');
      this.fx.jet(new THREE.Vector3(b.position.x, 0.1, 0), { n: 40, couleurs: [0xffa51e, 0xff7a00, 0xffd36b], vitesse: 5, haut: 2 });
      this.perdre('La bouteille est tombée par terre');
    }
  }
}
