import * as THREE from 'three';
import { texCanvas } from './materials.js';

// Particules (étincelles, poussière, confettis, braises…) : trois objets 3D pour toutes,
// c'est ce qui permet de rester à 60 images par seconde.
const MAX = 500;
const tmp = new THREE.Object3D();
const col = new THREE.Color();

let materiaux = null;
function creerMateriaux() {
  const rond = (arrets) => texCanvas(64, 64, (g) => {
    const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [k, a] of arrets) d.addColorStop(k, `rgba(255,255,255,${a})`);
    g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  });
  materiaux = {
    // étincelle : petite étoile à quatre branches, lumineuse
    etincelle: new THREE.MeshBasicMaterial({ map: texCanvas(64, 64, (g) => {
      const d = g.createRadialGradient(32, 32, 0, 32, 32, 18);
      d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.35, 'rgba(255,255,255,.85)'); d.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = d; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff';
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 4.5 : 31; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
      g.fill();
    }), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }),
    poussiere: new THREE.MeshBasicMaterial({ map: rond([[0, 0.75], [0.5, 0.5], [1, 0]]), transparent: true, depthWrite: false, opacity: 0.7 }),
    confetti: new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide }),
  };
  for (const m of Object.values(materiaux)) m.userData.partage = true;
}
const TAILLES = { etincelle: 0.34, poussiere: 0.42, confetti: 0.2 };
const ECLAT = { etincelle: 1.6, poussiere: 1, confetti: 1 };

export class Particules {
  constructor(scene) {
    if (!materiaux) creerMateriaux();
    this.l = {};
    for (const f of Object.keys(TAILLES)) {
      const t = TAILLES[f];
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(t, f === 'confetti' ? t * 0.6 : t), materiaux[f], MAX);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false; m.count = 0; m.renderOrder = 5;
      m.setColorAt(0, col.set(0xffffff));
      scene.add(m);
      this.l[f] = { m, p: [] };
    }
  }

  // Un jet de particules à une position. forme : etincelle, poussiere ou confetti.
  jet(pos, { n = 20, couleurs = [0xffe14d, 0xff9f1c, 0xffffff], vitesse = 5, gravite = 9, vie = 0.9, taille = 1, haut = 3, forme = 'etincelle' } = {}) {
    const p = this.l[forme].p;
    for (let i = 0; i < n; i++) {
      if (p.length >= MAX) p.shift();
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * vitesse;
      p.push({
        x: pos.x, y: pos.y, z: pos.z,
        vx: Math.cos(a) * r, vy: haut + Math.random() * vitesse, vz: Math.sin(a) * r,
        g: gravite, vie: vie * (0.6 + Math.random() * 0.6), age: 0,
        t: taille * (0.6 + Math.random() * 0.8),
        c: couleurs[(Math.random() * couleurs.length) | 0],
        rot: Math.random() * 6,
      });
    }
  }

  update(dt, camera) {
    for (const [forme, { m, p }] of Object.entries(this.l)) {
      let j = 0;
      const face = forme !== 'confetti', gonfle = forme === 'poussiere';
      for (let i = 0; i < p.length; i++) {
        const q = p[i];
        q.age += dt;
        if (q.age >= q.vie) continue;
        q.vy -= q.g * dt;
        if (!face) { q.vy *= 1 - dt * 1.5; q.x += Math.sin(q.rot * 1.3) * dt; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        q.rot += dt * 5;
        const k = q.age / q.vie;
        tmp.position.set(q.x, q.y, q.z);
        if (face) { tmp.quaternion.copy(camera.quaternion); tmp.rotateZ(q.rot * 0.3); } else tmp.rotation.set(q.rot, q.rot * 0.7, 0);
        tmp.scale.setScalar(q.t * (gonfle ? Math.sin(Math.PI * Math.min(1, k + 0.15)) * (0.7 + k) : face ? 1 - k : Math.min(1, (1 - k) * 4)));
        tmp.updateMatrix();
        m.setMatrixAt(j, tmp.matrix);
        m.setColorAt(j, col.set(q.c).multiplyScalar(ECLAT[forme]));
        p[j++] = q;
      }
      p.length = j;
      m.count = j; m.visible = j > 0;
      if (j) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    }
  }
}
