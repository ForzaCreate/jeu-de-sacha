import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat } from '../engine/materials.js';
import { Assemblage, bloc, sculpter } from '../engine/formes.js';
import { halo, vague, T } from '../models/decor.js';
import { banniere, bouclier, caisse, chaine, chutes, colonne, flammes, flottants, gravats, lierre, os, rayons, toiles, tonneau, torche } from '../models/details.js';
import { alea } from '../engine/textures.js';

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
  creerSalle({ mur = 0x8a86a8, sol = 0x9a90a0, torches = [-14, -7, 0, 7, 14], largeur = 80, droite = 17, tissu = 0x8a2438, vide = [] } = {}) {
    const s = this.scene;
    this.ciel({ haut: '#4a4f86', milieu: '#7a78b0', bas: '#c79a70', sol: '#7a5a48', soleil: [-3, 6, 8], nuages: 0.2, cNuage: '#8a86b0', cOmbre: '#50508a' }).dome.visible = false;
    s.background = new THREE.Color(0x120e1e);
    this.lumieres({ ambiance: 0.85, ciel: 0xd8d8ff, sol: 0xc08a60, douce: 0.7, soleil: 0xfff0d8, force: 2.3, dir: [-4, 8, 9], zone: 46 });
    const m = paroi(largeur, 26, mat(mur, { tex: 'roche', relief: 1.6, roughness: 0.95 })); m.position.set(0, 7, -6); s.add(m);
    const cote = paroi(34, 26, m.material); cote.position.set(droite, 7, 10); cote.rotation.y = -Math.PI / 2; s.add(cote); // le mur de droite
    const a = new Assemblage();
    a.ajouter(bloc(largeur, 1.2, 34, 0.1, T.roche), mat(sol, { tex: 'roche', relief: 1.3, roughness: 0.95 }), 0, -0.6, 10);
    this.flammes = [];
    for (const x of torches) {
      torche(a, x, 4.7, -4.7);
      const h = halo(0xff9a40, 8, x, 5.5, -4.4); s.add(h); this.flammes.push(h);
    }
    s.add(flammes(torches.map((x) => [x, 5.35, -4.7, 0.78])));
    this.detailler(a, { torches, mur, tissu, droite, libre: (x) => !vide.some(([g, d]) => x > g && x < d) });
    s.add(a.finir());
  }

  // Le vieux château : colonnes, bannières, boucliers, tonneaux, chaînes, lierre, cailloux et poussière.
  detailler(a, { torches, mur, tissu, droite, libre }) {
    const s = this.scene, r = alea(Math.round(droite) * 7 + torches.length), pierre = mat(new THREE.Color(mur).lerp(new THREE.Color(0xffffff), 0.22).getHex(), { tex: 'roche', relief: 1.3, roughness: 0.92 }), poutre = mat(0x6a4426, { tex: 'bois', relief: 1.6 });
    const g0 = torches[0] - 3.5, li = [], ec = [];
    torches.forEach((x, i) => {
      const c = x + 3.5;                                     // entre deux torches
      if (libre(c) && c < droite - 1.5) { colonne(a, c, -5, 11.5, pierre, 0.62); li.push([c + (i % 2 ? 0.5 : -0.5), 11, -4.25, 2 + r() * 3.5]); }
      if (i % 2) bouclier(a, x, 8.1, -5.05, [0x2f5fb0, 0x2f8a5a, 0xc08a2a][i % 3], 0.95); else banniere(a, x, 8.4, -5, tissu, 1.9, 3.4);
    });
    a.ajouter(bloc(80, 0.55, 0.8, 0.1, T.bois), poutre, 0, 11.6, -4.9);
    a.ajouter(bloc(80, 0.42, 0.55, 0.08, T.roche), pierre, 0, 0.2, -5.1);
    for (const [k, z] of [[0, -4], [1, -3.9], [2, -4.1], [4, -4]]) {
      const x = g0 + 1.2 + k * 7 + r() * 1.5; if (!libre(x) || x > droite - 2) continue;
      if (k % 2) { tonneau(a, x, 0, z); tonneau(a, x + 1.15, 0, z - 0.1, { s: 0.85 }); } else { caisse(a, x, 0, z, 1.25, 0.15); caisse(a, x + 0.1, 1.25, z - 0.05, 0.85, 0.5); ec.push([x, z]); }
    }
    for (const x of [g0 + 6, g0 + 20]) if (libre(x)) { chaine(a, x, 11.3, -4.2, 17); os(a, x + 1, 0, -3.3, r() * 6, 1.2); }
    const gr = []; for (let i = 0; i < 620; i++) { const devant = r() < 0.35, x = g0 - 6 + r() * (droite - g0 + 5); gr.push({ x, y: 0.01, z: devant ? 2.4 + r() * 5 : -4.7 + r() ** 2 * 3.2, s: 0.03 + r() * r() * (devant ? 0.1 : 0.17) }); }
    s.add(gravats(gr, [mur, 0x8f8894, 0x6a6470]));
    s.add(lierre(li, [0x4a7a3a, 0x5f9048, 0x37602f]));
    s.add(toiles([...torches.filter((_, i) => i % 2 === 0).map((x) => [x + 1.1, 11.3, -4.6, 1.7]), [droite - 0.9, 11.3, -4.9, 2.6, -Math.PI / 2]]));
    s.add(chutes(80, { zone: [droite - g0 + 4, 7], centre: [(g0 + droite) / 2 - 2, -1], haut: 11, taille: 0.06, couleurs: [0x9a92a0, 0x6a6270], attente: 5 }));
    s.add(flottants(170, { zone: [36, 10, 9], centre: [0, 5, -0.5], taille: 0.045, couleurs: [0xffd9a0, 0xffffff], vitesse: [0.12, 0.05, 0.03], force: 0.8 }));
    s.add(flottants(90, { zone: [34, 5, 1.2], centre: [torches[2], 7, -4.4], taille: 0.05, couleurs: [0xffc050, 0xff5a1a], vitesse: [0.1, 0.8, 0], scintille: 0.7, force: 1.5, graine: 45 }));
    s.add(rayons([[-9, 0.13], [-2, 0.1], [6, 0.14], [11, 0.1]].map(([x, force]) => ({ x, y: 7, z: -3.4, l: 2.6, h: 13, incline: 0.4, force })), 0xffe2b8));
  }

  // Les torches vacillent un peu.
  torches(dt) {
    this.tTorches = (this.tTorches || 0) + dt;
    this.flammes.forEach((f, i) => f.scale.setScalar(1 + Math.sin(this.tTorches * 7 + i * 2) * 0.04 + Math.sin(this.tTorches * 13 + i) * 0.03));
  }
}
