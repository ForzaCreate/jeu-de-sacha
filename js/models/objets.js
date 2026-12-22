import * as THREE from 'three';
import { basic, mat } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';

// Les objets de la suite de l'aventure (la cage de Giga…).

const doux = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const entre = (a, b, x) => doux((x - a) / (b - a));       // 0 avant a, 1 après b, progressif entre les deux
export const melange = (a, b, k) => a + (b - a) * k;

// La cage où Giga est enfermée. plier(0) = barreaux droits, plier(1) = barreaux tordus, Giga peut sortir.
export function creerCage({ rayon = 1.45, hauteur = 4.1, barreaux = 14 } = {}) {
  const fer = mat(0x7d86a8, { metalness: 0.75, roughness: 0.3 });
  const objet = new THREE.Group();
  const piece = (geo, y) => { const m = new THREE.Mesh(geo, fer); m.position.y = y; m.castShadow = true; objet.add(m); };
  for (const y of [0.08, hauteur]) piece(new THREE.TorusGeometry(rayon, 0.11, 12, 60).rotateX(Math.PI / 2), y);
  piece(new THREE.CylinderGeometry(0.25, rayon, 0.6, 40), hauteur + 0.3);

  // f = angle du barreau par rapport au devant de la cage
  const liste = [];
  for (let i = 0; i < barreaux; i++) {
    const a = (i + 0.5) / barreaux * Math.PI * 2 + Math.PI / 2, f = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
    const m = new THREE.Mesh(new THREE.BufferGeometry(), fer); m.castShadow = true; objet.add(m);
    liste.push({ a, f, m, souple: Math.abs(f) < 0.75 });
  }
  const point = (b, k, y) => {
    const ecart = b.souple ? Math.sign(b.f) * (0.62 - Math.abs(b.f) * 0.45) * k * Math.sin(Math.PI * Math.pow(y / hauteur, 0.65)) : 0;
    return new THREE.Vector3(Math.cos(b.a + ecart) * rayon, y, Math.sin(b.a + ecart) * rayon);
  };
  let actuel = -1;
  const plier = (k) => {
    if (k === actuel) return;
    for (const b of liste) {
      if (actuel >= 0 && !b.souple) continue;
      const p = []; for (let i = 0; i <= 10; i++) p.push(point(b, k, i / 10 * hauteur));
      b.m.geometry.dispose();
      b.m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, 0.07, 8);
    }
    actuel = k;
  };
  plier(0);
  const devant = liste.filter((b) => Math.abs(b.f) < 0.3);        // les deux barreaux que Giga attrape
  return { objet, plier, prise: (i, k, y) => point(devant[i], k, y) };
}

// ---------------------------------------------------------------- SOUTERRAIN
const acier = () => mat(0xdfe3ee, { metalness: 0.5, roughness: 0.3 });
const boisArme = () => mat(0x8a5a30, { tex: 'bois', relief: 1.3 });

// Boule de fer couverte de pics.
export function creerBoulePics(R) {
  const a = new Assemblage(), n = 26, haut = new THREE.Vector3(0, 1, 0), tour = new THREE.Quaternion();
  a.ajouter(new THREE.SphereGeometry(R, 28, 20), mat(0x868da6, { metalness: 0.7, roughness: 0.35 }));
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - y * y), t = i * 2.39996, d = new THREE.Vector3(Math.cos(t) * q, y, Math.sin(t) * q);
    a.ajouter(new THREE.ConeGeometry(R * 0.2, R * 0.62, 10).applyQuaternion(tour.setFromUnitVectors(haut, d)), acier(), d.x * R * 1.24, d.y * R * 1.24, d.z * R * 1.24);
  }
  return a.finir();
}

// Panneau violet avec une flèche blanche. pied = longueur du poteau.
export function creerPanneauFleche(l, h, pied = 0) {
  const g = new THREE.Group(), k = l / 3;
  const m = new THREE.Mesh(bloc(l, h, 0.22, 0.12), mat(0x5b3fc4, { roughness: 0.5 })); m.castShadow = true; g.add(m);
  const f = new THREE.Shape(); [[-1, 0.24], [0.15, 0.24], [0.15, 0.62], [1.05, 0], [0.15, -0.62], [0.15, -0.24], [-1, -0.24]].forEach(([x, y], i) => f[i ? 'lineTo' : 'moveTo'](x * k, y * k));
  const b = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.08, bevelEnabled: false }), basic(0xffffff)); b.position.z = 0.11; g.add(b);
  if (pied) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, pied, 16), boisArme()); p.position.set(0, -h / 2 - pied / 2 + 0.05, -0.05); p.castShadow = true; g.add(p); }
  return g;
}

// ---------------------------------------------------------------- ARC ET FLÈCHES
export function creerArc(taille = 1) {
  const g = new THREE.Group(), y = Math.sin(Math.PI * 0.475) * 0.75, x = Math.cos(Math.PI * 0.475) * 0.75;
  const a = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.05, 10, 36, Math.PI * 0.95).rotateZ(-Math.PI * 0.475), boisArme()); a.castShadow = true;
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, y * 2, 6), basic(0xffffff)); c.position.x = x;
  g.add(a, c); g.scale.setScalar(taille);
  return g;
}

// La pointe est du côté de +z : objet.lookAt(but) suffit à la diriger.
export function creerFleche() {
  const a = new Assemblage(), rouge = mat(0xff4a5a), q = Math.PI / 2;
  a.ajouter(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 8), boisArme(), 0, 0, 0, { rx: q });
  a.ajouter(new THREE.ConeGeometry(0.1, 0.26, 12), acier(), 0, 0, 0.66, { rx: q });
  for (const r of [0, q]) a.ajouter(new THREE.BoxGeometry(0.28, 0.02, 0.24), rouge, 0, 0, -0.46, { rz: r });
  return a.finir();
}
