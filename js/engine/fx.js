import * as THREE from 'three';

// Particules (étincelles, confettis, braises…) : un seul objet 3D pour toutes,
// c'est ce qui permet de rester à 60 images par seconde.
const MAX = 600;
const tmp = new THREE.Object3D();
const col = new THREE.Color();

export class Particules {
  constructor(scene) {
    const geo = new THREE.IcosahedronGeometry(0.12, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    for (let i = 0; i < MAX; i++) this.mesh.setColorAt(i, col.set(0xffffff));
    scene.add(this.mesh);
    this.p = [];
  }

  // Un jet de particules à une position.
  jet(pos, { n = 20, couleurs = [0xffe14d, 0xff9f1c, 0xffffff], vitesse = 5, gravite = 9, vie = 0.9, taille = 1, haut = 3 } = {}) {
    for (let i = 0; i < n; i++) {
      if (this.p.length >= MAX) this.p.shift();
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * vitesse;
      this.p.push({
        x: pos.x, y: pos.y, z: pos.z,
        vx: Math.cos(a) * r, vy: haut + Math.random() * vitesse, vz: Math.sin(a) * r,
        g: gravite, vie: vie * (0.6 + Math.random() * 0.6), age: 0,
        t: taille * (0.6 + Math.random() * 0.8),
        c: couleurs[(Math.random() * couleurs.length) | 0],
        rot: Math.random() * 6,
      });
    }
  }

  update(dt) {
    let j = 0;
    for (let i = 0; i < this.p.length; i++) {
      const q = this.p[i];
      q.age += dt;
      if (q.age >= q.vie) continue;
      q.vy -= q.g * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      q.rot += dt * 5;
      const s = q.t * (1 - q.age / q.vie);
      tmp.position.set(q.x, q.y, q.z);
      tmp.rotation.set(q.rot, q.rot * 0.7, 0);
      tmp.scale.setScalar(s);
      tmp.updateMatrix();
      this.mesh.setMatrixAt(j, tmp.matrix);
      this.mesh.setColorAt(j, col.set(q.c));
      this.p[j] = q;
      j++;
    }
    this.p.length = j;
    this.mesh.count = j;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
