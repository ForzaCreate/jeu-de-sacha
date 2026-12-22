import * as THREE from 'three';
import { matContour } from './materials.js';

// Outils pour fabriquer des formes fines (coins arrondis, tubes, sculptures) et surtout
// pour les COLLER ensemble : cent petits détails collés = un seul dessin pour la carte graphique.

// Boîte aux arêtes arrondies. Les motifs gardent la même taille partout (tuile = mètres par motif).
export function bloc(l, h, p, r = 0.05, tuile = 1) {
  r = Math.min(r, l / 2, h / 2, p / 2);
  const s = r > 0 ? 3 : 1;
  const g = new THREE.BoxGeometry(1, 1, 1, s, s, s);
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const b = new THREE.Vector3(l / 2 - r, h / 2 - r, p / 2 - r), v = new THREE.Vector3(), n = new THREE.Vector3();
  const parFace = pos.count / 6, demi = 0.5 / s;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (r > 0) {
      n.set(v.x - Math.sign(v.x) * demi, v.y - Math.sign(v.y) * demi, v.z - Math.sign(v.z) * demi).normalize();
      v.set(Math.sign(v.x) * b.x + n.x * r, Math.sign(v.y) * b.y + n.y * r, Math.sign(v.z) * b.z + n.z * r);
      nor.setXYZ(i, n.x, n.y, n.z);
    } else v.set(v.x * l, v.y * h, v.z * p);
    pos.setXYZ(i, v.x, v.y, v.z);
    const f = Math.floor(i / parFace);
    if (f < 2) uv.setXY(i, (f ? v.z : -v.z) / tuile, v.y / tuile);
    else if (f < 4) uv.setXY(i, v.x / tuile, -v.z / tuile);
    else uv.setXY(i, (f === 4 ? v.x : -v.x) / tuile, v.y / tuile);
  }
  return g;
}

// Forme tournée comme un pot : profil = [[rayon, hauteur], …] de bas en haut.
export function tour(profil, segments = 24) {
  return new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(Math.max(0.0001, x), y)), segments);
}

// Tube qui suit des points : [[x,y,z], …]
export function tube(points, rayon, seg = 16, cotes = 8) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), seg, rayon, cotes);
}

// Déplace chaque point d'une forme (fn modifie v), puis recalcule la lumière dessus.
export function sculpter(geo, fn) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  recoudre(geo);
  return geo;
}

// Efface la petite couture visible là où une forme ronde se referme sur elle-même.
export function recoudre(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, m = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
    let e = m.get(k); if (!e) m.set(k, e = { x: 0, y: 0, z: 0, l: [] });
    e.x += n.getX(i); e.y += n.getY(i); e.z += n.getZ(i); e.l.push(i);
  }
  for (const e of m.values()) {
    if (e.l.length < 2) continue;
    const d = Math.hypot(e.x, e.y, e.z) || 1;
    for (const i of e.l) n.setXYZ(i, e.x / d, e.y / d, e.z / d);
  }
  return geo;
}

// Peint une forme : fn(v, couleur) choisit la couleur de chaque point (dégradés).
export function peindre(geo, fn) {
  const p = geo.attributes.position, v = new THREE.Vector3(), c = new THREE.Color();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, c); c.toArray(col, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

const mN = new THREE.Matrix3(), vA = new THREE.Vector3();
// Colle plusieurs formes : liste de { geo, m } (m = où la placer).
export function coller(liste) {
  let nv = 0, ni = 0, couleurs = false;
  for (const { geo } of liste) {
    nv += geo.attributes.position.count;
    ni += geo.index ? geo.index.count : geo.attributes.position.count;
    if (geo.attributes.color) couleurs = true;
  }
  const P = new Float32Array(nv * 3), Nn = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = couleurs ? new Float32Array(nv * 3).fill(1) : null;
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v0 = 0, i0 = 0;
  for (const { geo, m } of liste) {
    const { position: p, normal: n, uv, color } = geo.attributes;
    if (m) mN.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      vA.fromBufferAttribute(p, i); if (m) vA.applyMatrix4(m); vA.toArray(P, (v0 + i) * 3);
      vA.fromBufferAttribute(n, i); if (m) vA.applyMatrix3(mN).normalize(); vA.toArray(Nn, (v0 + i) * 3);
      if (uv) { U[(v0 + i) * 2] = uv.getX(i); U[(v0 + i) * 2 + 1] = uv.getY(i); }
      if (color) { C[(v0 + i) * 3] = color.getX(i); C[(v0 + i) * 3 + 1] = color.getY(i); C[(v0 + i) * 3 + 2] = color.getZ(i); }
    }
    const nb = geo.index ? geo.index.count : p.count;
    for (let i = 0; i < nb; i++) I[i0 + i] = v0 + (geo.index ? geo.index.getX(i) : i);
    v0 += p.count; i0 += nb;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}

const tmp = new THREE.Object3D();
// Un décor fait de plein de pièces : on ajoute tout, puis finir() colle par matière.
export class Assemblage {
  constructor() { this.par = new Map(); }
  // t = { rx, ry, rz, s } ou s = [sx, sy, sz]
  ajouter(geo, materiau, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) {
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz);
    if (Array.isArray(s)) tmp.scale.set(...s); else tmp.scale.setScalar(s);
    tmp.updateMatrix();
    if (!this.par.has(materiau)) this.par.set(materiau, []);
    this.par.get(materiau).push({ geo, m: tmp.matrix.clone() });
    return this;
  }
  finir({ ombres = true } = {}) {
    const g = new THREE.Group();
    for (const [materiau, liste] of this.par) {
      const m = new THREE.Mesh(coller(liste), materiau);
      m.castShadow = ombres && !materiau.isMeshBasicMaterial && !materiau.transparent; m.receiveShadow = true;
      g.add(m);
      for (const { geo } of liste) if (!geo.userData.partage) geo.dispose();
    }
    return g;
  }
}

// Personnages : colle les pièces fixes de chaque articulation, et ajoute le trait de contour.
// Une pièce marquée userData.trait = [couleur, épaisseur] reçoit un contour.
export function compacter(racine) {
  const groupes = [];
  racine.traverse((o) => { if (o.isGroup) groupes.push(o); });
  for (const g of groupes) {
    const par = new Map();
    for (const o of [...g.children]) {
      if (!o.isMesh || o.isInstancedMesh || o.children.length || o.userData.libre) continue;
      const t = o.userData.trait, k = o.material.uuid + (t ? t.join() : '');
      if (!par.has(k)) par.set(k, { mat: o.material, trait: t, l: [] });
      o.updateMatrix(); par.get(k).l.push({ geo: o.geometry, m: o.matrix.clone() });
      g.remove(o);
    }
    for (const { mat, trait, l } of par.values()) {
      const geo = coller(l);
      const m = new THREE.Mesh(geo, mat); m.castShadow = !mat.isMeshBasicMaterial; m.receiveShadow = m.castShadow; g.add(m);
      if (trait) g.add(new THREE.Mesh(geo, matContour(...trait)));
      for (const { geo: x } of l) if (!x.userData.partage) x.dispose();
    }
  }
  return racine;
}
