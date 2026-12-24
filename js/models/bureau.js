import * as THREE from 'three';
import { basic, mat, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { T } from './decor.js';

// Le décor de l'immeuble : bureaux, ordinateurs, ville derrière les fenêtres, vitre qui se casse.

// Une table, sa chaise et son ordinateur. lignes = [[texte, couleur], …] écrit sur l'écran.
export function creerPoste(lignes) {
  const g = new THREE.Group(), a = new Assemblage();
  const bois = mat(0xb98650, { tex: 'bois', relief: 1 }), pied = mat(0x5a6078, { metalness: 0.5, roughness: 0.4 }), siege = mat(0x3d6fd0, { roughness: 0.8 }), coque = mat(0x23263a, { roughness: 0.5 });
  a.ajouter(bloc(3.4, 0.16, 1.5, 0.05, T.bois), bois, 0, 1.5, 0);
  for (const i of [-1, 1]) for (const k of [-1, 1]) a.ajouter(bloc(0.13, 1.45, 0.13, 0.03), pied, i * 1.55, 0.72, k * 0.6);
  a.ajouter(bloc(1.6, 1.05, 0.1, 0.05), coque, 0, 2.3, -0.35);
  a.ajouter(bloc(0.16, 0.4, 0.1, 0.02), coque, 0, 1.75, -0.38);
  a.ajouter(bloc(0.7, 0.06, 0.4, 0.02), coque, 0, 1.61, -0.35);
  a.ajouter(bloc(1.1, 0.05, 0.36, 0.02), mat(0xe8eaf4), 0, 1.61, 0.3);
  a.ajouter(bloc(1.1, 0.14, 1.05, 0.06), siege, -0.1, 0.95, 1.75);
  a.ajouter(bloc(1.1, 1.2, 0.14, 0.06), siege, -0.1, 1.65, 2.26);
  a.ajouter(new THREE.CylinderGeometry(0.08, 0.08, 0.8, 16), pied, -0.1, 0.5, 1.75);
  for (let i = 0; i < 5; i++) a.ajouter(bloc(0.09, 0.08, 0.55, 0.03), pied, -0.1 + Math.sin(i * 1.257) * 0.27, 0.12, 1.75 + Math.cos(i * 1.257) * 0.27, { ry: i * 1.257 });
  a.ajouter(new THREE.CylinderGeometry(0.12, 0.1, 0.28, 20), mat(0xff5d8f), 1.2, 1.72, 0.2);
  // les petites affaires : lampe, papiers, crayons, tiroirs, souris, touches du clavier, tasse avec son anse
  const papier = mat(0xffffff, { roughness: 0.9 }), rouge = mat(0xe0463c, { roughness: 0.4 });
  a.ajouter(bloc(0.75, 0.95, 1.2, 0.03, T.bois), bois, -1.15, 0.95, -0.05); for (const y of [1.25, 0.95, 0.65]) { a.ajouter(bloc(0.66, 0.26, 0.05, 0.02), mat(0xd8a468, { tex: 'bois' }), -1.15, y, 0.56); a.ajouter(new THREE.SphereGeometry(0.035, 10, 8), pied, -1.15, y, 0.61); }
  a.ajouter(new THREE.CylinderGeometry(0.17, 0.2, 0.05, 20), rouge, -1.35, 1.61, -0.4); a.ajouter(new THREE.CylinderGeometry(0.025, 0.025, 0.75, 8), pied, -1.27, 1.95, -0.4, { rz: -0.25 }); a.ajouter(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), pied, -1.02, 2.38, -0.35, { rz: -1.1 });
  a.ajouter(new THREE.CylinderGeometry(0.07, 0.2, 0.26, 20, 1, true), mat(0xe0463c, { roughness: 0.4, side: THREE.DoubleSide }), -0.82, 2.4, -0.32, { rz: 0.35 }); a.ajouter(new THREE.SphereGeometry(0.07, 12, 8), basic(0xffeeb0, { lueur: 1.5 }), -0.84, 2.33, -0.32);
  for (const [x, z, ry] of [[-0.95, 0.35, 0.2], [-0.88, 0.3, -0.15], [1.35, -0.3, 0.4]]) a.ajouter(bloc(0.42, 0.015, 0.56, 0), papier, x, 1.59 + Math.abs(ry) * 0.05, z, { ry });
  a.ajouter(new THREE.CylinderGeometry(0.1, 0.09, 0.26, 16), mat(0x3aa0c0, { roughness: 0.4 }), 1.1, 1.71, -0.45); [0xf2b81e, 0xe0463c, 0x3aa05a, 0x2f5fd0].forEach((c, i) => a.ajouter(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), mat(c), 1.06 + i * 0.03, 1.87, -0.47 + (i % 2) * 0.05, { rz: 0.2 - i * 0.13, rx: (i % 2) * 0.15 }));
  a.ajouter(new THREE.SphereGeometry(0.1, 14, 10).scale(0.75, 0.45, 1.1), coque, 0.8, 1.62, 0.32); a.ajouter(new THREE.TorusGeometry(0.07, 0.022, 8, 16), mat(0xff5d8f), 1.33, 1.72, 0.2);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 11; k++) a.ajouter(bloc(0.075, 0.025, 0.085, 0.01), i === 1 && k === 10 ? rouge : papier, -0.46 + k * 0.092, 1.645, 0.2 + i * 0.1);
  g.add(a.finir());
  const image = texCanvas(512, 320, (x, l, h) => {
    x.fillStyle = '#10244a'; x.fillRect(0, 0, l, h); x.fillStyle = '#2f6fd0'; x.fillRect(0, 0, l, 44);
    x.font = '700 52px Fredoka, sans-serif';
    lignes.forEach(([texte, c], i) => { x.fillStyle = c; x.fillText(texte, 30, 118 + i * 72); });
  });
  const e = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.91), new THREE.MeshBasicMaterial({ map: image }));
  e.position.set(0, 2.3, -0.295); g.add(e);
  return g;
}

// La ville derrière les fenêtres : 46 immeubles collés en 3 dessins seulement.
export function creerVille(z) {
  const r = alea(5), a = new Assemblage();
  const murs = ['#8094bb', '#93a5cc', '#7187b4'].map((c) => {
    const t = texCanvas(128, 128, (x) => {
      x.fillStyle = c; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { x.fillStyle = r() < 0.35 ? '#ffe9a0' : '#dfeaff'; x.fillRect(7 + i * 32, 6 + k * 32, 17, 20); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  });
  for (let i = 0; i < 46; i++) { const h = 10 + r() * 24, l = 3 + r() * 3; a.ajouter(bloc(l, h, 3, 0, 9), murs[i % 3], -52 + i * 2.3, h / 2 - 12, z - r() * 22); }
  return a.finir({ ombres: false });
}

// Une vitre qui se casse : des bouts restent accrochés au cadre, les autres volent et tombent par terre.
const verre = () => new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.3, side: THREE.DoubleSide, emissive: 0x5ab0e0, emissiveIntensity: 0.25, depthWrite: false });
const tmp = new THREE.Object3D(), VOLANTS = 60;
export function creerVitre(x, y0, y1, l, z) {
  const objet = new THREE.Group(), r = alea(9), matiere = verre();
  const entiere = new THREE.Mesh(new THREE.PlaneGeometry(l, y1 - y0), new THREE.MeshStandardMaterial({ color: 0xcfeaff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.2, depthWrite: false }));
  entiere.position.set(x, (y0 + y1) / 2, z); objet.add(entiere);
  const triangle = (k) => { const s = new THREE.Shape(); s.moveTo(-0.5 * k, -0.3 * k); s.lineTo(0.4 * k * (0.6 + r()), -0.25 * k); s.lineTo((r() - 0.5) * 0.6 * k, 0.75 * k * (0.5 + r() * 0.6)); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }); };
  // les bouts accrochés, tout autour du cadre
  const a = new Assemblage();
  for (let i = 0; i < 40; i++) {
    const c = i % 4, u = r(), k = 0.7 + r() * 0.9;
    const [px, py, rz] = c === 0 ? [x - l / 2 + u * l, y0 + 0.25, 0] : c === 1 ? [x - l / 2 + u * l, y1 - 0.2, Math.PI] : [x + (c === 2 ? -1 : 1) * l / 2, y0 + u * (y1 - y0), c === 2 ? -Math.PI / 2 : Math.PI / 2];
    a.ajouter(triangle(k), matiere, px, py, z, { rz });
  }
  const restes = a.finir({ ombres: false }); restes.visible = false; objet.add(restes);
  // les bouts qui volent
  const eclats = new THREE.InstancedMesh(triangle(0.55), matiere, VOLANTS); eclats.visible = false; eclats.frustumCulled = false; objet.add(eclats);
  const liste = Array.from({ length: VOLANTS }, () => ({ p: new THREE.Vector3(x + (r() - 0.5) * l * 0.8, y0 + r() * (y1 - y0), z), v: new THREE.Vector3((r() - 0.5) * 7, r() * 4, 2 + r() * 7), a: new THREE.Vector3(r() * 6, r() * 6, r() * 6), w: (r() - 0.5) * 14, s: 0.5 + r() * 0.8, sol: 0.03 + r() * 0.03 }));
  return {
    objet,
    casser() { entiere.visible = false; restes.visible = eclats.visible = true; },
    anim(dt) {
      if (!eclats.visible || this.pose) return;
      let bouge = false;
      liste.forEach((e, i) => {
        if (e.p.y > e.sol) {
          bouge = true;
          e.v.y -= 18 * dt; e.p.addScaledVector(e.v, dt); e.a.x += e.w * dt; e.a.y += e.w * dt;
          if (e.p.y <= e.sol) { e.p.y = e.sol; e.a.set(-Math.PI / 2, 0, e.a.z); }
        }
        tmp.position.copy(e.p); tmp.rotation.set(e.a.x, e.a.y, e.a.z); tmp.scale.setScalar(e.s); tmp.updateMatrix(); eclats.setMatrixAt(i, tmp.matrix);
      });
      eclats.instanceMatrix.needsUpdate = true;
      this.pose = !bouge;
    },
  };
}
