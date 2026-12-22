import * as THREE from 'three';
import { mat, basic, matVent, texCanvas, vent } from '../engine/materials.js';
import { bloc, tour, tube, sculpter, recoudre, peindre, coller, Assemblage } from '../engine/formes.js';
import { alea, textureBruit, TUILE } from '../engine/textures.js';
import { GEOS as G } from './personnages.js';

const tmp = new THREE.Object3D();

// Place beaucoup de fois le même objet en un seul appel de dessin (rapide).
// Chaque point : { x, y, z, ry…, s, c } (c = couleur, facultative)
export function instances(geo, mat, liste, { ombre = false, recoit = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, liste.length);
  const c = new THREE.Color();
  liste.forEach((p, i) => {
    tmp.position.set(p.x, p.y || 0, p.z);
    tmp.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    if (p.s != null) tmp.scale.setScalar(p.s); else tmp.scale.set(p.sx || 1, p.sy || 1, p.sz || 1);
    tmp.updateMatrix();
    im.setMatrixAt(i, tmp.matrix);
    if (p.c != null) im.setColorAt(i, c.set(p.c));
  });
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  im.castShadow = ombre; im.receiveShadow = recoit;
  return im;
}

// Matériau avec la bonne taille de motif : posé sur une forme faite avec bloc(…, TUILE[tex]).
export const T = TUILE;

// ---------------------------------------------------------------- TERRAIN
// Un sol vallonné : hauteur(x, z), couleur peinte par teinte(x, z, couleur), relief fin par la matière.
export function terrain({ l, p, cx = 0, cz = 0, nx = 120, nz = 60, hauteur = () => 0, teinte = null, tex = 'herbe', couleur = 0xffffff, relief = 1 }) {
  const g = new THREE.PlaneGeometry(l, p, nx, nz);
  g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const a = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i);
    a.setY(i, hauteur(x, z)); uv.setXY(i, x / TUILE[tex], -z / TUILE[tex]);
  }
  g.computeVertexNormals();
  if (teinte) peindre(g, (v, c) => teinte(v.x, v.z, c));
  const m = new THREE.Mesh(g, mat(couleur, { tex, relief, roughness: 0.95, vertexColors: !!teinte }));
  m.receiveShadow = true;
  return m;
}

// Petit bruit doux pour varier hauteurs et couleurs (entre -1 et 1)
export const vague = (x, z) => (Math.sin(x * 0.31 + Math.sin(z * 0.23) * 1.7) + Math.sin(z * 0.37 + Math.sin(x * 0.19) * 2.1) + Math.sin((x + z) * 0.13)) / 3;

// ---------------------------------------------------------------- HERBE ET FLEURS
let geoTouffe = null, matHerbe = null;
function creerTouffe() {
  const r = alea(5), pos = [], nor = [], uv = [], col = [], idx = [];
  const bas = new THREE.Color(0.36, 0.42, 0.36), haut = new THREE.Color(1.15, 1.12, 0.95), c = new THREE.Color();
  for (let b = 0; b < 6; b++) {
    const a = r() * 6.28, d = r() * 0.13, h = 0.55 + r() * 0.45, w = 0.028 + r() * 0.018, pli = 0.1 + r() * 0.22;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, dir = r() * 6.28, dx = Math.cos(dir), dz = Math.sin(dir), k0 = pos.length / 3;
    [[0, 1], [0.45, 0.85], [1, 0]].forEach(([k, e]) => {
      const q = k * k * pli;
      for (const s of e ? [-1, 1] : [0]) {
        pos.push(x + dz * w * e * s + dx * q, h * k, z - dx * w * e * s + dz * q);
        nor.push(dx * 0.25, 1, dz * 0.25); uv.push(0.5, k * h); c.copy(bas).lerp(haut, k); col.push(c.r, c.g, c.b);
      }
    });
    idx.push(k0, k0 + 1, k0 + 2, k0 + 1, k0 + 3, k0 + 2, k0 + 2, k0 + 3, k0 + 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.userData.partage = true;
  return g;
}

// n touffes d'herbe qui bougent au vent. placer(r) renvoie {x, y, z} ou null ; couleur(x, z, c) donne la teinte.
export function herbe(n, placer, couleur, { taille = 0.42, graine = 11 } = {}) {
  if (!geoTouffe) { geoTouffe = creerTouffe(); matHerbe = matVent({}); matHerbe.userData.partage = true; }
  const r = alea(graine), l = [], c = new THREE.Color();
  for (let i = 0; i < n * 2 && l.length < n; i++) {
    const p = placer(r); if (!p) continue;
    const t = taille * (0.65 + r() * 0.7) * (p.t || 1);
    couleur(p.x, p.z, c); c.multiplyScalar(0.88 + r() * 0.26);
    l.push({ ...p, ry: r() * 6.28, sx: t * 1.25, sy: t, sz: t * 1.25, c: c.getHex() });
  }
  const m = instances(geoTouffe, matHerbe, l);
  m.userData.densite = l.length;
  return m;
}

let matFleur = null; const geosFleur = [];
export function fleurs(points, couleurs = [0xff5d8f, 0xffd93d, 0xffffff, 0xb36bff]) {
  if (!matFleur) {
    matFleur = matVent({}); matFleur.userData.partage = true;
    const tige = peindre(tube([[0, 0, 0], [0.02, 0.2, 0], [0, 0.4, 0.02]], 0.012, 5, 4), (v, c) => c.set(0x3c8a24));
    const feuille = peindre(new THREE.SphereGeometry(0.09, 6, 4).scale(1, 0.15, 0.4).rotateZ(0.5).translate(0.08, 0.12, 0), (v, c) => c.set(0x4da52e));
    for (const [n, long, larg, creux] of [[6, 0.105, 0.055, 0.25], [5, 0.09, 0.075, 0.55]]) {
      const l = [{ geo: tige }, { geo: feuille }];
      for (let i = 0; i < n; i++) l.push({ geo: peindre(new THREE.SphereGeometry(1, 7, 3).scale(long, 0.016, larg).translate(long, 0, 0).rotateZ(creux).rotateY(i / n * 6.283).rotateX(0.35).translate(0, 0.41, 0.02), (v, c) => c.setRGB(2, 2, 2)) });
      l.push({ geo: peindre(new THREE.SphereGeometry(0.045, 7, 4).scale(1, 0.7, 1).translate(0, 0.425, 0.03), (v, c) => c.setRGB(3, 3, 3)) });
      const f = coller(l), p = f.attributes.position; // plus c'est haut, plus ça bouge au vent
      for (let i = 0; i < p.count; i++) f.attributes.uv.setXY(i, 0.5, Math.max(0, p.getY(i)));
      geosFleur.push(f);
    }
    // les couleurs 2 et 3 sont des repères : pétale et cœur, remplacés selon la fleur
  }
  const g = new THREE.Group();
  couleurs.forEach((c, k) => {
    const geo = geosFleur[k % 2].clone(), a = geo.attributes.color, petale = new THREE.Color(c), coeur = new THREE.Color(c === 0xffd93d ? 0xb5651d : 0xffc21f);
    for (let i = 0; i < a.count; i++) { const v = a.getX(i); if (v > 2.5) a.setXYZ(i, coeur.r, coeur.g, coeur.b); else if (v > 1.5) a.setXYZ(i, petale.r, petale.g, petale.b); }
    const m = instances(geo, matFleur, points.filter((_, i) => i % couleurs.length === k));
    m.userData.densite = m.count; g.add(m);
  });
  return g;
}

// ---------------------------------------------------------------- ARBRES
let matFeuilles = null, geosArbre = null, matTronc = null;
function preparerArbres() {
  // un petit bouquet de feuilles dessiné sur une image transparente
  const map = texCanvas(256, 256, (g) => {
    const r = alea(8);
    for (let i = 0; i < 46; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 92, k = 0.72 + 0.28 * (i / 46);
      g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(a + (r() - 0.5) * 1.4);
      g.fillStyle = `rgb(${255 * k},${255 * k},${235 * k})`; g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(0, -19, 30, 0); g.quadraticCurveTo(0, 19, -26, 0); g.fill();
      g.strokeStyle = 'rgba(60,80,20,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-22, 0); g.lineTo(26, 0); g.stroke(); g.restore();
    }
  });
  matFeuilles = matVent({ map, alphaTest: 0.42 }, '0.45', false); matFeuilles.userData.partage = true;
  matTronc = mat(0x8a5c36, { tex: 'bois', relief: 2.4, roughness: 0.95 });
  geosArbre = [1, 2, 3].map((g) => {
    const r = alea(g * 77);
    const boules = [[0, 2.55, 0, 1.0]];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + r(), h = 2.0 + r() * 1.15; boules.push([Math.cos(a) * (0.62 + r() * 0.2), h, Math.sin(a) * (0.62 + r() * 0.2), 0.52 + r() * 0.2]); }
    boules.push([0.1, 3.3, 0, 0.6]);
    const l = [], o = new THREE.Object3D(), n = new THREE.Vector3();
    for (const [x, y, z, R] of boules) {
      // cœur sombre, puis des bouquets de feuilles tout autour
      const nb = Math.round(34 * R * R + 12);
      for (let i = 0; i < nb; i++) {
        const u = r() * 2 - 1, a = r() * 6.28, q = Math.sqrt(1 - u * u);
        n.set(q * Math.cos(a), u, q * Math.sin(a));
        o.position.set(x + n.x * R * 0.86, y + n.y * R * 0.86, z + n.z * R * 0.86);
        o.lookAt(o.position.x + n.x + (r() - 0.5) * 1.3, o.position.y + n.y + (r() - 0.5) * 1.3, o.position.z + n.z + (r() - 0.5) * 1.3);
        o.rotateZ(r() * 6.28); o.scale.setScalar(0.62 + r() * 0.3); o.updateMatrix();
        const p = new THREE.PlaneGeometry(1, 1).applyMatrix4(o.matrix), nn = p.attributes.normal, pp = p.attributes.position, col = [];
        for (let k = 0; k < 4; k++) {
          n.set(pp.getX(k) - x, pp.getY(k) - y, pp.getZ(k) - z).normalize().multiplyScalar(0.6);
          n.x += pp.getX(k) * 0.35; n.y += (pp.getY(k) - 2.4) * 0.35 + 0.15; n.z += pp.getZ(k) * 0.35; n.normalize(); nn.setXYZ(k, n.x, n.y, n.z);
          const prof = Math.hypot(pp.getX(k), (pp.getY(k) - 2.5) * 0.9, pp.getZ(k));
          const lum = THREE.MathUtils.clamp(0.36 + prof * 0.38 + (pp.getY(k) - 2.5) * 0.22, 0.3, 1.12); col.push(lum * 1.02, lum, lum * 0.85);
        }
        p.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); l.push({ geo: p });
      }
    }
    const feuilles = coller(l); feuilles.userData.partage = true;
    const tronc = coller([
      { geo: sculpter(new THREE.CylinderGeometry(0.13, 0.24, 2.1, 12, 8).translate(0, 1.0, 0), (v) => { const k = Math.max(0, 0.35 - v.y) * 1.2, a = Math.atan2(v.z, v.x); const e = 1 + k * (1 + 0.8 * Math.sin(a * 4)); v.x = v.x * e + Math.sin(v.y * 1.6) * 0.08; v.z *= e; }) },
      { geo: tube([[0.05, 1.2, 0], [0.35, 1.7, 0.1], [0.6, 2.2, 0.2]], 0.06, 6, 7) }, { geo: tube([[0.05, 1.4, 0], [-0.3, 1.85, -0.1], [-0.5, 2.3, -0.15]], 0.055, 6, 7) },
    ]); tronc.userData.partage = true;
    return { feuilles, tronc };
  });
}
// Arbres touffus : trois formes différentes, feuilles qui frémissent au vent.
export function arbres(points, teintes = [0x6cc644, 0x4fae3c, 0x8ad24a], graine = 3) {
  if (!geosArbre) preparerArbres();
  const g = new THREE.Group(), r = alea(graine);
  const pts = points.map((p) => ({ ry: r() * 6.28, c: teintes[(r() * teintes.length) | 0], ...p }));
  geosArbre.forEach((a, k) => {
    const l = pts.filter((_, i) => i % 3 === k); if (!l.length) return;
    g.add(instances(a.tronc, matTronc, l.map(({ c, ...p }) => p), { ombre: true }));
    g.add(instances(a.feuilles, matFeuilles, l, { ombre: true }));
  });
  return g;
}

// Buissons : le même feuillage, au ras du sol.
export function buissons(points, teintes = [0x5cb53a, 0x3f9a38], graine = 4) {
  if (!geosArbre) preparerArbres();
  const r = alea(graine);
  return instances(geosArbre[1].feuilles, matFeuilles, points.map((p) => { const s = p.s || 0.5; return { ...p, y: (p.y || 0) - 1.95 * s, ry: r() * 6.28, s, c: teintes[(r() * teintes.length) | 0] }; }), { ombre: true });
}

// ---------------------------------------------------------------- ROCHERS
let geosRocher = null;
export function rochers(points, couleur = 0xa9a49a, opts = {}) {
  if (!geosRocher) geosRocher = [1, 2, 3].map((k) => {
    const g = new THREE.IcosahedronGeometry(1, 5), r = alea(k * 13), plans = Array.from({ length: 13 }, () => [new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), 0.62 + r() * 0.26]);
    // rocher taillé : une boule coupée par plusieurs plans, puis légèrement bosselée
    sculpter(g, (v) => { for (const [n, d] of plans) { const q = v.dot(n) - d; if (q > 0) v.addScaledVector(n, -q * 0.93); } v.multiplyScalar(1 + 0.03 * Math.sin(v.x * 9 + k) * Math.sin(v.y * 8) * Math.sin(v.z * 7)); v.y *= 0.82; });
    const p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const h = Math.abs(n.getY(i)) > 0.65; uv.setXY(i, p.getX(i) * 0.3 + (h ? 0 : p.getZ(i) * 0.3), h ? p.getZ(i) * 0.3 : p.getY(i) * 0.3); }
    g.userData.partage = true; return g;
  });
  const g = new THREE.Group(), m = mat(couleur, { tex: 'roche', relief: 1.2, roughness: 0.92, ...opts });
  geosRocher.forEach((geo, k) => { const l = points.filter((_, i) => i % 3 === k); if (l.length) g.add(instances(geo, m, l, { ombre: true })); });
  return g;
}

// Un rocher ajusté à une boîte { x0, x1, y0, y1 } : on voit exactement où Gobo peut marcher.
export function pierre(b, { ry = 0, dessous = 0, profondeur = 2.9, couleur = 0xb4b6c4 } = {}) {
  const g = new THREE.Group();
  g.add(rochers([{ x: 0, y: 0, z: 0, s: 1, ry }], couleur));
  const boite = new THREE.Box3().setFromObject(g), t = boite.getSize(new THREE.Vector3());
  g.scale.set((b.x1 - b.x0) * 1.06 / t.x, (b.y1 - b.y0 + dessous) * 1.04 / t.y, profondeur / t.z);
  g.position.set((b.x0 + b.x1) / 2, b.y1 - boite.max.y * g.scale.y, 0);
  return g;
}

// Halo de lumière posé devant une torche ou une flamme : bien moins cher qu'une vraie lampe.
let imgHalo = null;
export function halo(couleur, taille, x, y, z, force = 0.55) {
  if (!imgHalo) imgHalo = texCanvas(128, 128, (g) => {
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.3, 'rgba(255,255,255,.4)'); d.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  });
  const mt = new THREE.MeshBasicMaterial({ map: imgHalo, color: couleur, transparent: true, opacity: force, blending: THREE.AdditiveBlending, depthWrite: false });
  mt.userData.texPartagee = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(taille, taille), mt);
  m.position.set(x, y, z);
  return m;
}

// ---------------------------------------------------------------- NUAGES EN 3D
export function nuages(n, rayon, hauteur, couleur = 0xffffff, graine = 6) {
  const r = alea(graine), l = [];
  const boule = recoudre(new THREE.IcosahedronGeometry(1, 3)); 
  const pieces = [[0, 0, 0, 1.5], [1.5, -0.15, 0.2, 1.1], [-1.6, -0.2, 0, 1.15], [0.7, 0.75, -0.1, 1.05], [-0.7, 0.6, 0.2, 0.9], [2.5, -0.45, 0, 0.7], [-2.6, -0.5, 0.1, 0.7], [0.2, -0.2, 0.8, 1.0]];
  const geo = coller(pieces.map(([x, y, z, s]) => ({ geo: boule, m: new THREE.Matrix4().makeScale(s, s * 0.8, s).setPosition(x, y, z) })));
  boule.dispose();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = rayon * (0.55 + r() * 0.45), s = 1.3 + r() * 1.9;
    l.push({ x: Math.cos(a) * d, y: hauteur + r() * 12, z: Math.sin(a) * d, ry: r() * 6, s });
  }
  return instances(geo, mat(couleur, { roughness: 1, emissive: couleur, emissiveIntensity: 0.28 }), l, { recoit: false });
}

// ---------------------------------------------------------------- FUMÉE (panache du volcan, vapeur)
export function panache({ n = 40, hauteur = 40, largeur = 8, couleurBas = 0xff7a30, couleurHaut = 0x3a2622, taille = 12, opacite = 0.55 }) {
  const g = new THREE.PlaneGeometry(1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.index = g.index; geo.attributes.position = g.attributes.position; geo.attributes.uv = g.attributes.uv; geo.instanceCount = n;
  const r = alea(9), h = new Float32Array(n * 3); for (let i = 0; i < n; i++) h.set([i / n, r(), r()], i * 3);
  geo.setAttribute('hasard', new THREE.InstancedBufferAttribute(h, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { temps: { value: 0 }, bruit: { value: textureBruit() }, bas: { value: new THREE.Color(couleurBas) }, haut: { value: new THREE.Color(couleurHaut) }, dim: { value: new THREE.Vector4(hauteur, largeur, taille, opacite) } },
    vertexShader: `attribute vec3 hasard; uniform float temps; uniform vec4 dim; varying vec2 vUv; varying float k; varying float h;
      void main() { k = fract(hasard.x + temps * 0.035); h = hasard.y; vUv = uv;
        vec3 c = vec3((hasard.y - 0.5) * dim.y * (0.4 + k * 1.6) + k * k * dim.x * 0.35, k * dim.x, (hasard.z - 0.5) * dim.y * (0.4 + k));
        float a = hasard.z * 6.28 + temps * 0.1 * (hasard.y - 0.5); vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * dim.z * (0.45 + k * 1.3);
        vec4 mv = modelViewMatrix * vec4(c, 1.0); mv.xy += q; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 vUv; varying float k; varying float h; uniform sampler2D bruit; uniform float temps; uniform vec3 bas, haut; uniform vec4 dim;
      void main() { float d = length(vUv - 0.5) * 2.0; float b = texture2D(bruit, vUv * 0.5 + h + temps * 0.01).r;
        float a = smoothstep(1.0, 0.25, d + (b - 0.5) * 0.9) * smoothstep(0.0, 0.08, k) * smoothstep(1.0, 0.55, k) * dim.w;
        gl_FragColor = vec4(mix(bas, haut, smoothstep(0.0, 0.3, k)) * (0.55 + b * 0.8), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 2;
  o.userData.avancer = (dt) => { m.uniforms.temps.value += dt; };
  o.userData.avancer(20);
  return o;
}

// ---------------------------------------------------------------- LAVE
// La lave coule vraiment : des croûtes sombres qui dérivent sur un feu très lumineux.
export function lave(geo, { echelle = 0.09, vitesse = 1, croute = 0.5, direction = [1, 0.35], brouillard = true, houle = 0 } = {}) {
  const m = new THREE.ShaderMaterial({
    fog: brouillard,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), temps: { value: 0 }, bruit: { value: textureBruit() }, e: { value: echelle }, cr: { value: croute }, houle: { value: houle }, dir: { value: new THREE.Vector2(...direction) } },
    vertexShader: `varying vec2 p; uniform float temps, houle;
      #include <fog_pars_vertex>
      void main() { p = uv; vec3 q = position; vec2 w = (modelMatrix * vec4(position, 1.0)).xz;
        // petites vagues : seulement en surface (y proche de 0)
        q.y += houle * clamp(1.0 + position.y, 0.0, 1.0) * (sin(w.x * 1.5 + w.y * 0.6 + temps * 1.6) + 0.6 * sin(w.x * 0.7 - w.y * 0.4 - temps * 1.1));
        vec4 mvPosition = modelViewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 p; uniform sampler2D bruit; uniform float temps, e, cr; uniform vec2 dir;
      #include <fog_pars_fragment>
      void main() {
        vec2 q = p * e, f = dir * temps * 0.012;
        vec2 t = vec2(texture2D(bruit, q * 0.7 + f * 0.6).r, texture2D(bruit, q * 0.7 - f.yx * 0.5 + 0.4).g) - 0.5;
        float a = texture2D(bruit, q + t * 0.35 - f).r, b = texture2D(bruit, q * 2.3 + t * 0.5 - f * 1.6).g;
        float n = a * 0.68 + b * 0.32;
        float veine = 1.0 - abs(texture2D(bruit, q * 1.4 + t * 0.4 - f).b * 2.0 - 1.0);
        float chaud = smoothstep(cr - 0.12, cr + 0.36, n) + pow(veine, 9.0) * 0.45;
        vec3 c = mix(vec3(0.035, 0.008, 0.006), vec3(0.75, 0.045, 0.004), smoothstep(0.0, 0.3, chaud));
        c = mix(c, vec3(1.25, 0.2, 0.008), smoothstep(0.25, 0.75, chaud));
        c = mix(c, vec3(1.9, 0.72, 0.03), smoothstep(0.8, 1.35, chaud));
        c *= 0.92 + 0.12 * sin(temps * 1.3 + a * 12.0);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const o = new THREE.Mesh(geo, m);
  o.userData.avancer = (dt) => { m.uniforms.temps.value += dt * vitesse; };
  return o;
}

// ---------------------------------------------------------------- LA MAISON DE GIGA
// La maison orange aux fenêtres bleues, avec son antenne, comme sur le dessin de Sacha.
export function maison() {
  const a = new Assemblage(), g = new THREE.Group();
  const orange = mat(0xe08a1c, { tex: 'enduit', relief: 1.6, roughness: 0.9 });
  const orangeF = mat(0xb5650f, { tex: 'enduit', relief: 1.2 });
  const pierre = mat(0xb9a894, { tex: 'roche', relief: 0.8 });
  const bord = mat(0x4a2c14, { tex: 'bois', relief: 1.5, roughness: 0.8 });
  const vitre = mat(0x8fd0ea, { roughness: 0.08, metalness: 0.25, emissive: 0x2a6f8a, emissiveIntensity: 0.35 });
  const bleu = mat(0x6fb0c8, { tex: 'bois', relief: 1, roughness: 0.55 });
  const metal = mat(0x4a4d55, { roughness: 0.35, metalness: 0.8 });
  const jardin = mat(0x9a5230, { tex: 'enduit' });

  a.ajouter(bloc(5, 8, 5, 0.12, T.enduit), orange, 0, 4, 0);
  a.ajouter(bloc(5.3, 0.9, 5.3, 0.1, T.roche * 0.5), pierre, 0, 0.35, 0);
  a.ajouter(bloc(5.16, 0.22, 5.16, 0.05, T.enduit), orangeF, 0, 3.5, 0);
  for (const x of [-2.45, 2.45]) for (const z of [-2.45, 2.45]) for (let y = 1; y < 7.8; y += 0.62) a.ajouter(bloc(y % 1.24 < 0.62 ? 0.5 : 0.36, 0.5, y % 1.24 < 0.62 ? 0.36 : 0.5, 0.05), orangeF, x, y + 0.2, z);
  // toit plat avec sa corniche et ses petites consoles
  a.ajouter(bloc(5.8, 0.28, 5.8, 0.08, T.bois), bord, 0, 8.1, 0);
  a.ajouter(bloc(5.5, 0.35, 5.5, 0.06, T.bois), bord, 0, 8.4, 0);
  for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) { a.ajouter(bloc(0.16, 0.3, 0.3, 0.04), bord, i * 0.5, 7.85, s * 2.62); a.ajouter(bloc(0.3, 0.3, 0.16, 0.04), bord, s * 2.62, 7.85, i * 0.5); }

  // Fenêtre : cadre, vitre, croisillons, appui, volets et jardinière. (sur la face avant, puis tournée)
  const fenetre = (cx, cy, cz, ry) => {
    const b = new THREE.Object3D(); b.position.set(cx, cy, cz); b.rotation.y = ry; b.updateMatrix();
    const v = new THREE.Vector3(), p = (geo, m, x, y, z, rz = 0) => { v.set(x, y, z).applyMatrix4(b.matrix); a.ajouter(geo, m, v.x, v.y, v.z, { ry, rz }); };
    p(bloc(1.3, 1.5, 0.08, 0), vitre, 0, 0, 0.02);
    for (const s of [-1, 1]) { p(bloc(0.14, 1.74, 0.2, 0.03, T.bois), bord, s * 0.7, 0, 0.06); p(bloc(1.5, 0.14, 0.2, 0.03, T.bois), bord, 0, s * 0.8, 0.06); }
    p(bloc(0.07, 1.5, 0.12, 0.02), bord, 0, 0, 0.06); p(bloc(1.3, 0.07, 0.12, 0.02), bord, 0, 0.12, 0.06);
    p(bloc(1.75, 0.12, 0.4, 0.04), bord, 0, -0.92, 0.14);
    for (const s of [-1, 1]) { p(bloc(0.52, 1.66, 0.09, 0.03, T.bois), bleu, s * 1.05, 0, 0.07); for (let i = -4; i <= 4; i++) p(bloc(0.4, 0.05, 0.05, 0.015), bleu, s * 1.05, i * 0.17, 0.13, 0); }
    p(bloc(1.4, 0.26, 0.3, 0.05), jardin, 0, -0.78, 0.3);
    return b.matrix.clone();
  };
  const cadres = [fenetre(-1.2, 6.1, 2.5, 0), fenetre(1.1, 4.95, 2.5, 0), fenetre(-1.0, 1.75, 2.5, 0), fenetre(-2.5, 6.1, 1.2, -Math.PI / 2), fenetre(-2.5, 5.2, -1.15, -Math.PI / 2)];

  // porte (double, bleue) côté gauche, face au chemin, avec marches, auvent et lanterne
  const porte = new THREE.Group();
  for (const s of [-1, 1]) {
    a.ajouter(bloc(0.12, 2.4, 0.88, 0.03, T.bois), bleu, -2.56, 1.45, s * 0.45);
    for (const [y, h] of [[2.05, 0.8], [0.95, 1.0]]) a.ajouter(bloc(0.05, h, 0.6, 0.02, T.bois), y > 2 ? vitre : bleu, -2.63, y, s * 0.45);
    a.ajouter(G.sphere, mat(0xffd060, { roughness: 0.2, metalness: 0.9 }), -2.7, 1.4, s * 0.12, { s: 0.06 });
    a.ajouter(bloc(0.26, 2.7, 0.18, 0.04, T.bois), bord, -2.56, 1.5, s * 1.0);
  }
  a.ajouter(bloc(0.26, 0.2, 2.2, 0.04, T.bois), bord, -2.56, 2.85, 0);
  a.ajouter(bloc(1.1, 0.12, 2.7, 0.05, T.bois), bord, -3.0, 3.15, 0, { rz: 0.22 });
  for (const s of [-1, 1]) a.ajouter(tube([[-2.5, 2.6, s * 1.15], [-3.0, 2.75, s * 1.15], [-3.35, 3.02, s * 1.15]], 0.045, 8, 6), metal);
  a.ajouter(bloc(1.0, 0.16, 2.6, 0.04, T.roche), pierre, -3.0, 0.16, 0); a.ajouter(bloc(1.5, 0.1, 3.1, 0.04, T.roche), pierre, -3.2, 0.05, 0);
  a.ajouter(bloc(0.16, 0.26, 0.16, 0.03), basic(0xffe0a0, { lueur: 1.8 }), -2.8, 2.35, 1.4); a.ajouter(G.cone, metal, -2.8, 2.56, 1.4, { s: [0.14, 0.14, 0.14] }); a.ajouter(bloc(0.2, 0.05, 0.05, 0.01), metal, -2.65, 2.6, 1.4);

  // antenne et cheminée
  a.ajouter(tour([[0.05, 0], [0.04, 2.3]], 10), metal, 0.8, 8.5, 0);
  a.ajouter(bloc(1.3, 0.05, 0.05, 0.02), metal, 0.8, 10.4, 0); for (const [x, h] of [[-0.6, 0.5], [-0.3, 0.42], [0, 0.36], [0.3, 0.3], [0.6, 0.24]]) a.ajouter(bloc(0.03, 0.03, h * 2, 0.01), metal, 0.8 + x, 10.42, 0);
  a.ajouter(bloc(0.8, 0.05, 0.05, 0.02), metal, 0.8, 9.85, 0);
  a.ajouter(bloc(0.8, 1.5, 0.8, 0.05, T.brique), mat(0xb5532f, { tex: 'brique' }), -1.4, 9.1, -1.2); a.ajouter(bloc(1, 0.2, 1, 0.05), orangeF, -1.4, 9.85, -1.2);
  g.add(a.finir());

  // fleurs aux fenêtres
  const r = alea(14), pts = [], v = new THREE.Vector3();
  for (const m of cadres) for (let i = 0; i < 9; i++) { v.set(-0.6 + i * 0.15, -0.72, 0.28 + r() * 0.1).applyMatrix4(m); pts.push({ x: v.x, y: v.y, z: v.z, s: 0.9 + r() * 0.3, ry: r() * 6 }); }
  g.add(fleurs(pts, [0xff4a6e, 0xffffff, 0xff8a3d]));
  g.userData.porte = porte;
  return g;
}

// ---------------------------------------------------------------- IMMEUBLES
// Façade détaillée : murs en brique ou enduit, vraies fenêtres en relief, corniches, escaliers de secours.
// Tout est ajouté dans l'assemblage a, pour que la rue entière se dessine en quelques coups.
export function immeuble(a, { x, z, l, h, p, mur, encadre, vitre, etages, travees, base = 0, corniche = true, volets = null, balcon = false, simple = false, detail = 0.05 }) {
  a.ajouter(bloc(l, h, p, detail, mur.userData.tuile || 3), mur, x, h / 2, z);
  const zf = z + p / 2, de = h - base, pas = de / etages, lp = (l - 0.8) / travees, lf = Math.min(1.25, lp * 0.56), hf = Math.min(1.75, pas * 0.58);
  for (let e = 0; e < etages; e++) for (let t = 0; t < travees; t++) {
    const fx = x - l / 2 + 0.4 + lp * (t + 0.5), fy = base + pas * (e + 0.52);
    a.ajouter(bloc(lf, hf, 0.06, 0), vitre[(e * 7 + t * 5 + Math.round(x)) % vitre.length < 0 ? 0 : Math.abs(e * 7 + t * 5 + Math.round(x)) % vitre.length], fx, fy, zf + 0.02);
    if (simple) { a.ajouter(bloc(lf + 0.3, 0.14, 0.24, 0), encadre, fx, fy - hf / 2 - 0.06, zf + 0.08); continue; }
    for (const s of [-1, 1]) a.ajouter(bloc(0.13, hf + 0.26, 0.17, 0.025), encadre, fx + s * (lf / 2 + 0.05), fy, zf + 0.06);
    a.ajouter(bloc(lf + 0.36, 0.2, 0.24, 0.03), encadre, fx, fy + hf / 2 + 0.1, zf + 0.08);
    a.ajouter(bloc(lf + 0.42, 0.13, 0.36, 0.03), encadre, fx, fy - hf / 2 - 0.06, zf + 0.12);
    a.ajouter(bloc(0.05, hf, 0.07, 0), encadre, fx, fy, zf + 0.06); a.ajouter(bloc(lf, 0.05, 0.07, 0), encadre, fx, fy + hf * 0.12, zf + 0.06);
    if (volets) for (const s of [-1, 1]) a.ajouter(bloc(lf * 0.42, hf + 0.1, 0.08, 0.025, 1), volets, fx + s * (lf / 2 + 0.13 + lf * 0.21), fy, zf + 0.05);
    if (balcon && (e + t) % 2 === 0) {
      a.ajouter(bloc(lf + 0.9, 0.12, 0.8, 0.03), encadre, fx, fy - hf / 2 - 0.12, zf + 0.42);
      for (let i = 0; i <= 8; i++) a.ajouter(bloc(0.035, 0.62, 0.035, 0), balcon, fx - lf / 2 - 0.4 + i * (lf + 0.8) / 8, fy - hf / 2 + 0.22, zf + 0.78);
      a.ajouter(bloc(lf + 0.9, 0.06, 0.07, 0.02), balcon, fx, fy - hf / 2 + 0.54, zf + 0.78);
    }
  }
  if (corniche) {
    a.ajouter(bloc(l + 0.5, 0.35, p + 0.5, 0.06), encadre, x, h - 0.1, z); a.ajouter(bloc(l + 0.2, 0.3, p + 0.2, 0.05), encadre, x, h - 0.6, z);
    if (!simple) for (let i = 0; i <= l / 0.6; i++) a.ajouter(bloc(0.2, 0.36, 0.28, 0.04), encadre, x - l / 2 + 0.2 + i * 0.6 * (l - 0.4) / (Math.floor(l / 0.6) * 0.6), h - 0.42, zf + 0.12);
  }
}

// Tableau accroché au mur (pour afficher les dessins de Sacha dans la maison).
export function tableau(url, l, h) {
  const g = new THREE.Group(), a = new Assemblage(), or = mat(0xd9a03a, { roughness: 0.32, metalness: 0.65 }), bois = mat(0x6b3d14, { tex: 'bois', roughness: 0.5 });
  a.ajouter(bloc(l + 0.2, h + 0.2, 0.08, 0.02), mat(0xfaf6ec), 0, 0, -0.05);
  for (const s of [-1, 1]) {
    a.ajouter(bloc(0.2, h + 0.55, 0.2, 0.05, T.bois), bois, s * (l / 2 + 0.17), 0, 0); a.ajouter(bloc(l + 0.55, 0.2, 0.2, 0.05, T.bois), bois, 0, s * (h / 2 + 0.17), 0);
    a.ajouter(bloc(0.05, h + 0.16, 0.12, 0.02), or, s * (l / 2 + 0.05), 0, 0.07); a.ajouter(bloc(l + 0.16, 0.05, 0.12, 0.02), or, 0, s * (h / 2 + 0.05), 0.07);
  }
  g.add(a.finir());
  // On dessine le dessin sur une feuille blanche (les dessins Scratch ont un fond transparent)
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / l);
  const g2 = c.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const img = new Image();
  img.onload = () => {
    const k = Math.min(c.width / img.width, c.height / img.height);
    g2.drawImage(img, (c.width - img.width * k) / 2, (c.height - img.height * k) / 2, img.width * k, img.height * k);
    tex.needsUpdate = true;
  };
  img.src = url;
  const toile = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  toile.position.z = 0.03; toile.receiveShadow = true; g.add(toile);
  return g;
}



// ---------------------------------------------------------------- PETITES BÊTES
// Papillons (près du sol) ou oiseaux (dans le ciel) : ils volent tout seuls, en un seul dessin.
export function volants(n, { zone = [30, 2, 12], centre = [0, 1.2, 0], taille = 0.2, couleurs = [0xffffff, 0xffd24a, 0x7ac8ff, 0xff8ac0], vitesse = 1, battement = 14, oiseau = false, graine = 21 } = {}) {
  const r = alea(graine), p = [], idx = [], geo = new THREE.InstancedBufferGeometry();
  for (const s of [-1, 1]) {
    const k = p.length / 3;
    if (oiseau) { p.push(0, 0, 0.22, 0, 0, -0.3, s * 0.55, 0, 0.12, s * 0.5, 0, -0.12, s * 1.15, 0, -0.16); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
    else { p.push(0, 0, 0.15, 0, 0, -0.1, s * 0.75, 0, 0.6, s * 0.95, 0, 0.15, s * 0.62, 0, -0.65, s * 0.15, 0, -0.5); idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 1, k + 4, k + 3, k + 1, k + 5, k + 4); }
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(idx); geo.instanceCount = n;
  const h = [], col = [], c = new THREE.Color();
  for (let i = 0; i < n; i++) { h.push(r(), r(), r(), r()); c.set(couleurs[(r() * couleurs.length) | 0]).toArray(col, i * 3); }
  geo.setAttribute('hasard', new THREE.InstancedBufferAttribute(new Float32Array(h), 4)); geo.setAttribute('teinte', new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { temps: vent.temps, zone: { value: new THREE.Vector3(...zone) }, reg: { value: new THREE.Vector3(taille, vitesse, battement) } },
    vertexShader: `attribute vec4 hasard; attribute vec3 teinte; uniform float temps; uniform vec3 zone, reg; varying vec3 c;
      vec3 ou(float t) { vec4 q = hasard * 6.283; return vec3(sin(t * (0.5 + hasard.x * 0.5) + q.x) * 0.5 + sin(t * 1.3 + q.w) * 0.08, sin(t * 1.9 + q.y) * 0.5, sin(t * (0.4 + hasard.y * 0.5) + q.z) * 0.5) * zone + (hasard.zwx - 0.5) * vec3(zone.x, zone.y * 0.4, zone.z) * 0.6; }
      void main() {
        float t = temps * 0.35 * reg.y; vec3 a = ou(t), dir = normalize(vec3(ou(t + 0.03) - a) * vec3(1.0, 0.25, 1.0) + vec3(0.0001));
        vec3 cote = normalize(cross(vec3(0.0, 1.0, 0.0), dir)), haut = cross(dir, cote);
        float aile = sin(temps * reg.z * (0.8 + hasard.w * 0.4) + hasard.x * 9.0) * ${oiseau ? '0.55' : '1.1'} + 0.25;
        vec3 v = position * reg.x * (0.75 + hasard.y * 0.5); float e = abs(v.x);
        c = teinte * (0.62 + 0.38 * smoothstep(-0.2, 1.0, abs(position.x)));
        vec3 w = a + cote * v.x * cos(aile) + haut * e * sin(aile) + dir * v.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `varying vec3 c; void main() { gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const o = new THREE.Mesh(geo, m); o.position.set(...centre); o.frustumCulled = false;
  return o;
}

// Bois et haies très loin sur les collines : de simples boules feuillues, sans ombre.
export function foretLointaine(points, teintes) {
  const g = sculpter(new THREE.IcosahedronGeometry(1, 3), (v) => { const k = 1 + 0.13 * Math.sin(v.x * 7 + v.y * 5) * Math.sin(v.z * 8 + v.y * 3); v.multiplyScalar(k); v.y *= 1.1; });
  peindre(g, (v, c) => c.setScalar(0.5 + 0.5 * THREE.MathUtils.smoothstep(v.y, -0.8, 0.9)));
  const r = alea(31);
  return instances(g, mat(0xffffff, { vertexColors: true, roughness: 1 }), points.map((p) => ({ ...p, ry: r() * 6, c: teintes[(r() * teintes.length) | 0] })), { recoit: false });
}

// Guirlande de fanions colorés entre deux points.
export function fanions(a, [x1, y1, z1], [x2, y2, z2], n, couleurs, creux = 0.7) {
  const pt = (k) => [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k - Math.sin(k * Math.PI) * creux, z1 + (z2 - z1) * k];
  a.ajouter(tube([0, 0.25, 0.5, 0.75, 1].map(pt), 0.014, 20, 4), mat(0xf4efe4));
  for (let i = 0; i < n; i++) {
    const [x, y, z] = pt((i + 0.5) / n), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.42, 0.04], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 0], 2)); g.computeVertexNormals();
    a.ajouter(g, mat(couleurs[i % couleurs.length], { tex: 'tissu', side: THREE.DoubleSide }), x, y, z, { ry: -Math.atan2(z2 - z1, x2 - x1), rx: Math.sin(i * 2.3) * 0.25 });
  }
}
