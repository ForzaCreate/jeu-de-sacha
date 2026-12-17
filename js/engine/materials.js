import * as THREE from 'three';

// Look « dessin animé » : matériaux toon à 3 tons, partagés pour aller vite.
let gradient = null;
function gradientMap() {
  if (gradient) return gradient;
  const data = new Uint8Array([90, 170, 255]);
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.needsUpdate = true;
  return gradient;
}

const cache = new Map();
const partages = new Set();

// toon(0xff0000) ; toon(0xff0000, { emissive: 0x330000 })
export function toon(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const m = opts.flatShading
    ? new THREE.MeshLambertMaterial({ color, ...opts }) // facettes visibles (rochers, arbres)
    : new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), ...opts });
  cache.set(key, m); partages.add(m);
  return m;
}

export function basic(color, opts = {}) {
  const key = 'b' + color + JSON.stringify(opts);
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshBasicMaterial({ color, ...opts });
  cache.set(key, m); partages.add(m);
  return m;
}

// Raccourci pour créer un mesh positionné.
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}

// Ombre ronde sous les personnages (bien moins coûteuse qu'une vraie ombre).
const geoOmbre = new THREE.CircleGeometry(1, 20);
geoOmbre.rotateX(-Math.PI / 2);
const matOmbre = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
export function ombre(rayon = 0.6) {
  const m = new THREE.Mesh(geoOmbre, matOmbre);
  m.scale.setScalar(rayon);
  m.position.y = 0.03;
  m.renderOrder = 1;
  return m;
}

// Texture dessinée sur un canvas (étiquettes, motifs…).
export function texCanvas(w, h, dessin) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Ciel en dégradé (grande sphère vue de l'intérieur).
export function ciel(haut, bas, milieu = null) {
  const tex = texCanvas(4, 256, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h);
    d.addColorStop(0, haut);
    if (milieu) d.addColorStop(0.5, milieu);
    d.addColorStop(1, bas);
    g.fillStyle = d; g.fillRect(0, 0, w, h);
  });
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(400, 24, 16),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  m.renderOrder = -1;
  return m;
}

// Libère la mémoire graphique d'une scène (sauf les matériaux partagés).
export function nettoyer(obj) {
  obj.traverse((o) => {
    if (o.geometry && o.geometry !== geoOmbre && !o.geometry.userData.partage) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (partages.has(m) || m === matOmbre || m.userData.partage) continue;
        if (m.map) m.map.dispose();
        m.dispose();
      }
    }
  });
}
