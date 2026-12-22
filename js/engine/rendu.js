import * as THREE from 'three';
import { vent } from './materials.js';

// Le « photographe » du jeu : ombres, halo lumineux autour de ce qui brille, couleurs finales.
// Quatre niveaux de qualité ; en mode automatique, le jeu descend d'un cran si le PC rame.
export const QUALITES = [
  { nom: 'très rapide', pixels: 0.8, halo: false, ombres: 0, densite: 0.3 },
  { nom: 'rapide', pixels: 1, halo: false, ombres: 1024, densite: 0.5 },
  { nom: 'belle', pixels: 1.25, halo: true, msaa: 2, ombres: 1024, densite: 0.75 },
  { nom: 'superbe', pixels: 1.75, halo: true, msaa: 4, ombres: 2048, densite: 1 },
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
    this.mFinal = passe({ t: { value: null }, a: { value: null }, b: { value: null }, c: { value: null } }, `
      varying vec2 vUv; uniform sampler2D t, a, b, c;
      void main() {
        vec3 k = texture2D(t, vUv).rgb;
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
    this.flous = [4, 8, 16].map((k) => [cible(t.x / k, t.y / k), cible(t.x / k, t.y / k)]);
    this.cibles = [this.image, ...this.flous.flat()];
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
    u.t.value = this.image.texture; u.a.value = this.flous[0][1].texture; u.b.value = this.flous[1][0].texture; u.c.value = this.flous[2][0].texture;
    this.passer(this.mFinal, null);
  }
}
