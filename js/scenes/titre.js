import * as THREE from 'three';
import { flottants, gravats } from '../models/details.js';
import { Niveau } from '../levels/niveau.js';
import { basic, mesh, texCanvas } from '../engine/materials.js';
import { lumiereDe } from '../engine/ciel.js';
import { alea } from '../engine/textures.js';
import { rochers } from '../models/decor.js';
import { GEOS as G, creerGiga } from '../models/personnages.js';

// Écran titre : la galaxie du jeu de Sacha (« MISSION ARRESTATION »), avec Gobo et Giga qui flottent.
export class Titre extends Niveau {
  static musique = 'titre';

  creer() {
    const s = this.scene, r = alea(77);
    s.background = new THREE.Color(0x04020c);
    s.environment = this.lumiereEspace();
    this.lumieres({ ambiance: 0.8, ciel: 0xc8c0ff, sol: 0x4a2a80, douce: 0.6, soleil: 0xfff0e0, force: 2.6, dir: [3, 5, 9], zone: 16, centre: [0, -2, 0] });
    // une lumière bleue et une rose derrière les héros : leurs bords brillent
    for (const [x, c] of [[-8, 0x4a8cff], [8, 0xff4a9a]]) { const l = new THREE.PointLight(c, 90, 20, 1.6); l.position.set(x, 1.5, -4); s.add(l); }

    // Étoiles + galaxie en spirale (des milliers de points = 1 seul dessin)
    const n = 15000;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), tai = new Float32Array(n);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let x, y, z, t;
      if (i < 3500) { // étoiles lointaines, dont quelques grosses
        const q = 80 + r() * 80, a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
        x = q * Math.sin(b) * Math.cos(a); y = q * Math.cos(b); z = q * Math.sin(b) * Math.sin(a);
        c.setHSL(r() < 0.3 ? 0.08 : 0.6 + r() * 0.1, 0.5, 0.6 + r() * 0.35); t = r() < 0.03 ? 5 : 0.7 + r() * 1.3;
      } else { // bras de la galaxie
        const bras = i % 3, q = Math.pow(r(), 0.75) * 27, flou = (r() + r() + r() - 1.5);
        const a = bras * (Math.PI * 2 / 3) + q * 0.32 + flou * (0.75 - q * 0.012);
        x = Math.cos(a) * q + flou * 1.2; z = Math.sin(a) * q + (r() - 0.5) * 2; y = (r() + r() - 1) * (2.6 - q * 0.075);
        if (r() < 0.06) c.setHSL(0.93, 0.9, 0.62); else c.setHSL(q > 9 ? 0.6 + r() * 0.1 : 0.09 + r() * 0.03, 0.8, 0.5 + (1 - q / 27) * 0.35);
        t = 0.3 + r() * r() * 1.5;
      }
      pos.set([x, y, z], i * 3); col.set([c.r, c.g, c.b], i * 3); tai[i] = t;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('taille', new THREE.BufferAttribute(tai, 1));
    this.points = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
      uniforms: { temps: { value: 0 }, h: { value: 900 } },
      vertexShader: `attribute float taille; uniform float temps, h; varying vec3 c;
        void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p;
          float b = 0.7 + 0.3 * sin(temps * 2.0 + position.x * 40.0 + position.y * 17.0);
          c = color * b; gl_PointSize = clamp(taille * h * 0.27 / -p.z, 1.2, 26.0); }`,
      fragmentShader: `varying vec3 c; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.2);
        gl_FragColor = vec4(c * a * 1.25, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    });
    this.galaxie = new THREE.Points(geo, this.points);
    this.galaxie.position.set(0, -4, -30);
    this.galaxie.rotation.x = 0.55;
    s.add(this.galaxie);
    // Cœur lumineux et nébuleuses colorées
    const halo = texCanvas(256, 256, (g) => { const d = g.createRadialGradient(128, 128, 0, 128, 128, 128); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.2, 'rgba(255,255,255,.42)'); d.addColorStop(0.55, 'rgba(255,255,255,.1)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 256, 256); });
    for (const [x, y, z, t, k, o] of [[0, -4, -31, 22, 0xffc890, 0.55], [-24, 8, -60, 62, 0x5a2ad0, 0.34], [26, -6, -60, 58, 0xc0286a, 0.26], [6, 20, -70, 56, 0x1a5ad0, 0.3]]) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: k, opacity: o, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.position.set(x, y, z); m.scale.setScalar(t); s.add(m);
    }

    s.add(this.hero.objet);
    this.hero.placer(-4.6, -3.2, 0, 0.5);
    this.hero.objet.scale.setScalar(1.3);
    this.giga = creerGiga();
    this.giga.objet.position.set(4.6, -3.4, -1);
    this.giga.objet.rotation.y = -0.4;
    this.giga.objet.scale.setScalar(1.5);
    s.add(this.giga.objet);
    // petits cailloux et poussières d'étoiles autour d'eux
    const autour = []; for (let i = 0; i < 46; i++) { const k = i % 2 ? 1 : -1, a = r() * 6.28, d = 1.9 + r() * 2.6; autour.push({ x: k * 4.6 + Math.cos(a) * d, y: -4.6 + Math.sin(a) * d * 0.45, z: -1.5 - r() * 3, s: 0.03 + r() * r() * 0.16 }); }
    s.add(gravats(autour, [0x8878a8, 0xa898c8, 0x6a5c8a]));
    s.add(flottants(140, { zone: [22, 12, 8], centre: [0, -1, -2], taille: 0.06, couleurs: [0xffe0a0, 0x9ac0ff], vitesse: [0.12, 0.08, 0], scintille: 0.8, force: 1.1 }));
    // Chacun sur son petit astéroïde
    this.ilots = [[-4.6, 1.75], [4.6, 1.5]].map(([x, t], i) => { const g = rochers([{ x: 0, z: 0, s: t, ry: i * 2 }], 0x8878a8); g.position.x = x; g.position.z = i ? -1 : 0; s.add(g); return g; });
    // la hauteur du caillou juste sous leurs pieds : ils sont posés dessus, sans s'y enfoncer
    this.dessus = this.ilots.map((g, i) => this.hauteurSous(g, i ? 0.22 : 0.38));
    this.placerCamera(new THREE.Vector3(0, 0, 10), new THREE.Vector3(0, -1, 0));
  }

  // Le point le plus haut du caillou sous les pieds (rayon = la place que prennent les pieds).
  hauteurSous(ilot, rayon) {
    ilot.updateMatrixWorld(true);
    const rc = new THREE.Raycaster(), bas = new THREE.Vector3(0, -1, 0);
    let y = -Infinity;
    for (let i = 0; i <= 16; i++) {
      const q = i ? rayon * (i % 2 ? 1 : 0.5) : 0, a = i * Math.PI / 8;
      rc.set(new THREE.Vector3(ilot.position.x + Math.cos(a) * q, 20, ilot.position.z + Math.sin(a) * q), bas);
      const t = rc.intersectObject(ilot, true)[0];
      if (t) y = Math.max(y, t.point.y - ilot.position.y);
    }
    return y;
  }

  lumiereEspace() {
    const g = new THREE.Group();
    const face = (c, l, x, y, z, t) => { const m = mesh(G.sphere, basic(c, { lueur: l }), x, y, z, g); m.scale.setScalar(t); };
    const fond = mesh(G.sphere, basic(0x1c1440, { side: THREE.BackSide }), 0, 0, 0, g); fond.scale.setScalar(60);
    face(0xffffff, 5, 8, 14, 12, 4); face(0x4a8cff, 5, -20, 4, -6, 7); face(0xff4a9a, 4, 20, 2, -6, 7);
    const env = lumiereDe(this.game.renderer, g); this.aLiberer.push(env); return env.texture;
  }

  update(dt) {
    this.galaxie.rotation.y += dt * 0.05;
    const t = performance.now() / 1000;
    this.points.uniforms.temps.value = t; this.points.uniforms.h.value = this.game.renderer.domElement.height;
    this.hero.objet.position.y = -3.4 + Math.sin(t * 1.5) * 0.2;
    this.hero.objet.rotation.y = 0.5 + Math.sin(t * 0.8) * 0.3;
    this.hero.modele.anim(dt, { vitesse: 2 });
    this.giga.objet.position.y = -3.4 + Math.sin(t * 1.5 + 1.5) * 0.2;
    this.giga.anim(dt);
    this.ilots[0].position.y = this.hero.objet.position.y - this.dessus[0]; this.ilots[1].position.y = this.giga.objet.position.y - this.dessus[1];
    this.camera.position.x = Math.sin(t * 0.2) * 0.6;
    this.camera.lookAt(0, -1, 0);
  }

  detruire() { this.hero.objet.scale.setScalar(1); super.detruire(); }
}
