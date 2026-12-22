import * as THREE from 'three';
import { mat } from '../engine/materials.js';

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
