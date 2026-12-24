import * as THREE from 'three';
import { basic, mat, texCanvas, vent } from '../engine/materials.js';
import { Assemblage, bloc, coller, peindre, sculpter, tour, tube } from '../engine/formes.js';
import { alea, textureBruit } from '../engine/textures.js';
import { instances, T } from './decor.js';

// Tous les petits détails qui rendent un décor vivant : terre qui tombe, poussière dans l'air, vraies flammes,
// cristaux, champignons, toiles d'araignée, tonneaux, bannières, meubles de bureau…
// Ce qui bouge est calculé par la carte graphique : ça ne ralentit presque pas le jeu.

const SORTIE = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

// Une forme répétée n fois, avec 4 nombres au hasard pour chacune.
function semer(geo, n, graine) {
  const g = new THREE.InstancedBufferGeometry(), r = alea(graine), h = new Float32Array(n * 4);
  g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  for (let i = 0; i < h.length; i++) h[i] = r();
  g.setAttribute('hasard', new THREE.InstancedBufferAttribute(h, 4)); g.instanceCount = n;
  return g;
}

// ---------------------------------------------------------------- CE QUI FLOTTE DANS L'AIR
// Poussières, pollen, braises, lucioles : zone = [largeur, hauteur, profondeur], vitesse en mètres par seconde.
export function flottants(n, { zone = [30, 8, 12], centre = [0, 4, 0], taille = 0.05, couleurs = [0xffffff], vitesse = [0.15, 0.06, 0], danse = 0.4, scintille = 0.4, force = 1, graine = 41 } = {}) {
  const c = couleurs.map((x) => new THREE.Color(x));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { temps: vent.temps, zone: { value: new THREE.Vector3(...zone) }, vit: { value: new THREE.Vector3(...vitesse) }, reg: { value: new THREE.Vector4(taille, danse, scintille, force) }, c1: { value: c[0] }, c2: { value: c[1] || c[0] } },
    vertexShader: `attribute vec4 hasard; uniform float temps; uniform vec3 zone, vit, c1, c2; uniform vec4 reg; varying vec2 p; varying vec4 c;
      void main() {
        vec3 q = fract(hasard.xyz + vit * (0.6 + hasard.w * 0.8) * temps / zone), bord = smoothstep(0.0, 0.12, q) * smoothstep(1.0, 0.88, q);
        vec3 a = (q - 0.5) * zone + reg.y * vec3(sin(temps * 0.7 + hasard.w * 40.0), sin(temps * 0.9 + hasard.x * 40.0) * 0.6, cos(temps * 0.6 + hasard.y * 40.0));
        p = uv * 2.0 - 1.0;
        c = vec4(mix(c1, c2, hasard.w), bord.x * bord.y * bord.z * reg.w * (1.0 - reg.z + reg.z * sin(temps * (1.5 + hasard.x * 3.0) + hasard.z * 40.0)));
        vec4 mv = modelViewMatrix * vec4(a, 1.0); mv.xy += position.xy * reg.x * (0.5 + hasard.w); gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying vec2 p; varying vec4 c; void main() { float d = 1.0 - min(1.0, length(p)); gl_FragColor = vec4(c.rgb, max(0.0, c.a) * d * d * (1.0 + d * 1.5)); ${SORTIE} }`,
  });
  const o = new THREE.Mesh(semer(new THREE.PlaneGeometry(2, 2), n, graine), m);
  o.position.set(...centre); o.frustumCulled = false; o.renderOrder = 4;
  return o;
}

// ---------------------------------------------------------------- CE QUI TOMBE
// Petits bouts de terre (ou feuilles) qui tombent, rebondissent, restent un peu par terre, puis recommencent ailleurs.
// haut = d'où ils tombent, sol = où ils s'arrêtent. planent = ils descendent en se balançant, comme des feuilles.
export function chutes(n, { zone = [30, 4], centre = [0, 0], haut = 8, sol = 0, taille = 0.09, couleurs = [0x8a7468, 0x5e4c48], planent = false, attente = 5, graine = 51 } = {}) {
  const geo = planent ? new THREE.SphereGeometry(1, 7, 4).scale(1, 0.1, 0.55) : sculpter(new THREE.DodecahedronGeometry(1, 0), (v) => { v.multiplyScalar(0.8 + 0.3 * Math.sin(v.x * 9 + v.y * 5)); });
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: !planent });
  const c = couleurs.map((x) => new THREE.Color(x));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { temps: vent.temps, zc: { value: new THREE.Vector4(...zone, ...centre) }, hs: { value: new THREE.Vector4(haut, sol, taille, attente) }, c1: { value: c[0] }, c2: { value: c[1] || c[0] } });
    s.vertexShader = `attribute vec4 hasard; uniform float temps; uniform vec4 zc, hs; uniform vec3 c1, c2; varying vec3 cBout;
      mat3 tourne(vec3 a) { vec3 s = sin(a), c = cos(a); return mat3(c.y, 0.0, -s.y, 0.0, 1.0, 0.0, s.y, 0.0, c.y) * mat3(1.0, 0.0, 0.0, 0.0, c.x, s.x, 0.0, -s.x, c.x) * mat3(c.z, s.z, 0.0, -s.z, c.z, 0.0, 0.0, 0.0, 1.0); }
      ` + s.vertexShader.replace('#include <beginnormal_vertex>', `
      float h = hs.x - hs.y, cycle = ${planent ? 'h / 0.9' : '1.6'} + hs.w * (0.6 + hasard.y), tours = temps / cycle + hasard.z, t = fract(tours) * cycle;
      vec2 ou = fract(hasard.xw + floor(tours) * vec2(0.618, 0.414));          // un autre endroit à chaque fois
      ${planent ? `float tb = h / (0.8 + hasard.y * 0.4), k = min(1.0, t / tb), y = h * (1.0 - k);
      vec3 pos = vec3((ou - 0.5) * zc.xy + vec2(sin(t * 1.9 + hasard.x * 9.0), cos(t * 1.4)) * 0.5 * (1.0 - k * k), 0.0).xzy; float an = min(t, tb);
      mat3 R = tourne(vec3(sin(an * 2.3) * 0.7 * (1.0 - k), hasard.x * 6.0 + an, cos(an * 1.9) * 0.6 * (1.0 - k)));` : `float tb = sqrt(2.0 * h / 13.0), u = max(0.0, t - tb), y = t < tb ? h - 6.5 * t * t : max(0.0, (1.6 + hasard.y) * u - 6.5 * u * u);
      vec3 pos = vec3((ou - 0.5) * zc.xy + (hasard.yz - 0.5) * min(u, 0.35) * 2.0, 0.0).xzy; float an = min(t, tb + 0.35) * 7.0;
      mat3 R = tourne(vec3(an * (hasard.x - 0.3), hasard.y * 6.0, an * (hasard.w - 0.5) * 2.0));`}
      pos += vec3(zc.z, hs.y + y, zc.w);
      float gros = hs.z * (0.35 + hasard.w * hasard.w) * smoothstep(0.0, 0.12, t) * smoothstep(cycle, cycle - 0.7, t);
      cBout = mix(c1, c2, hasard.x);
      #include <beginnormal_vertex>
      objectNormal = R * objectNormal;`).replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed = R * transformed * gros + pos;');
    s.fragmentShader = 'varying vec3 cBout;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= cBout;');
  };
  m.customProgramCacheKey = () => 'chutes' + planent;
  const o = new THREE.Mesh(semer(geo, n, graine), m);
  o.frustumCulled = false; o.receiveShadow = true;
  return o;
}

// ---------------------------------------------------------------- FLAMMES
// De vraies flammes qui dansent (torches, lanternes). points = [x, y, z, taille]
export function flammes(points) {
  const g = semer(new THREE.PlaneGeometry(1, 2).translate(0, 0.75, 0), points.length, 61);
  g.setAttribute('lieu', new THREE.InstancedBufferAttribute(new Float32Array(points.flat()), 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { temps: vent.temps, bruit: { value: textureBruit() } },
    vertexShader: `attribute vec4 lieu, hasard; varying vec2 p; varying float h;
      void main() { p = uv; h = hasard.x; vec4 a = modelMatrix * vec4(lieu.xyz, 1.0); vec2 v = normalize(cameraPosition.xz - a.xz);
        a.xyz += (vec3(v.y, 0.0, -v.x) * position.x + vec3(0.0, position.y, 0.0)) * lieu.w; gl_Position = projectionMatrix * viewMatrix * a; }`,
    fragmentShader: `varying vec2 p; varying float h; uniform sampler2D bruit; uniform float temps;
      void main() {
        float t = temps * (1.0 + h * 0.2) + h * 9.0, n = texture2D(bruit, vec2(p.x * 0.35 + h, p.y * 0.3 - t * 0.55)).g, f = texture2D(bruit, vec2(p.x * 0.6 - h, p.y * 0.5 - t * 0.9)).a;
        float x = (p.x - 0.5) * 2.0 + (n - 0.5) * 1.1 * p.y + sin(t * 5.0 + p.y * 4.0) * 0.09 * p.y;
        float large = 0.62 * sqrt(smoothstep(0.0, 0.16, p.y)) * pow(1.0 - p.y, 0.75), d = 1.0 - abs(x) / max(large, 0.001);
        float feu = smoothstep(0.0, 0.55, d - (f - 0.35) * 0.9 * p.y), coeur = smoothstep(0.35, 0.95, d) * smoothstep(0.75, 0.05, p.y);
        vec3 c = mix(vec3(1.3, 0.16, 0.01), vec3(1.9, 0.72, 0.08), feu); c = mix(c, vec3(2.2, 1.7, 0.75), coeur);
        gl_FragColor = vec4(c, feu * smoothstep(1.0, 0.6, p.y)); ${SORTIE} }`,
  });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4;
  return o;
}

// ---------------------------------------------------------------- RAYONS DE LUMIÈRE
// Un faisceau de soleil : liste = [{ x, y, z, l, h, incline, force }]
let imgRayon = null;
export function rayons(liste, couleur = 0xfff0c0) {
  if (!imgRayon) imgRayon = texCanvas(128, 256, (g, w, h) => {
    const im = g.createImageData(w, h), r = alea(71), traits = Array.from({ length: w }, () => 0.7 + r() * 0.3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / (w - 1), v = y / (h - 1), k = Math.sin(u * Math.PI) ** 1.6 * Math.min(1, v * 9) * (1 - v) ** 1.2 * traits[x >> 2] * 255, i = (y * w + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = k;
    }
    g.putImageData(im, 0, 0);
  });
  const o = new THREE.Group();
  for (const { x, y, z, l = 2, h = 9, incline = 0.4, force = 0.2 } of liste) {
    const m = new THREE.MeshBasicMaterial({ map: imgRayon, color: couleur, transparent: true, opacity: force, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    m.userData.texPartagee = true;
    const q = new THREE.Mesh(sculpter(new THREE.PlaneGeometry(l, h, 1, 1), (v) => { if (v.y < 0) v.x *= 1.7; }), m);
    q.position.set(x, y, z); q.rotation.z = incline; q.renderOrder = 3; o.add(q);
  }
  return o;
}

// ---------------------------------------------------------------- CAILLOUX, CRISTAUX, CHAMPIGNONS
export function gravats(points, couleurs = [0x9a8a82, 0x776a68, 0xb3a59a]) {
  const g = sculpter(new THREE.DodecahedronGeometry(1, 1), (v) => { v.multiplyScalar(0.86 + 0.16 * Math.sin(v.x * 5 + v.z * 4) * Math.cos(v.y * 6)); v.y *= 0.7; });
  const r = alea(81), m = instances(g, mat(0xffffff, { roughness: 0.95, flatShading: true }), points.map((p) => ({ rx: r() * 6, ry: r() * 6, c: couleurs[(r() * couleurs.length) | 0], ...p })));
  m.userData.densite = points.length;
  return m;
}

// De vrais cristaux de roche : chaque pointe est taillée de travers, avec des voiles et des fêlures à l'intérieur
// (on les voit bouger en profondeur quand la caméra avance), des bords clairs et des facettes qui scintillent.
function pointe(r, q, h, m) {
  const n = 6, bas = [], epaule = [], P = [], C = [], alea1 = r(), som = [(r() - 0.5) * q * 0.7, h, (r() - 0.5) * q * 0.7], a0 = r() * 6;
  for (let i = 0; i < n; i++) {
    const a = a0 + i * Math.PI / 3 + (r() - 0.5) * 0.35, k = q * (0.8 + r() * 0.35), x = Math.cos(a) * k, z = Math.sin(a) * k;
    bas.push([x * 0.85, -0.12, z * 0.85]); epaule.push([x, h - q * (1.1 + r() * 1.1), z]);
  }
  const tri = (...t) => { for (const v of t) { P.push(...v); C.push(Math.max(0, v[1] / h), alea1, r()); } };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(bas[i], epaule[i], bas[j]); tri(bas[j], epaule[i], epaule[j]); tri(epaule[i], som, epaule[j]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeVertexNormals();
  return { geo: g, m };
}
function grappe(graine) {
  const r = alea(graine), l = [], e = new THREE.Euler(), n = 9 + ((r() * 4) | 0);
  for (let i = 0; i < n + 16; i++) {
    const petit = i >= n, a = i * 2.4 + r(), d = i ? (petit ? 0.16 + r() * 0.26 : 0.1 + r() * 0.24) : 0, penche = i ? d * (1.1 + r() * 0.9) : 0.06;
    const m = new THREE.Matrix4().makeRotationFromEuler(e.set(Math.cos(a) * penche, 0, -Math.sin(a) * penche)); m.setPosition(Math.sin(a) * d, 0, Math.cos(a) * d);
    l.push(pointe(r, petit ? 0.025 + r() * 0.04 : i ? 0.06 + r() * 0.075 : 0.15, petit ? 0.12 + r() * 0.2 : i ? 0.4 + r() * 0.75 : 1.4, m));
  }
  return coller(l);
}
function matiereCristal(couleur, lueur) {
  const m = new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.07, metalness: 0, envMapIntensity: 1.6, flatShading: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.temps = vent.temps; s.uniforms.lueur = { value: lueur };
    s.vertexShader = `attribute vec3 color; varying vec3 vInfo, vMonde;\n` + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vInfo = color; vMonde = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`);
    s.fragmentShader = `uniform float temps, lueur; varying vec3 vInfo, vMonde;
      float hz(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float voile(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hz(i), hz(i + vec3(1, 0, 0)), f.x), mix(hz(i + vec3(0, 1, 0)), hz(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hz(i + vec3(0, 0, 1)), hz(i + vec3(1, 0, 1)), f.x), mix(hz(i + vec3(0, 1, 1)), hz(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      ` + s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 nM = inverseTransformDirection(normal, viewMatrix), vue = normalize(vMonde - cameraPosition), dedans = refract(vue, nM, 0.65);
      float brume = 0.0, felure = 0.0;
      for (int i = 1; i < 4; i++) { // trois couches de plus en plus profondes
        vec3 q = (vMonde + dedans * float(i) * 0.07) * vec3(7.0, 3.6, 7.0) + vInfo.y * 17.0; float b = voile(q);
        brume += b * b * 0.4; felure += smoothstep(0.035, 0.0, abs(voile(q * 1.9 + 5.0) - 0.5)) * (1.1 - float(i) * 0.25);
      }
      float bord = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5), haut = vInfo.x;
      vec3 base = diffuse, clair = mix(base, vec3(1.0), 0.5);
      vec3 coeur = base * (0.05 + 0.3 * haut) + base * brume * (0.35 + 0.9 * haut) + clair * (felure * 0.24 + bord * 0.5);
      float strie = 0.96 + 0.04 * sin(vMonde.y * 46.0 + vInfo.y * 40.0);      // les fines rayures de croissance
      float eclat = pow(max(0.0, sin(temps * (0.7 + vInfo.y) + hz(floor(nM * 5.0 + 0.37) + vInfo.y * 90.0) * 6.28 + dot(cameraPosition.xy, vec2(0.9)))), 26.0);
      outgoingLight = outgoingLight * mix(0.25, 0.6, haut) * strie + coeur * lueur * strie + clair * eclat * 1.3 * haut;
      outgoingLight *= mix(0.3, 1.0, smoothstep(0.0, 0.22, haut));              // le pied se perd dans la roche
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'cristal';
  return m;
}
let imgLueur = null;
const lueurDouce = () => imgLueur ??= texCanvas(64, 64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.35, 'rgba(255,255,255,.32)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });

// Des grappes de cristaux de roche, avec leur lumière sur la pierre et des étincelles en étoile au bout des pointes.
// points = [{ x, y, z, s, rx, rz, ry }]
export function cristaux(points, couleur = 0x7a5aff, { lueur = 1, graine = 91, force = 0.3 } = {}) {
  const o = new THREE.Group(), matiere = matiereCristal(couleur, lueur), formes = 3, clair = new THREE.Color(couleur).lerp(new THREE.Color(0xffffff), 0.55);
  for (let k = 0; k < formes; k++) {
    const l = points.filter((_, i) => i % formes === k); if (!l.length) continue;
    const m = instances(grappe(graine + k * 7), matiere, l, { ombre: true }); o.add(m);
  }
  const mt = new THREE.MeshBasicMaterial({ map: lueurDouce(), color: couleur, transparent: true, opacity: force, blending: THREE.AdditiveBlending, depthWrite: false }); mt.userData.texPartagee = true;
  o.add(instances(new THREE.PlaneGeometry(1, 1), mt, points.map((p) => ({ x: p.x, y: p.y + (p.rx > 2 ? -0.5 : 0.45) * p.s, z: p.z + 0.35 * p.s, s: p.s * 3.4 })), { recoit: false }));
  // les étincelles : une étoile à quatre branches qui s'allume un court instant
  const g = semer(new THREE.PlaneGeometry(2, 2), points.length * 2, graine + 3), lieu = new Float32Array(points.length * 8), v = new THREE.Vector3(), e = new THREE.Euler(), r = alea(graine + 4);
  for (let i = 0; i < points.length * 2; i++) { const p = points[i >> 1]; v.set((r() - 0.5) * 0.5, i % 2 ? 0.5 + r() * 0.5 : 1.36, (r() - 0.5) * 0.3 + 0.12).multiplyScalar(p.s).applyEuler(e.set(p.rx || 0, p.ry || 0, p.rz || 0)); lieu.set([p.x + v.x, p.y + v.y, p.z + v.z + 0.06, p.s], i * 4); }
  g.setAttribute('lieu', new THREE.InstancedBufferAttribute(lieu, 4));
  const et = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { temps: vent.temps, c: { value: clair } },
    vertexShader: `attribute vec4 hasard, lieu; uniform float temps; varying vec2 p; varying float f;
      void main() { p = position.xy; f = pow(max(0.0, sin(temps * (0.8 + hasard.x * 0.9) + hasard.y * 6.28)), 14.0);
        vec4 mv = modelViewMatrix * vec4(lieu.xyz, 1.0); mv.xy += position.xy * (0.16 + 0.3 * lieu.w) * (0.4 + 0.6 * f); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 c; varying vec2 p; varying float f; void main() { vec2 a = abs(p); float b = max(0.0, 1.0 - length(p)), k = b * b * (0.018 / (a.x * a.y * 6.0 + 0.012)) + pow(b, 9.0) * 1.5; gl_FragColor = vec4(c * 1.6, min(1.0, k) * f); ${SORTIE} }`,
  }));
  et.frustumCulled = false; et.renderOrder = 5; o.add(et);
  return o;
}

// Champignons : chapeau à pois. lueur > 0 = ils brillent dans le noir.
export function champignons(points, couleur = 0xe2402f, lueur = 0) {
  const pied = tour([[0.0001, 0], [0.09, 0], [0.075, 0.1], [0.06, 0.3], [0.07, 0.36]], 12), tete = tour([[0.07, 0.34], [0.2, 0.3], [0.27, 0.33], [0.25, 0.43], [0.15, 0.54], [0.0001, 0.58]], 20);
  const c1 = new THREE.Color(couleur), clair = new THREE.Color(0xfff2dc), l = [{ geo: peindre(pied, (v, c) => c.copy(clair).multiplyScalar(0.55 + v.y)) }, { geo: peindre(tete, (v, c) => c.copy(v.y < 0.325 ? clair : c1).multiplyScalar(0.8 + v.y * 0.5)) }];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i ? 0.09 + (i % 3) * 0.055 : 0; l.push({ geo: peindre(new THREE.SphereGeometry(0.032 - k * 0.05, 7, 5).scale(1, 0.5, 1).translate(Math.cos(a) * k, 0.575 - k * k * 3.1, Math.sin(a) * k), (v, c) => c.copy(clair)) }); }
  return instances(coller(l), mat(0xffffff, { vertexColors: true, roughness: 0.55, emissive: lueur ? couleur : 0x000000, emissiveIntensity: lueur }), points, { ombre: true });
}

// ---------------------------------------------------------------- PLAFOND : RACINES, LIANES, CHAÎNES, TOILES
export function racines(a, points, matiere = mat(0x6b4a34, { tex: 'bois', relief: 1.5, roughness: 1 }), graine = 95) {
  const r = alea(graine);
  for (const [x, y, z, l] of points) for (let k = 0; k < 3; k++) {
    const p = [], d = (r() - 0.5) * 0.9, L = l * (0.5 + r() * 0.6);
    for (let i = 0; i <= 5; i++) p.push([x + k * 0.13 + d * i / 5 + Math.sin(i * 1.7 + k * 2 + x) * 0.12, y - L * i / 5, z + Math.cos(i * 1.3 + k) * 0.1]);
    a.ajouter(tube(p, 0.05 - k * 0.012, 14, 6), matiere);
  }
}

export function lierre(points, couleurs = [0x3f8a3a, 0x5aa648, 0x2f6e36], graine = 96) { // [x, y, z, longueur] : tombe le long d'un mur
  const r = alea(graine), l = [];
  for (const [x, y, z, L] of points) for (let b = 0; b < 4; b++) {
    const q = L * (0.45 + r() * 0.6), dx = (r() - 0.5) * 1.3;
    for (let i = 0; i < q * 7; i++) { const k = i / 7; l.push({ x: x + dx + Math.sin(k * 2.3 + b * 2) * 0.22 + (r() - 0.5) * 0.24, y: y - k, z: z + r() * 0.12, rx: 0.5 + r() * 0.7, ry: (r() - 0.5) * 1.2, rz: r() * 6, s: 0.1 + r() * 0.09, c: couleurs[(r() * couleurs.length) | 0] }); }
  }
  const f = sculpter(new THREE.CircleGeometry(1, 8), (v) => { const a = Math.atan2(v.x, v.y); v.multiplyScalar(0.75 + 0.3 * Math.abs(Math.cos(a * 1.5))); v.z = -Math.abs(v.x) * 0.35; });
  const m = instances(f, mat(0xffffff, { roughness: 0.75, side: THREE.DoubleSide }), l, { ombre: true }); m.userData.densite = l.length;
  return m;
}

export function chaine(a, x, y, z, n, matiere = mat(0x767b8c, { metalness: 0.75, roughness: 0.4 }), taille = 0.13) {
  for (let i = 0; i < n; i++) a.ajouter(new THREE.TorusGeometry(taille, taille * 0.26, 7, 14).scale(0.72, 1.15, 1), matiere, x, y - i * taille * 1.75, z, { ry: i % 2 ? Math.PI / 2 : 0 });
}

let imgToile = null;
export function toiles(liste) { // [x, y, z, taille, rz] : la pointe du coin est en haut à gauche quand rz = 0
  if (!imgToile) imgToile = texCanvas(256, 256, (g) => {
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.6; const n = 7, R = (i) => 238 - (i % 2) * 40;
    for (let i = 0; i < n; i++) { const a = i / (n - 1) * Math.PI / 2; g.beginPath(); g.moveTo(3, 3); g.lineTo(3 + Math.cos(a) * R(i), 3 + Math.sin(a) * R(i)); g.stroke(); }
    g.lineWidth = 1.1;
    for (let k = 1; k < 9; k++) for (let i = 0; i < n - 1; i++) {
      const p = [i, i + 1].map((q) => { const a = q / (n - 1) * Math.PI / 2, d = R(q) * k / 9; return [3 + Math.cos(a) * d, 3 + Math.sin(a) * d]; }), m = [0, 1].map((c) => (p[0][c] + p[1][c]) / 2 * 0.9);
      g.beginPath(); g.moveTo(...p[0]); g.quadraticCurveTo(...m, ...p[1]); g.stroke();
    }
  });
  const m = new THREE.MeshBasicMaterial({ map: imgToile, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }); m.userData.texPartagee = true;
  return instances(new THREE.PlaneGeometry(1, 1).translate(0.5, -0.5, 0), m, liste.map(([x, y, z, s, rz = 0, ry = 0]) => ({ x, y, z, s, rz, ry })), { recoit: false });
}

// ---------------------------------------------------------------- SOUTERRAIN ET CHÂTEAU
const bois = () => mat(0x8a5a30, { tex: 'bois', relief: 1.5 }), fer = () => mat(0x5d6272, { metalness: 0.7, roughness: 0.42 });

export function tonneau(a, x, y, z, { s = 1, couche = false, ry = 0 } = {}) {
  const o = { ry, rz: couche ? Math.PI / 2 : 0, s }, dy = couche ? 0.5 * s : 0, dx = couche ? 0.65 * s : 0;
  a.ajouter(tour([[0.0001, 0], [0.4, 0], [0.44, 0.02], [0.52, 0.42], [0.535, 0.65], [0.52, 0.88], [0.44, 1.28], [0.4, 1.3], [0.38, 1.24], [0.0001, 1.24]], 22), bois(), x + dx, y + dy, z, o);
  for (const [h, q] of [[0.16, 0.475], [0.42, 0.527], [0.88, 0.527], [1.14, 0.475]]) a.ajouter(new THREE.CylinderGeometry(q, q, 0.07, 22, 1, true).translate(0, h, 0), fer(), x + dx, y + dy, z, o);
}

export function caisse(a, x, y, z, t = 1, ry = 0) {
  const b = mat(0xb07a45, { tex: 'bois', relief: 1.4 }), f = bois(), c = Math.cos(ry), s = Math.sin(ry);
  a.ajouter(bloc(t * 0.94, t * 0.94, t * 0.94, 0.02, T.bois), b, x, y + t / 2, z, { ry });
  const pose = (g, u, v, w, o = {}) => a.ajouter(g, f, x + u * c + w * s, y + v, z - u * s + w * c, { ry, ...o });
  for (const i of [-1, 1]) for (const k of [-1, 1]) {
    pose(bloc(t * 0.13, t, t * 0.13, 0.02, T.bois), i * t * 0.45, t / 2, k * t * 0.45);
    pose(bloc(t, t * 0.13, t * 0.13, 0.02, T.bois), 0, t / 2 + i * t * 0.44, k * t * 0.45); pose(bloc(t * 0.13, t * 0.13, t, 0.02, T.bois), k * t * 0.45, t / 2 + i * t * 0.44, 0);
  }
}

// Une colonne de pierre avec son socle et son chapiteau
export function colonne(a, x, z, h, matiere, rayon = 0.75) {
  const R = rayon;
  a.ajouter(bloc(R * 2.7, 0.45, R * 2.7, 0.08, T.roche), matiere, x, 0.22, z);
  a.ajouter(tour([[R * 1.25, 0.45], [R * 1.28, 0.6], [R * 1.05, 0.75], [R, 0.9], [R * 0.95, h - 1.2], [R * 1.02, h - 1.1], [R * 1.02, h - 1], [R * 0.95, h - 0.95], [R * 1.35, h - 0.4]], 28), matiere, x, 0, z);
  a.ajouter(bloc(R * 2.9, 0.45, R * 2.9, 0.08, T.roche), matiere, x, h - 0.2, z);
}

// Bannière de tissu avec un dessin : une flamme, comme Gobo
export function banniere(a, x, y, z, couleur, l = 1.7, h = 3.6) {
  const g = sculpter(new THREE.PlaneGeometry(l, h, 16, 24), (v) => { const k = 0.5 - v.y / h; v.z = Math.sin(v.x * 5 + 1 + k * 2) * 0.09 * (0.3 + k); if (v.y < -h / 2 + 0.6) v.y = Math.max(v.y, -h / 2 + (0.5 - Math.abs(Math.abs(v.x) - l / 4) * 2 / l * 2 * 0.5) * 0.55); });
  a.ajouter(g, mat(couleur, { tex: 'tissu', side: THREE.DoubleSide, roughness: 0.95 }), x, y, z);
  const or = mat(0xf0c050, { metalness: 0.5, roughness: 0.4 }), f = new THREE.Shape(); f.moveTo(0, 0.85); f.bezierCurveTo(0.15, 0.4, 0.5, 0.1, 0.34, -0.35); f.bezierCurveTo(0.2, -0.62, -0.2, -0.62, -0.34, -0.35); f.bezierCurveTo(-0.5, 0.05, -0.12, 0.25, 0, 0.85);
  a.ajouter(new THREE.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false, curveSegments: 8 }), or, x, y + 0.35, z + 0.13, { s: l / 1.7 });
  for (const k of [-1, 1]) a.ajouter(bloc(0.05, h - 0.75, 0.03, 0.01), or, x + k * (l / 2 - 0.13), y + 0.35, z + 0.11);
  a.ajouter(new THREE.CylinderGeometry(0.06, 0.06, l + 0.5, 12), bois(), x, y + h / 2, z + 0.03, { rz: Math.PI / 2 });
  for (const k of [-1, 1]) a.ajouter(new THREE.SphereGeometry(0.12, 14, 10), or, x + k * (l / 2 + 0.28), y + h / 2, z + 0.03);
}

// Un bouclier devant deux épées croisées, accroché au mur
export function bouclier(a, x, y, z, couleur, s = 1) {
  const acier = mat(0xc8cedd, { metalness: 0.75, roughness: 0.3 }), or = mat(0xe0b04a, { metalness: 0.75, roughness: 0.3 });
  for (const k of [-1, 1]) {
    a.ajouter(bloc(0.13, 2.5, 0.04, 0.02).translate(0, 0.35, 0), acier, x, y, z, { rz: k * 0.75, s }); a.ajouter(bloc(0.55, 0.1, 0.1, 0.03).translate(0, -0.95, 0), or, x, y, z + 0.03, { rz: k * 0.75, s }); a.ajouter(bloc(0.1, 0.45, 0.09, 0.03).translate(0, -1.2, 0), bois(), x, y, z + 0.03, { rz: k * 0.75, s });
  }
  const f = new THREE.Shape(); f.moveTo(-0.62, 0.7); f.quadraticCurveTo(0, 0.88, 0.62, 0.7); f.quadraticCurveTo(0.68, -0.25, 0, -0.85); f.quadraticCurveTo(-0.68, -0.25, -0.62, 0.7);
  const plaque = (d) => new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 10 });
  a.ajouter(plaque(0.06), or, x, y, z + 0.08, { s }); a.ajouter(plaque(0.06), mat(couleur, { roughness: 0.45 }), x, y, z + 0.14 * s, { s: [s * 0.84, s * 0.84, s] });
  a.ajouter(new THREE.SphereGeometry(0.17, 18, 12), or, x, y + 0.05, z + 0.3 * s, { s });
}

// Une torche dans son support de fer (la flamme vient de flammes())
export function torche(a, x, y, z) {
  const f = fer();
  a.ajouter(bloc(0.34, 0.6, 0.08, 0.03), f, x, y - 0.15, z - 0.28); a.ajouter(tube([[x, y - 0.3, z - 0.25], [x, y - 0.42, z - 0.05], [x, y - 0.2, z]], 0.04, 8, 7), f);
  a.ajouter(new THREE.CylinderGeometry(0.1, 0.07, 0.95, 12), bois(), x, y, z); a.ajouter(new THREE.CylinderGeometry(0.17, 0.11, 0.24, 14), f, x, y + 0.5, z);
  a.ajouter(new THREE.SphereGeometry(0.14, 12, 8), basic(0xff8a20, { lueur: 1.4 }), x, y + 0.62, z);
}

export function lanterne(a, x, y, z, l = 0.6) {
  const f = fer();
  a.ajouter(new THREE.CylinderGeometry(0.02, 0.02, l, 8), f, x, y + 0.42 + l / 2, z); a.ajouter(new THREE.ConeGeometry(0.26, 0.2, 6), f, x, y + 0.34, z); a.ajouter(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 6), f, x, y - 0.26, z);
  for (let i = 0; i < 6; i++) a.ajouter(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), f, x + Math.cos(i * 1.047) * 0.2, y, z + Math.sin(i * 1.047) * 0.2);
}

// Un os par-ci, un crâne rigolo par-là
export function os(a, x, y, z, ry = 0, s = 1) {
  const m = mat(0xeee4cc, { roughness: 0.7 }), c = Math.cos(ry), d = Math.sin(ry);
  a.ajouter(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 10).rotateZ(Math.PI / 2), m, x, y + 0.06 * s, z, { ry, s });
  for (const k of [-1, 1]) for (const q of [-1, 1]) a.ajouter(new THREE.SphereGeometry(0.075, 12, 8), m, x + (k * 0.32 * c + q * 0.055 * d) * s, y + 0.07 * s, z + (-k * 0.32 * d + q * 0.055 * c) * s, { s });
}

// ---------------------------------------------------------------- BUREAUX
const feuillage = () => mat(0x3f9a56, { roughness: 0.7, side: THREE.DoubleSide });
export function plante(a, x, z, { h = 1.5, y = 0, pot = 0xf2f4fa, graine = 3 } = {}) {
  const r = alea(graine), v = feuillage();
  a.ajouter(tour([[0.0001, 0], [0.34, 0], [0.37, 0.05], [0.47, 0.68], [0.52, 0.7], [0.52, 0.8], [0.45, 0.8], [0.43, 0.7], [0.0001, 0.7]], 28), mat(pot, { roughness: 0.35 }), x, y, z);
  a.ajouter(new THREE.CylinderGeometry(0.43, 0.43, 0.04, 20), mat(0x4a3324, { tex: 'terre' }), x, y + 0.71, z);
  for (let i = 0; i < 15; i++) { // longues feuilles qui retombent
    const an = i * 2.4 + r(), L = h * (0.65 + r() * 0.5), pli = 0.35 + r() * 0.55, g = new THREE.PlaneGeometry(0.26, 1, 2, 8);
    sculpter(g, (p) => { const k = p.y + 0.5; const e = Math.sin(Math.PI * Math.min(1, k * 0.93 + 0.07)) ** 0.7; p.set(p.x * e, L * (k - k * k * pli * 0.7), L * k * k * pli * 0.95 + Math.abs(p.x) * 0.35); });
    a.ajouter(g, v, x, y + 0.7, z, { ry: an });
  }
}

export function classeur(a, x, z, { ry = 0, couleur = 0x8f9bb8, tiroirs = 4 } = {}) {
  const m = mat(couleur, { metalness: 0.35, roughness: 0.45 }), p = mat(0xe6eaf4, { metalness: 0.6, roughness: 0.3 }), H = tiroirs * 0.72, c = Math.cos(ry), s = Math.sin(ry);
  a.ajouter(bloc(1.1, H, 1, 0.04), mat(couleur, { metalness: 0.35, roughness: 0.6 }), x, H / 2, z, { ry });
  for (let i = 0; i < tiroirs; i++) { const y = 0.36 + i * 0.72, q = (d) => [x + d * s, y, z + d * c]; a.ajouter(bloc(1.0, 0.64, 0.06, 0.03), m, ...q(0.52), { ry }); a.ajouter(bloc(0.34, 0.06, 0.08, 0.02), p, ...q(0.58), { ry }); a.ajouter(bloc(0.3, 0.13, 0.02, 0.01), mat(0xffffff), x + 0.56 * s, y + 0.18, z + 0.56 * c, { ry }); }
}

export function plafonnier(a, x, y, z, l = 3) {
  a.ajouter(bloc(l, 0.14, 0.8, 0.04), mat(0xf4f6fc, { roughness: 0.4 }), x, y, z); a.ajouter(bloc(l - 0.2, 0.06, 0.62, 0.02), basic(0xfff8e4, { lueur: 1.35 }), x, y - 0.08, z);
  for (const k of [-1, 1]) a.ajouter(new THREE.CylinderGeometry(0.015, 0.015, 6, 6), mat(0x8a90a8), x + k * l * 0.35, y + 3, z);
}

export function fontaineEau(a, x, z, ry = 0) {
  a.ajouter(bloc(0.8, 1.7, 0.75, 0.08), mat(0xf4f6fc, { roughness: 0.35 }), x, 0.85, z, { ry }); a.ajouter(bloc(0.5, 0.42, 0.2, 0.03), mat(0x5a6480, { roughness: 0.4 }), x + Math.sin(ry) * 0.32, 1.25, z + Math.cos(ry) * 0.32, { ry });
  for (const [k, c] of [[-0.12, 0x3a8ae0], [0.12, 0xe04a4a]]) a.ajouter(bloc(0.09, 0.09, 0.12, 0.02), mat(c), x + Math.sin(ry) * 0.44 + Math.cos(ry) * k, 1.38, z + Math.cos(ry) * 0.44 - Math.sin(ry) * k, { ry });
  a.ajouter(tour([[0.0001, 0], [0.13, 0], [0.13, 0.12], [0.34, 0.28], [0.36, 0.36], [0.34, 0.6], [0.36, 0.64], [0.34, 0.98], [0.26, 1.08], [0.0001, 1.1]], 26), mat(0x8fd0ff, { roughness: 0.08, transparent: true, opacity: 0.62 }), x, 1.68, z);
}

// Un cadre au mur : dessin(g, l, h) peint l'image.
export function cadre(l, h, dessin, couleur = 0x6a4326, px = 160) {
  const o = new THREE.Group(), a = new Assemblage(), m = mat(couleur, { tex: 'bois', relief: 0.8, roughness: 0.6 });
  for (const k of [-1, 1]) { a.ajouter(bloc(0.12, h + 0.24, 0.12, 0.03, T.bois), m, k * (l / 2 + 0.06), 0, 0); a.ajouter(bloc(l + 0.24, 0.12, 0.12, 0.03, T.bois), m, 0, k * (h / 2 + 0.06), 0); }
  o.add(a.finir());
  const t = texCanvas(Math.round(l * px), Math.round(h * px), dessin), q = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 })); q.receiveShadow = true; o.add(q);
  return o;
}

export function horloge(x, y, z, r = 0.62) {
  const o = cadreRond(r); o.position.set(x, y, z); return o;
}
function cadreRond(r) {
  const o = new THREE.Group(), a = new Assemblage();
  a.ajouter(new THREE.TorusGeometry(r, 0.07, 12, 48), mat(0x3a4468, { roughness: 0.35 })); o.add(a.finir());
  o.add(new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ roughness: 0.5, map: texCanvas(256, 256, (g) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#2a3358'; g.font = '600 30px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const an = i * Math.PI / 6; g.fillText(i, 128 + Math.sin(an) * 98, 130 - Math.cos(an) * 98); }
    g.strokeStyle = '#2a3358'; g.lineCap = 'round'; for (const [an, L, w] of [[5.3, 50, 9], [1.05, 76, 6]]) { g.lineWidth = w; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(an) * L, 128 - Math.cos(an) * L); g.stroke(); }
    g.strokeStyle = '#ff4a4a'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 128); g.lineTo(60, 170); g.stroke(); g.fillStyle = '#ff4a4a'; g.beginPath(); g.arc(128, 128, 8, 0, 7); g.fill();
  }) })));
  return o;
}

// Étagère de bureau avec classeurs et livres de toutes les couleurs
export function etagereBureau(a, x, z, { l = 2.6, h = 3.4, graine = 5 } = {}) {
  const b = mat(0xc99a64, { tex: 'bois', relief: 0.9, roughness: 0.6 }), r = alea(graine), C = [0xd8463c, 0x2f7fd0, 0x3fa060, 0xf0b43a, 0x7a55c0, 0xeef0f6, 0x28345c].map((c) => mat(c, { roughness: 0.6 }));
  for (const k of [-1, 1]) a.ajouter(bloc(0.1, h, 0.7, 0.02, T.bois), b, x + k * l / 2, h / 2, z);
  a.ajouter(bloc(l, h, 0.06, 0, T.bois), mat(0xa87c4c, { tex: 'bois' }), x, h / 2, z - 0.32);
  for (let e = 0; e <= 4; e++) {
    const y = 0.08 + e * (h - 0.12) / 4; a.ajouter(bloc(l, 0.09, 0.7, 0.02, T.bois), b, x, y, z);
    if (e === 4) break;
    for (let q = -l / 2 + 0.14; q < l / 2 - 0.2;) { const w = 0.08 + r() * 0.1, H = 0.42 + r() * 0.22; if (r() < 0.13) { q += 0.3; continue; } a.ajouter(bloc(w, H, 0.45, 0.015), C[(r() * C.length) | 0], x + q + w / 2, y + 0.05 + H / 2, z + 0.03, { rz: r() < 0.1 ? 0.12 : 0 }); q += w + 0.012; }
  }
}

// ---------------------------------------------------------------- HERBE AU SOL, BOIS MORT
export function souche(a, x, y, z, s = 1, ry = 0) {
  const e = mat(0x7a5434, { tex: 'bois', relief: 2.6, roughness: 1 });
  a.ajouter(sculpter(tour([[0.62, 0], [0.5, 0.12], [0.44, 0.35], [0.43, 0.62]], 26), (v) => { const an = Math.atan2(v.z, v.x), k = 1 + Math.max(0, 0.35 - v.y) * 0.9 * Math.max(0, Math.sin(an * 5)) + 0.04 * Math.sin(an * 11); v.x *= k; v.z *= k; }), e, x, y - 0.05, z, { s, ry });
  a.ajouter(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 26), mat(0xe2bd86, { tex: 'bois', relief: 0.6 }), x, y + 0.57 * s, z, { s, ry });
  for (const q of [0.14, 0.25, 0.35]) a.ajouter(new THREE.TorusGeometry(q, 0.008, 4, 28).rotateX(Math.PI / 2), e, x, y + 0.583 * s, z, { s });
}
