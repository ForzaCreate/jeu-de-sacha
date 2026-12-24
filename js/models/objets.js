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

// ---------------------------------------------------------------- ÉPÉE ET PISTOLET-JOUET
// L'épée : la poignée est à l'origine, la lame monte.
export function creerEpee() {
  const a = new Assemblage(), or = mat(0xf0b93a, { metalness: 0.7, roughness: 0.3 }), lame = mat(0xd5dbea, { metalness: 0.8, roughness: 0.22 });
  a.ajouter(bloc(0.2, 1.5, 0.06, 0.03), lame, 0, 1.05, 0);
  a.ajouter(new THREE.ConeGeometry(0.1, 0.28, 4), lame, 0, 1.93, 0, { ry: Math.PI / 4, s: [1.35, 1, 0.45] });
  a.ajouter(bloc(0.62, 0.12, 0.16, 0.04), or, 0, 0.28, 0);
  a.ajouter(new THREE.CylinderGeometry(0.06, 0.06, 0.38, 16), mat(0x5b3fc4), 0, 0.05, 0);
  a.ajouter(new THREE.SphereGeometry(0.1, 18, 12), or, 0, -0.18, 0);
  return a.finir();
}

// Un pistolet en plastique bleu et orange, comme un jouet. Le canon pointe vers +z.
export function creerPistolet() {
  const a = new Assemblage(), bleu = mat(0x3d7cf0, { roughness: 0.35 }), orange = mat(0xff8a2a, { roughness: 0.35 });
  a.ajouter(bloc(0.18, 0.18, 0.5, 0.05), bleu, 0, 0.12, 0.14);
  a.ajouter(bloc(0.15, 0.3, 0.17, 0.05), orange, 0, -0.06, 0, { rx: 0.25 });
  a.ajouter(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 20), orange, 0, 0.12, 0.42, { rx: Math.PI / 2 });
  return a.finir();
}

// Grosse balle de jouet, avec des traits de vitesse derrière elle.
export function creerBalle() {
  const a = new Assemblage();
  a.ajouter(new THREE.CapsuleGeometry(0.2, 0.22, 8, 18), mat(0xffb52e, { roughness: 0.3, emissive: 0xff8a00, emissiveIntensity: 0.35 }), 0, 0, 0, { rz: Math.PI / 2 });
  for (const k of [-1, 0, 1]) a.ajouter(new THREE.CylinderGeometry(0.016, 0.016, 0.55, 6), basic(0xffffff), 0.75 + Math.abs(k) * 0.12, k * 0.14, 0, { rz: Math.PI / 2 });
  return a.finir();
}

// ---------------------------------------------------------------- NINJA
// Shuriken : une étoile à quatre pointes, percée au milieu. Il tourne autour de z.
export function creerShuriken(taille = 1) {
  const s = new THREE.Shape(), trou = new THREE.Path();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 0.17 : 0.5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath(); trou.absarc(0, 0, 0.08, 0, Math.PI * 2); s.holes.push(trou);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 2 }).translate(0, 0, -0.025);
  const m = new THREE.Mesh(geo, mat(0x3a4058, { metalness: 0.55, roughness: 0.3 }));
  m.castShadow = true; m.scale.setScalar(taille);
  return m;
}

// Le poignard du ninja : la poignée est à l'origine, la lame monte.
export function creerPoignard() {
  const a = new Assemblage(), lame = mat(0xd5dbea, { metalness: 0.8, roughness: 0.22 });
  a.ajouter(bloc(0.13, 0.62, 0.05, 0.02), lame, 0, 0.42, 0);
  a.ajouter(new THREE.ConeGeometry(0.066, 0.2, 4), lame, 0, 0.82, 0, { ry: Math.PI / 4, s: [1.3, 1, 0.5] });
  a.ajouter(bloc(0.3, 0.07, 0.1, 0.02), mat(0xf0b93a, { metalness: 0.7, roughness: 0.3 }), 0, 0.1, 0);
  a.ajouter(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 14), mat(0x2a2338), 0, -0.06, 0);
  return a.finir();
}
