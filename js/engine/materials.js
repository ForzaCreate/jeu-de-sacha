import * as THREE from 'three';
import { matiere } from './textures.js';

// Matériaux du jeu : couleurs vives de dessin animé, mais qui réagissent à la vraie lumière
// (soleil, reflets du ciel) et qui peuvent porter une matière (bois, brique, herbe…).

const cache = new Map();
const partages = new Set();
function garder(key, fabrique, unique) {
  if (unique) return fabrique();
  if (!cache.has(key)) { const m = fabrique(); cache.set(key, m); partages.add(m); }
  return cache.get(key);
}

// mat(0xff0000) ; mat(0xc77a10, { tex: 'enduit', relief: 0.8, roughness: 0.9 })
export function mat(color, opts = {}) {
  return garder('m' + color + JSON.stringify(opts), () => {
    const { tex, relief = 1, ...reste } = opts;
    const p = { color, roughness: 0.75, metalness: 0, ...reste };
    if (tex) { Object.assign(p, matiere(tex)); p.normalScale = new THREE.Vector2(relief, relief); }
    return new THREE.MeshStandardMaterial(p);
  });
}

// Matériau des personnages : comme mat(), avec un liseré de lumière sur les bords
// (c'est ce qui détache bien Gobo du décor, comme dans les grands jeux de plateforme).
const LISERE = `
  float lisere = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
  outgoingLight += (diffuseColor.rgb * 0.75 + 0.05) * lisere * (0.55 + 0.45 * normal.y);
  #include <opaque_fragment>`;
export function perso(color, opts = {}) {
  const { unique, tex, relief = 1, ...reste } = opts;
  return garder('p' + color + JSON.stringify(opts), () => {
    const p = { color, roughness: 0.5, metalness: 0, ...reste };
    if (tex) { Object.assign(p, matiere(tex)); p.normalScale = new THREE.Vector2(relief, relief); }
    const m = new THREE.MeshStandardMaterial(p);
    m.userData.texPartagee = !!tex;
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', LISERE); };
    m.customProgramCacheKey = () => 'lisere';
    return m;
  }, unique);
}

// Couleur pure, sans lumière. lueur > 1 = l'objet brille (halo lumineux).
export function basic(color, opts = {}) {
  return garder('b' + color + JSON.stringify(opts), () => {
    const { lueur = 1, ...reste } = opts;
    const m = new THREE.MeshBasicMaterial({ color, ...reste });
    m.color.multiplyScalar(lueur);
    return m;
  });
}

// Trait foncé autour des personnages (comme dans les dessins de Sacha), d'épaisseur régulière.
export function matContour(couleur, epaisseur) {
  return garder(`c${couleur}/${epaisseur}`, () => {
    const m = new THREE.MeshBasicMaterial({ color: couleur, side: THREE.BackSide });
    const e = epaisseur.toFixed(4);
    m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${e};`); };
    m.customProgramCacheKey = () => 'contour' + e;
    return m;
  });
}

// ---------------------------------------------------------------- VENT
// L'herbe, les fleurs et les feuilles bougent avec le vent, et l'herbe s'écarte devant Gobo.
export const vent = { temps: { value: 0 }, gobo: { value: new THREE.Vector3(0, -99, 0) } };
export function matVent(opts, souplesse = 'uv.y', ecarte = true) {
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true, ...opts });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTemps = vent.temps; s.uniforms.uGobo = vent.gobo;
    s.vertexShader = 'uniform float uTemps; uniform vec3 uGobo;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelMatrix * mvPosition;
      float souple = ${souplesse};
      float rafale = sin(mvPosition.x * 0.35 - uTemps * 1.7 + mvPosition.z * 0.22) * 0.5 + 0.5;
      float fremit = sin(uTemps * 4.3 + mvPosition.x * 2.1 + mvPosition.z * 1.7);
      mvPosition.xz += vec2(0.8, 0.3) * (rafale * 0.22 + fremit * 0.05) * souple;
      ${ecarte ? `vec3 loin = mvPosition.xyz - uGobo; float dg = length(loin.xz);
      float pousse = (1.0 - smoothstep(0.2, 1.1, dg)) * (1.0 - smoothstep(0.3, 1.2, abs(loin.y))) * souple;
      mvPosition.xz += loin.xz / max(dg, 0.05) * pousse * 0.45; mvPosition.y -= pousse * 0.2;` : ''}
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
    // les deux faces d'une feuille reçoivent la même lumière
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => 'vent' + souplesse + ecarte;
  return m;
}

// Raccourci pour créer un mesh positionné.
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}

// Texture dessinée sur un canvas (étiquettes, motifs…).
export function texCanvas(w, h, dessin) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Tache d'ombre toute douce sous les personnages : elle s'ajoute à la vraie ombre du soleil
// et montre exactement où Gobo va retomber.
const geoOmbre = new THREE.PlaneGeometry(2.6, 2.6);
geoOmbre.rotateX(-Math.PI / 2);
let matOmbre = null;
export function ombre(rayon = 0.6) {
  if (!matOmbre) {
    const map = texCanvas(128, 128, (g) => {
      const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      d.addColorStop(0, 'rgba(0,0,0,1)'); d.addColorStop(0.45, 'rgba(0,0,0,.72)'); d.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = d; g.fillRect(0, 0, 128, 128);
    });
    matOmbre = new THREE.MeshBasicMaterial({ map, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  const m = new THREE.Mesh(geoOmbre, matOmbre);
  m.scale.setScalar(rayon);
  m.position.y = 0.03;
  m.renderOrder = 1;
  return m;
}

// Libère la mémoire graphique d'une scène (sauf ce qui est partagé entre les niveaux).
export function nettoyer(obj) {
  obj.traverse((o) => {
    if (o.geometry && o.geometry !== geoOmbre && !o.geometry.userData.partage) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    if (o.isLight && o.shadow) o.shadow.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (partages.has(m) || m === matOmbre || m.userData.partage) continue;
        if (m.map && !m.userData.texPartagee) m.map.dispose();
        m.dispose();
      }
    }
  });
}
