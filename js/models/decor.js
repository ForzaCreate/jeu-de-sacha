import * as THREE from 'three';
import { toon, basic, mesh, texCanvas } from '../engine/materials.js';
import { GEOS as G } from './personnages.js';

const tmp = new THREE.Object3D();

// Place beaucoup de fois le même objet en un seul appel de dessin (rapide).
export function instances(geo, mat, liste) {
  const im = new THREE.InstancedMesh(geo, mat, liste.length);
  liste.forEach((p, i) => {
    tmp.position.set(p.x, p.y || 0, p.z);
    tmp.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    if (p.s != null) tmp.scale.setScalar(p.s); else tmp.scale.set(p.sx || 1, p.sy || 1, p.sz || 1);
    tmp.updateMatrix();
    im.setMatrixAt(i, tmp.matrix);
  });
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  return im;
}

// Forêt d'arbres ronds (2 appels de dessin pour tous les arbres).
export function arbres(points, couleurFeuilles = 0x3fae49) {
  const g = new THREE.Group();
  const tronc = new THREE.CylinderGeometry(0.18, 0.25, 1.4, 7); tronc.translate(0, 0.7, 0);
  const boule = new THREE.IcosahedronGeometry(1, 1); boule.translate(0, 2.1, 0);
  g.add(instances(tronc, toon(0x8b5a2b), points));
  g.add(instances(boule, toon(couleurFeuilles, { flatShading: true }), points));
  return g;
}

export function nuages(n, rayon, hauteur, couleur = 0xffffff) {
  const liste = [];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = rayon * (0.5 + Math.random() * 0.5);
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, cy = hauteur + Math.random() * 10;
    for (let k = 0; k < 4; k++) liste.push({ x: cx + (k - 1.5) * 2.2, y: cy + Math.random(), z: cz + Math.random() * 2, s: 1.6 + Math.random() * 1.4 });
  }
  return instances(new THREE.IcosahedronGeometry(1, 1), toon(couleur, { flatShading: true }), liste);
}

// La maison orange aux fenêtres bleues, avec son antenne, comme sur le dessin de Sacha.
export function maison() {
  const g = new THREE.Group();
  const orange = toon(0xc77a10);
  const bleu = toon(0x8eb4bf, { emissive: 0x112a33 });
  const murs = mesh(G.boite, orange, 0, 4, 0, g); murs.scale.set(5, 8, 5);
  const bord = toon(0x2a1a0a);
  const toit = mesh(G.boite, bord, 0, 8.1, 0, g); toit.scale.set(5.3, 0.3, 5.3);
  // fenêtres (face avant z+ et côté x-)
  for (const [x, y] of [[-1.2, 6.3], [1.1, 4.4]]) {
    const f = mesh(G.boite, bleu, x, y, 2.52, g); f.scale.set(1.3, 1.5, 0.1);
    const c = mesh(G.boite, bord, x, y, 2.5, g); c.scale.set(1.5, 1.7, 0.08);
  }
  for (const [z, y] of [[1.2, 6.3], [-1.1, 4.4]]) {
    const f = mesh(G.boite, bleu, -2.52, y, z, g); f.scale.set(0.1, 1.5, 1.3);
    const c = mesh(G.boite, bord, -2.5, y, z, g); c.scale.set(0.08, 1.7, 1.5);
  }
  // porte (double, bleue) côté gauche, face au chemin
  const porte = mesh(G.boite, bleu, -2.55, 1.2, 0, g); porte.scale.set(0.12, 2.4, 1.8);
  const cadre = mesh(G.boite, bord, -2.52, 1.25, 0, g); cadre.scale.set(0.1, 2.6, 2.0);
  const milieu = mesh(G.boite, bord, -2.62, 1.2, 0, g); milieu.scale.set(0.05, 2.4, 0.08);
  // antenne
  const mat = basic(0x222222);
  const a1 = mesh(G.boite, mat, 0.8, 9.3, 0, g); a1.scale.set(0.08, 2.2, 0.08);
  const a2 = mesh(G.boite, mat, 0.8, 9.8, 0, g); a2.scale.set(1.0, 0.08, 0.08);
  const a3 = mesh(G.boite, mat, 0.8, 9.4, 0, g); a3.scale.set(0.6, 0.08, 0.08);
  g.userData.porte = porte;
  return g;
}

// Immeuble simple avec fenêtres (texture répétée).
const texFenetres = new Map();
export function immeuble(l, h, p, couleur = '#c9c3b8', fenetre = '#5d7fa3', allume = 0.15) {
  const key = couleur + fenetre;
  if (!texFenetres.has(key)) {
    texFenetres.set(key, texCanvas(64, 64, (g, w) => {
      g.fillStyle = couleur; g.fillRect(0, 0, w, w);
      g.fillStyle = fenetre;
      g.fillRect(12, 14, 16, 22); g.fillRect(36, 14, 16, 22);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 54, w, 4);
    }));
  }
  const base = texFenetres.get(key);
  const tex = base.clone(); tex.needsUpdate = true;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, Math.round(l / 2.5)), Math.max(1, Math.round(h / 3)));
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), new THREE.MeshLambertMaterial({ map: tex }));
  m.position.y = h / 2;
  return m;
}

// Sol plat coloré
export function sol(l, p, couleur, y = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l, p), toon(couleur));
  m.rotation.x = -Math.PI / 2; m.position.y = y;
  return m;
}

// Tableau accroché au mur (pour afficher les dessins de Sacha dans la maison).
export function tableau(url, l, h) {
  const g = new THREE.Group();
  const cadre = mesh(G.boite, toon(0x6b3d14), 0, 0, -0.05, g); cadre.scale.set(l + 0.3, h + 0.3, 0.1);
  // On dessine le dessin sur une feuille blanche (les dessins Scratch ont un fond transparent)
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / l);
  const g2 = c.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => {
    const k = Math.min(c.width / img.width, c.height / img.height);
    g2.drawImage(img, (c.width - img.width * k) / 2, (c.height - img.height * k) / 2, img.width * k, img.height * k);
    tex.needsUpdate = true;
  };
  img.src = url;
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: tex, color: 0xf4f4f4 }));
  toile.position.z = 0.01; g.add(toile);
  return g;
}

export { G as GEOS_DECOR, basic };
