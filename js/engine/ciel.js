import * as THREE from 'three';
import { textureBruit } from './textures.js';

// Le ciel : dégradé, soleil et nuages, peints UNE seule fois dans une grande image
// (donc aucun calcul pendant le jeu). Il éclaire aussi la scène : les objets reflètent ses couleurs.
const peintre = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    haut: { value: new THREE.Color() }, milieu: { value: new THREE.Color() }, bas: { value: new THREE.Color() }, sousSol: { value: new THREE.Color() },
    soleil: { value: new THREE.Vector3() }, cSoleil: { value: new THREE.Color() }, disque: { value: 0.03 },
    nuages: { value: 0.5 }, cNuage: { value: new THREE.Color() }, cOmbre: { value: new THREE.Color() }, bruit: { value: null },
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    varying vec2 vUv;
    uniform vec3 haut, milieu, bas, sousSol, soleil, cSoleil, cNuage, cOmbre; uniform float nuages, disque; uniform sampler2D bruit;
    float forme(vec2 p) {
      float g = texture2D(bruit, p * 0.11).r * 0.62 + texture2D(bruit, p * 0.27 + 0.3).g * 0.28 + texture2D(bruit, p * 0.9).a * 0.10;
      return g;
    }
    void main() {
      float a = vUv.x * 6.2831853, b = (1.0 - vUv.y) * 3.14159265;
      vec3 d = vec3(-cos(a) * sin(b), cos(b), sin(a) * sin(b));
      float y = max(d.y, 0.0);
      vec3 c = mix(bas, milieu, smoothstep(0.0, 0.16, y)); c = mix(c, haut, smoothstep(0.1, 0.62, y));
      float s = max(dot(d, soleil), 0.0);
      c += cSoleil * (pow(s, 8.0) * 0.12 + pow(s, 60.0) * 0.35);
      float rond = smoothstep(1.0 - disque * disque, 1.0 - disque * disque * 0.75, s);
      if (nuages > 0.0 && d.y > 0.0) {
        vec2 p = d.xz / (d.y + 0.22) * 1.25;
        vec2 vers = normalize(soleil.xz + 0.001) * 0.16;
        float n = forme(p), m = forme(p + vers);
        float seuil = mix(0.72, 0.34, nuages);
        float k = smoothstep(seuil, seuil + 0.13, n) * smoothstep(0.02, 0.14, d.y);
        float jour = clamp(0.55 + (n - m) * 4.0 - (n - seuil) * 0.9, 0.0, 1.0);
        vec3 cn = mix(cOmbre, cNuage, jour) + cSoleil * pow(s, 6.0) * 0.25;
        rond *= 1.0 - k; c = mix(c, cn, k * 0.94);
      }
      c = mix(c, cSoleil * 4.0, rond);
      if (d.y < 0.0) c = mix(bas, sousSol, smoothstep(0.0, 0.12, -d.y));
      gl_FragColor = vec4(c, 1.0);
    }`,
});

export function creerCiel(renderer, { haut, milieu = haut, bas, sol = 0x557733, soleil = [5, 8, 4], cSoleil = 0xfff2d0, disque = 0.05, nuages = 0.45, cNuage = 0xffffff, cOmbre = 0xa9c0dc }) {
  const u = peintre.uniforms;
  u.haut.value.set(haut); u.milieu.value.set(milieu); u.bas.value.set(bas); u.sousSol.value.set(sol);
  u.soleil.value.set(...soleil).normalize(); u.cSoleil.value.set(cSoleil); u.disque.value = disque;
  u.nuages.value = nuages; u.cNuage.value.set(cNuage); u.cOmbre.value.set(cOmbre); u.bruit.value = textureBruit();
  const cible = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, depthBuffer: false });
  const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), peintre); q.frustumCulled = false; s.add(q);
  renderer.setRenderTarget(cible); renderer.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(null);
  q.geometry.dispose();

  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.MeshBasicMaterial({ map: cible.texture, side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.renderOrder = -1; dome.frustumCulled = false;
  return { dome, cible, env: lumiereDe(renderer, dome) };
}

// Transforme des objets (ciel, murs…) en lumière d'ambiance pour toute la scène.
export function lumiereDe(renderer, objet) {
  const s = new THREE.Scene(), p = new THREE.PMREMGenerator(renderer);
  s.add(objet);
  const env = p.fromScene(s, 0.02, 0.1, 1000);
  s.remove(objet); p.dispose();
  return env;
}
