import * as THREE from 'three';
import { vent } from './materials.js';

// Le « photographe » du jeu : ombres, halo lumineux autour de ce qui brille, couleurs finales.
// Quatre niveaux de qualité ; en mode automatique, le jeu descend d'un cran si le PC rame.
export const QUALITES = [
  { nom: 'très rapide', pixels: 0.8, halo: false, ombres: 0, densite: 0.3 },
  { nom: 'rapide', pixels: 1, halo: false, ombres: 1024, densite: 0.5 },
  { nom: 'belle', pixels: 1.25, halo: true, msaa: 2, ombres: 1024, densite: 0.75 },
  { nom: 'superbe', pixels: 1.75, halo: true, msaa: 4, profondeur: true, ombres: 2048, densite: 1 },
];

const SOMMET = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const passe = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: SOMMET, fragmentShader, depthTest: false, depthWrite: false });

export class Rendu {
  constructor(conteneur) {
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NeutralToneMapping;   // garde les couleurs vives des dessins
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    conteneur.appendChild(r.domElement);

    // Passes d'image : zones brillantes → flou à plusieurs tailles → mélange final
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scenePasse = new THREE.Scene(); this.scenePasse.add(this.quad);
    this.camPasse = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mBrillant = passe({ t: { value: null }, px: { value: new THREE.Vector2() } }, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
      void main() {
        vec3 c = (texture2D(t, vUv + px * vec2(-1., -1.)).rgb + texture2D(t, vUv + px * vec2(1., -1.)).rgb
                + texture2D(t, vUv + px * vec2(-1., 1.)).rgb + texture2D(t, vUv + px).rgb) * 0.25;
        float l = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(min(c * smoothstep(0.95, 1.8, l), vec3(6.0)), 1.0);
      }`);
    this.mFlou = passe({ t: { value: null }, d: { value: new THREE.Vector2() } }, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
      void main() {
        vec3 c = texture2D(t, vUv).rgb * 0.227;
        c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316;
        c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.0703;
        gl_FragColor = vec4(c, 1.0);
      }`);
    // Recoins sombres : là où deux objets se touchent, la lumière entre moins (calculé d'après la distance de chaque point).
    const LIRE = 'uniform sampler2D prof; uniform vec2 pf; float dist(vec2 u) { float z = texture2D(prof, u).r; return pf.x * pf.y / (pf.y - z * (pf.y - pf.x)); }';
    const pf = { value: new THREE.Vector2(0.1, 500) }, prof = { value: null };
    this.pf = pf; this.prof = prof;
    this.mRecoins = passe({ prof, pf, tan: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() } }, `
      varying vec2 vUv; uniform vec2 tan, px; ${LIRE}
      vec3 lieu(vec2 u) { float d = dist(u); return vec3((u * 2.0 - 1.0) * tan * d, -d); }
      void main() {
        vec3 p = lieu(vUv);
        if (-p.z > 70.0) { gl_FragColor = vec4(1.0, -p.z, 0.0, 1.0); return; }
        // orientation de la surface : on prend le voisin le plus proche de chaque côté
        vec3 g = p - lieu(vUv - vec2(px.x, 0.0)), dr = lieu(vUv + vec2(px.x, 0.0)) - p, b = p - lieu(vUv - vec2(0.0, px.y)), h = lieu(vUv + vec2(0.0, px.y)) - p;
        vec3 n = normalize(cross(abs(g.z) < abs(dr.z) ? g : dr, abs(b.z) < abs(h.z) ? b : h));
        float R = 0.75, ech = R / (-p.z * tan.y) * 0.5, tour = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) * 6.283, o = 0.0;
        for (int i = 0; i < 9; i++) {
          float k = (float(i) + 0.5) / 9.0, a = tour + float(i) * 2.4;
          vec3 v = lieu(vUv + vec2(cos(a) * tan.y / tan.x, sin(a)) * ech * k) - p; float l = dot(v, v);
          o += max(0.0, dot(v, n) - 0.02 - 0.0025 * -p.z) / (l + 0.02) * max(0.0, 1.0 - l / (R * R)) * R;
        }
        gl_FragColor = vec4(clamp(1.0 - o * 0.17, 0.0, 1.0), -p.z, 0.0, 1.0);
      }`);
    this.mLisser = passe({ t: { value: null }, d: { value: new THREE.Vector2() } }, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
      void main() {
        vec2 c = texture2D(t, vUv).rg; float s = c.r, w = 1.0;
        for (int i = -3; i <= 3; i++) if (i != 0) { vec2 q = texture2D(t, vUv + d * float(i)).rg; float k = max(0.0, 1.0 - abs(q.g - c.g) * 4.0 / (1.0 + c.g * 0.06)); s += q.r * k; w += k; }
        gl_FragColor = vec4(s / w, c.g, 0.0, 1.0);
      }`);
    // Lointain légèrement flou, comme une photo : l'œil va tout de suite sur Gobo.
    const NET = 'uniform vec2 net; float flou(float d) { return smoothstep(net.x, net.y, d); }';
    this.net = { value: new THREE.Vector2(26, 80) };
    this.mLoin = passe({ t: { value: null }, prof, pf, net: this.net, px: { value: new THREE.Vector2() } }, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 px; ${LIRE} ${NET}
      void main() { vec4 s = vec4(0.0);
        for (int i = 0; i < 4; i++) { vec2 u = vUv + px * vec2(i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0); float k = flou(dist(u)) + 0.0001; s += vec4(min(texture2D(t, u).rgb, vec3(4.0)) * k, k); }
        gl_FragColor = s * 0.25; }`);
    this.mFlou4 = passe({ t: { value: null }, d: { value: new THREE.Vector2() } }, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 d;
      void main() { gl_FragColor = texture2D(t, vUv) * 0.227 + (texture2D(t, vUv + d * 1.385) + texture2D(t, vUv - d * 1.385)) * 0.316 + (texture2D(t, vUv + d * 3.231) + texture2D(t, vUv - d * 3.231)) * 0.0703; }`);

    this.mFinal = passe({ t: { value: null }, a: { value: null }, b: { value: null }, c: { value: null }, recoins: { value: null }, loin: { value: null }, prof, pf, net: this.net }, `
      varying vec2 vUv; uniform sampler2D t, a, b, c, recoins, loin; ${LIRE} ${NET}
      void main() {
        vec3 k = texture2D(t, vUv).rgb;
        #ifdef PROFONDEUR
          float o = texture2D(recoins, vUv).r, lum = max(k.r, max(k.g, k.b));
          k *= mix(vec3(o) + (1.0 - o) * vec3(0.10, 0.06, 0.12), vec3(1.0), smoothstep(0.9, 1.5, lum));
          vec4 l = texture2D(loin, vUv); k = mix(k, l.rgb / max(l.a, 0.0001), flou(dist(vUv)) * 0.85);
        #endif
        k += texture2D(a, vUv).rgb * 0.22 + texture2D(b, vUv).rgb * 0.2 + texture2D(c, vUv).rgb * 0.18;
        float g = dot(k, vec3(0.2126, 0.7152, 0.0722));
        k = max(mix(vec3(g), k, 1.08), 0.0);
        vec2 v = vUv - 0.5; k *= 1.0 - dot(v, v) * 0.38;
        gl_FragColor = vec4(k, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`);
    this.mFinal.toneMapped = true;

    this.changer(3);
  }

  // Première estimation, d'après la carte graphique : les petites puces intégrées commencent un cran plus bas.
  estimer() {
    const gl = this.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info');
    const nom = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '';
    if (/swiftshader|llvmpipe|basic render/i.test(nom)) return 0;
    return /intel/i.test(nom) && !/arc|iris/i.test(nom) ? 2 : 3;
  }

  get q() { return QUALITES[this.niveau]; }

  changer(n, scene = null) {
    this.niveau = Math.max(0, Math.min(3, n));
    this.redimensionner();
    if (scene) this.appliquer(scene);
  }

  // Règle ombres et quantité d'herbe d'une scène selon la qualité.
  appliquer(scene) {
    const q = this.q;
    scene.traverse((o) => {
      if (o.isDirectionalLight && o.userData.ombres) {
        o.castShadow = q.ombres > 0;
        if (q.ombres && o.shadow.mapSize.x !== q.ombres) {
          o.shadow.mapSize.set(q.ombres, q.ombres);
          if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
        }
      }
      if (o.userData.densite) o.count = Math.max(1, Math.floor(o.userData.densite * q.densite));
    });
  }

  redimensionner() {
    const q = this.q, r = this.renderer;
    r.setPixelRatio(q.pixels < 1 ? q.pixels : Math.min(devicePixelRatio, q.pixels));
    r.setSize(innerWidth, innerHeight);
    for (const c of this.cibles || []) c.dispose();
    this.cibles = null;
    if (!q.halo) return;
    const t = r.getDrawingBufferSize(new THREE.Vector2());
    const cible = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.image = cible(t.x, t.y, { depthBuffer: true, samples: q.msaa });
    if (q.profondeur) {
      this.image.depthTexture = new THREE.DepthTexture(t.x, t.y, THREE.UnsignedIntType);
      this.demi = [cible(t.x / 2, t.y / 2), cible(t.x / 2, t.y / 2)]; this.quart = [cible(t.x / 4, t.y / 4), cible(t.x / 4, t.y / 4)];
    } else this.demi = this.quart = [];
    if (!!this.mFinal.defines.PROFONDEUR !== !!q.profondeur) { this.mFinal.defines = q.profondeur ? { PROFONDEUR: 1 } : {}; this.mFinal.needsUpdate = true; }
    this.flous = [4, 8, 16].map((k) => [cible(t.x / k, t.y / k), cible(t.x / k, t.y / k)]);
    this.cibles = [this.image, ...this.flous.flat(), ...this.demi, ...this.quart];
  }

  // Prépare tout ce que la scène va utiliser pendant que le rideau est fermé (évite les à-coups).
  preparer(scene, camera) {
    this.appliquer(scene);
    this.renderer.setRenderTarget(this.q.halo ? this.image : null);
    this.renderer.compile(scene, camera);
    this.renderer.setRenderTarget(null);
  }

  passer(materiau, cible) {
    this.quad.material = materiau;
    this.renderer.setRenderTarget(cible);
    this.renderer.render(this.scenePasse, this.camPasse);
  }

  dessiner(scene, camera, dt) {
    vent.temps.value += dt;
    const r = this.renderer;
    r.info.reset();
    if (!this.q.halo) { r.setRenderTarget(null); r.render(scene, camera); return; }
    r.setRenderTarget(this.image);
    r.render(scene, camera);
    this.stats = { dessins: r.info.render.calls, triangles: r.info.render.triangles };
    let source = this.image.texture;
    this.flous.forEach(([a, b], i) => {
      const m = i === 0 ? this.mBrillant : this.mFlou;
      m.uniforms.t.value = source;
      if (i === 0) { m.uniforms.px.value.set(1 / this.image.width, 1 / this.image.height); this.passer(m, b); }
      else { m.uniforms.d.value.set(1 / a.width, 0); this.passer(m, b); }
      const f = this.mFlou.uniforms;
      if (i === 0) { f.t.value = b.texture; f.d.value.set(1 / a.width, 0); this.passer(this.mFlou, a); f.t.value = a.texture; f.d.value.set(0, 1 / a.height); this.passer(this.mFlou, b); source = b.texture; }
      else { f.t.value = b.texture; f.d.value.set(0, 1 / a.height); this.passer(this.mFlou, a); source = a.texture; }
    });
    const u = this.mFinal.uniforms;
    if (this.q.profondeur) {
      const [d1, d2] = this.demi, [q1, q2] = this.quart, ty = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      this.prof.value = this.image.depthTexture; this.pf.value.set(camera.near, camera.far);
      const n = scene.userData.net || [26, 80]; this.net.value.set(...n);
      this.mRecoins.uniforms.tan.value.set(ty * camera.aspect, ty); this.mRecoins.uniforms.px.value.set(1 / this.image.width, 1 / this.image.height);
      this.passer(this.mRecoins, d1);
      const l = this.mLisser.uniforms; l.t.value = d1.texture; l.d.value.set(1 / d1.width, 0); this.passer(this.mLisser, d2);
      l.t.value = d2.texture; l.d.value.set(0, 1 / d1.height); this.passer(this.mLisser, d1);
      this.mLoin.uniforms.t.value = this.image.texture; this.mLoin.uniforms.px.value.set(1 / this.image.width, 1 / this.image.height); this.passer(this.mLoin, q1);
      const f = this.mFlou4.uniforms; f.t.value = q1.texture; f.d.value.set(1 / q1.width, 0); this.passer(this.mFlou4, q2); f.t.value = q2.texture; f.d.value.set(0, 1 / q1.height); this.passer(this.mFlou4, q1);
      u.recoins.value = d1.texture; u.loin.value = q1.texture;
    }
    u.t.value = this.image.texture; u.a.value = this.flous[0][1].texture; u.b.value = this.flous[1][0].texture; u.c.value = this.flous[2][0].texture;
    this.passer(this.mFinal, null);
  }
}
