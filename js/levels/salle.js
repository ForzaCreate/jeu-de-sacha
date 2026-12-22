import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { basic, mat } from '../engine/materials.js';
import { Assemblage, bloc, sculpter } from '../engine/formes.js';
import { halo, vague, T } from '../models/decor.js';

// Paroi de pierre bosselée, avec un motif à la bonne échelle.
export function paroi(l, h, materiau, bosses = 0.7) {
  const g = sculpter(new THREE.PlaneGeometry(l, h, Math.round(l * 1.8), Math.round(h * 1.8)), (v) => { v.z += vague(v.x * 2.2, v.y * 2.6) * bosses; });
  const u = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 4, p.getY(i) / 4);
  const m = new THREE.Mesh(g, materiau); m.receiveShadow = true;
  return m;
}

// Une grande salle de pierre éclairée par des torches (la tourelle, l'ogre, le duel).
export class Salle extends Niveau {
  creerSalle({ mur = 0x8a86a8, sol = 0x9a90a0, torches = [-14, -7, 0, 7, 14], largeur = 80, droite = 17 } = {}) {
    const s = this.scene;
    this.ciel({ haut: '#4a4f86', milieu: '#7a78b0', bas: '#c79a70', sol: '#7a5a48', soleil: [-3, 6, 8], nuages: 0.2, cNuage: '#8a86b0', cOmbre: '#50508a' }).dome.visible = false;
    s.background = new THREE.Color(0x120e1e);
    this.lumieres({ ambiance: 0.85, ciel: 0xd8d8ff, sol: 0xc08a60, douce: 0.7, soleil: 0xfff0d8, force: 2.3, dir: [-4, 8, 9], zone: 46 });
    const m = paroi(largeur, 26, mat(mur, { tex: 'roche', relief: 1.6, roughness: 0.95 })); m.position.set(0, 7, -6); s.add(m);
    const cote = paroi(34, 26, m.material); cote.position.set(droite, 7, 10); cote.rotation.y = -Math.PI / 2; s.add(cote); // le mur de droite
    const a = new Assemblage(), bois = mat(0x8a5a30, { tex: 'bois', relief: 1.3 });
    a.ajouter(bloc(largeur, 1.2, 34, 0.1, T.roche), mat(sol, { tex: 'roche', relief: 1.3, roughness: 0.95 }), 0, -0.6, 10);
    this.flammes = [];
    for (const x of torches) {
      a.ajouter(bloc(0.22, 1, 0.22, 0.05), bois, x, 4.6, -4.9);
      a.ajouter(new THREE.ConeGeometry(0.2, 0.6, 16), basic(0xffa020, { lueur: 1.6 }), x, 5.5, -4.8);
      a.ajouter(new THREE.SphereGeometry(0.16, 14, 10), basic(0xffe070, { lueur: 1.6 }), x, 5.3, -4.75);
      const h = halo(0xff9a40, 7, x, 5.3, -4.5); s.add(h); this.flammes.push(h);
    }
    s.add(a.finir());
  }

  // Les torches vacillent un peu.
  torches(dt) {
    this.tTorches = (this.tTorches || 0) + dt;
    this.flammes.forEach((f, i) => f.scale.setScalar(1 + Math.sin(this.tTorches * 7 + i * 2) * 0.04 + Math.sin(this.tTorches * 13 + i) * 0.03));
  }
}
