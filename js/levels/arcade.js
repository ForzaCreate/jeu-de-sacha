import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { neon } from '../models/arcade.js';

// Le monde dans l'écran de la borne d'arcade : la nuit, un sol quadrillé qui brille et une ville de cubes.
export class MondeArcade extends Niveau {
  lumiereArcade() {
    this.ciel({ haut: '#0a0628', milieu: '#24106a', bas: '#6a1f9a', sol: '#0c0630', soleil: [-5, 7, -6], nuages: 0 });
    this.lumieres({ ambiance: 1.05, ciel: 0xc8b8ff, sol: 0x5030a0, douce: 0.7, soleil: 0xffffff, force: 2.9, dir: [-4, 9, 9], zone: 40 });
  }

  creerMonde() {
    const s = this.scene, r = alea(8), a = new Assemblage(), traits = [];
    this.lumiereArcade();
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(160, 70).rotateX(-Math.PI / 2), mat(0x1c1060, { roughness: 0.6 })); sol.receiveShadow = true; sol.position.z = -20; s.add(sol);
    for (let i = -80; i <= 80; i += 2) traits.push(i, 0.015, 15, i, 0.015, -55);
    for (let i = -55; i <= 15; i += 2) traits.push(-80, 0.015, i, 80, 0.015, i);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(traits, 3));
    s.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x8a5aff })));
    const vifs = [0xff4fa8, 0x3ad8ff, 0xffe14d].map(neon), murs = [0x3a2aa0, 0x5a2aa8, 0x2a3ab0].map((c) => mat(c, { roughness: 0.6 }));
    for (let i = 0; i < 80; i++) a.ajouter(bloc(0.3, 0.3, 0.3, 0), vifs[i % 3], -55 + r() * 110, 4 + r() * 20, -30 - r() * 15);
    for (let i = 0; i < 30; i++) { const h = 1.5 + Math.floor(r() * 5) * 1.5, x = -47 + i * 3.2, z = -24 - r() * 6; a.ajouter(bloc(2.6, h, 2.6, 0.05), murs[i % 3], x, h / 2, z); a.ajouter(bloc(2.7, 0.14, 2.7, 0.03), vifs[i % 2], x, h, z); }
    s.add(a.finir({ ombres: false }));
  }
}
