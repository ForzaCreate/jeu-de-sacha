import * as THREE from 'three';
import { Niveau } from '../levels/niveau.js';
import { creerGiga } from '../models/personnages.js';

// Écran titre : la galaxie du jeu de Sacha (« MISSION ARRESTATION »), avec Gobo et Giga qui flottent.
export class Titre extends Niveau {
  static musique = 'titre';

  creer() {
    const s = this.scene;
    s.background = new THREE.Color(0x05030f);
    this.lumieres({ ciel: 0xc8c0ff, sol: 0x302050, intensite: 1.1, dir: [2, 4, 8] });

    // Étoiles + galaxie en spirale (des milliers de points = 1 seul dessin)
    const n = 9000;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let x, y, z;
      if (i < 3000) { // étoiles lointaines
        const r = 80 + Math.random() * 80, a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1);
        x = r * Math.sin(b) * Math.cos(a); y = r * Math.cos(b); z = r * Math.sin(b) * Math.sin(a);
        c.setHSL(0.6 + Math.random() * 0.1, 0.3, 0.7 + Math.random() * 0.3);
      } else { // bras de la galaxie
        const bras = i % 3, r = Math.pow(Math.random(), 0.7) * 26;
        const a = bras * (Math.PI * 2 / 3) + r * 0.32 + (Math.random() - 0.5) * 0.6;
        x = Math.cos(a) * r + (Math.random() - 0.5) * 2; z = Math.sin(a) * r + (Math.random() - 0.5) * 2; y = (Math.random() - 0.5) * (3 - r * 0.08);
        c.setHSL(0.08 - r * 0.004 + Math.random() * 0.05 + (r > 12 ? 0.55 : 0), 0.7, 0.55 + (1 - r / 26) * 0.4);
      }
      pos.set([x, y, z], i * 3); col.set([c.r, c.g, c.b], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.galaxie = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.galaxie.position.set(0, -4, -30);
    this.galaxie.rotation.x = 0.55;
    s.add(this.galaxie);

    s.add(this.hero.objet);
    this.hero.placer(-4.6, -3.2, 0, 0.5);
    this.hero.objet.scale.setScalar(1.3);
    this.giga = creerGiga();
    this.giga.objet.position.set(4.6, -3.4, -1);
    this.giga.objet.rotation.y = -0.4;
    this.giga.objet.scale.setScalar(1.5);
    s.add(this.giga.objet);
    this.placerCamera(new THREE.Vector3(0, 0, 10), new THREE.Vector3(0, -1, 0));
  }

  update(dt) {
    this.galaxie.rotation.y += dt * 0.05;
    const t = performance.now() / 1000;
    this.hero.objet.position.y = -3.4 + Math.sin(t * 1.5) * 0.2;
    this.hero.objet.rotation.y = 0.5 + Math.sin(t * 0.8) * 0.3;
    this.hero.modele.anim(dt, { vitesse: 2 });
    this.giga.objet.position.y = -3.4 + Math.sin(t * 1.5 + 1.5) * 0.2;
    this.giga.anim(dt, { vole: true });
    this.camera.position.x = Math.sin(t * 0.2) * 0.6;
    this.camera.lookAt(0, -1, 0);
  }

  detruire() { this.hero.objet.scale.setScalar(1); super.detruire(); }
}
