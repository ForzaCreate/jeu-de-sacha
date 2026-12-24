import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { basic, mat } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { creerVille } from '../models/bureau.js';
import { T } from '../models/decor.js';

// Une grande pièce dans un immeuble, avec la ville derrière les fenêtres (le bureau, les deux combats contre le ninja).
export class Immeuble extends Niveau {
  // z = le mur du fond. trous = [{ x, l, y0, y1, porte }] : les fenêtres et la porte, de gauche à droite.
  creerPiece({ z = -7, trous = [], mur = 0xd9e2f2, sol = 0x7f8fc0, devant = 16 } = {}) {
    const s = this.scene, a = new Assemblage(), L = 80, H = 18;
    this.ciel({ haut: '#2f86e0', milieu: '#86c8f6', bas: '#eaf7ff', sol: '#9aa8c0', soleil: [-5, 7, -6], nuages: 0.45 });
    s.fog = new THREE.Fog(0xcfe4fa, 45, 140);
    this.lumieres({ ambiance: 0.75, ciel: 0xffffff, sol: 0xb9a890, douce: 0.7, soleil: 0xfff4e0, force: 2.2, dir: [-5, 10, 9], zone: 42 });
    const mMur = mat(mur, { tex: 'enduit', relief: 0.6 }), blanc = mat(0xffffff, { roughness: 0.4 });
    const pan = (x0, x1, y0, y1) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) a.ajouter(bloc(x1 - x0, y1 - y0, 0.5, 0, T.enduit), mMur, (x0 + x1) / 2, (y0 + y1) / 2, z); };
    a.ajouter(bloc(L, 0.6, devant - z + 2, 0, T.enduit), mat(sol, { tex: 'enduit', relief: 0.8, roughness: 0.95 }), 0, -0.3, (devant + z - 2) / 2);
    let x = -L / 2;
    for (const t of trous) {
      const g = t.x - t.l / 2, d = t.x + t.l / 2;
      pan(x, g, 0, H); pan(g, d, 0, t.y0); pan(g, d, t.y1, H); x = d;
      if (t.porte) continue;
      for (const k of [g, d]) a.ajouter(bloc(0.18, t.y1 - t.y0 + 0.3, 0.7, 0.04), blanc, k, (t.y0 + t.y1) / 2, z);
      for (const y of [t.y0, t.y1]) a.ajouter(bloc(t.l + 0.3, 0.18, 0.7, 0.04), blanc, t.x, y, z);
    }
    pan(x, L / 2, 0, H);
    const plinthe = mat(0x5b6aa0); x = -L / 2;
    for (const t of [...trous.filter((q) => q.porte), { x: L / 2, l: 0 }]) { const d = t.x - t.l / 2; a.ajouter(bloc(d - x, 0.3, 0.6, 0.05), plinthe, (x + d) / 2, 0.15, z + 0.1); x = t.x + t.l / 2; }
    s.add(a.finir());
    // le mur derrière nous, avec ses fenêtres : on ne le voit que de l'autre côté de la pièce
    const vis = new THREE.Mesh(new THREE.PlaneGeometry(L, H), mat(mur, { roughness: 0.9 })); vis.position.set(0, H / 2, devant + 1); vis.rotation.y = Math.PI; s.add(vis);
    for (let i = -3; i <= 3; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 4.4), basic(0xbfe2fb)); f.position.set(3.4 + i * 7, 4.2, devant + 0.9); f.rotation.y = Math.PI; s.add(f); }
    this.ville = creerVille(z - 32); s.add(this.ville);
  }
}
