import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { neon } from '../models/arcade.js';
import { flottants, rayons } from '../models/details.js';
import { halo, instances } from '../models/decor.js';

// Le sol quadrillé : chaque case a un trait lumineux tout autour et des petits circuits.
function quadrillage(traits) {
  const t = texCanvas(512, 512, (g) => {
    const r = alea(12);
    g.fillStyle = traits ? '#000' : '#fff'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const x = i * 128, y = k * 128;
      if (!traits) { g.fillStyle = `rgba(20,10,70,${0.1 + r() * 0.35})`; g.fillRect(x + 5, y + 5, 118, 118); g.fillStyle = 'rgba(160,140,255,.35)'; g.fillRect(x + 7, y + 7, 114, 3); g.fillRect(x + 7, y + 7, 3, 114); continue; }
      for (const [w, a] of [[13, 0.2], [7, 0.45], [2.5, 1]]) { g.strokeStyle = `rgba(150,100,255,${a})`; g.lineWidth = w; g.strokeRect(x, y, 128, 128); }
      if (r() < 0.45) { const c = ['58,216,255', '255,79,168', '255,225,77'][(r() * 3) | 0], a = x + 26 + r() * 30, b = y + 30 + r() * 50, l = 28 + r() * 34; g.strokeStyle = `rgba(${c},.55)`; g.lineWidth = 3; g.beginPath(); g.moveTo(a, b); g.lineTo(a + l * 0.5, b); g.lineTo(a + l, b + (r() < 0.5 ? 20 : -20)); g.stroke(); g.fillStyle = `rgba(${c},.9)`; g.beginPath(); g.arc(a, b, 5, 0, 7); g.fill(); }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
}
// Des fenêtres de toutes les couleurs, façon pixels
function fenetres(graine) {
  const t = texCanvas(128, 128, (g) => { const r = alea(graine); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) if (r() < 0.6) { g.globalAlpha = 0.3 + r() * 0.7; g.fillStyle = ['#ffe14d', '#3ad8ff', '#ff6ab8', '#ffffff'][(r() * 4) | 0]; g.fillRect(i * 16 + 4, k * 16 + 3, 8, 10); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter;
  return t;
}

// Le monde dans l'écran de la borne d'arcade : la nuit, un sol quadrillé qui brille et une ville de cubes.
export class MondeArcade extends Niveau {
  lumiereArcade() {
    this.ciel({ haut: '#0a0628', milieu: '#24106a', bas: '#6a1f9a', sol: '#0c0630', soleil: [-5, 7, -6], nuages: 0 });
    this.lumieres({ ambiance: 1.05, ciel: 0xc8b8ff, sol: 0x5030a0, douce: 0.7, soleil: 0xffffff, force: 2.9, dir: [-4, 9, 9], zone: 40 });
  }

  creerMonde() {
    const s = this.scene, r = alea(8), a = new Assemblage();
    this.lumiereArcade();
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(160, 70).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a1a80, map: quadrillage(false), emissive: 0xffffff, emissiveMap: quadrillage(true), emissiveIntensity: 0.95, roughness: 0.28, metalness: 0.25 })); sol.receiveShadow = true; sol.position.z = -20; s.add(sol);
    { const u = sol.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 20, u.getY(i) * 8.75); }
    const vifs = [0xff4fa8, 0x3ad8ff, 0xffe14d].map(neon), murs = [0x3a2aa0, 0x5a2aa8, 0x2a3ab0].map((c, i) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.2, emissive: 0xffffff, emissiveMap: fenetres(20 + i), emissiveIntensity: 0.9 }));
    for (let i = 0; i < 80; i++) a.ajouter(bloc(0.3, 0.3, 0.3, 0), vifs[i % 3], -55 + r() * 110, 4 + r() * 20, -30 - r() * 15);
    for (let i = 0; i < 42; i++) { const h = 1.5 + Math.floor(r() * 5) * 1.5, x = -84 + i * 3.2, z = -24 - r() * 6; a.ajouter(bloc(2.6, h, 2.6, 0.05, 2.6), murs[i % 3], x, h / 2, z); a.ajouter(bloc(2.7, 0.14, 2.7, 0.03), vifs[i % 2], x, h, z); }
    // deuxième rangée de tours, plus loin et plus hautes, avec des antennes
    for (let i = 0; i < 34; i++) { const h = 7 + r() * 10, x = -98 + i * 4.8, z = -40 - r() * 9; a.ajouter(bloc(3.6, h, 3.6, 0.05, 2.6), murs[(i + 1) % 3], x, h / 2, z); a.ajouter(bloc(3.7, 0.16, 3.7, 0.03), vifs[(i + 1) % 2], x, h, z); if (i % 3 === 0) { a.ajouter(bloc(0.12, 2.6, 0.12, 0), murs[0], x, h + 1.3, z); a.ajouter(bloc(0.34, 0.34, 0.34, 0), vifs[i % 2], x, h + 2.7, z); } }
    // arbres en cubes, plots lumineux et nuages en pixels
    const vert = [0x2fd08a, 0x1f9a8a].map((c) => mat(c, { emissive: c, emissiveIntensity: 0.25, roughness: 0.5 })), tronc = mat(0x6a3ab0);
    for (const [x, z, k] of [[-17, -8, 1.1], [-12.4, -11, 1.4], [-7.8, -8.6, 0.9], [8.4, -10.5, 1.3], [12.8, -8.2, 1], [17.2, -11.4, 1.5], [-23, -12, 1.4], [23, -9, 1.1], [-31, -9, 1.2], [31, -11, 1.4], [37, -8.6, 1], [-37, -11, 1.3]]) {
      a.ajouter(bloc(0.45 * k, 1.5 * k, 0.45 * k, 0), tronc, x, 0.75 * k, z);
      for (const [dx, y, dz, q, c] of [[0, 2, 0, 1.7, 0], [0.5, 2.7, 0.3, 1.1, 1], [-0.55, 2.55, 0.2, 0.95, 1], [0, 3.2, 0, 0.9, 0]]) a.ajouter(bloc(q * k, q * k * 0.8, q * k, 0.02), vert[c], x + dx * k, y * k, z + dz * k);
    }
    for (let x = -46; x <= 46; x += 4) { a.ajouter(bloc(0.4, 0.5, 0.4, 0.04), murs[1], x, 0.25, -4.6); a.ajouter(bloc(0.3, 0.12, 0.3, 0.02), vifs[(x / 4 + 46) & 1], x, 0.56, -4.6); }
    const nu = mat(0x9a86e8, { emissive: 0x7a5ae0, emissiveIntensity: 0.45 });
    for (const [x, y] of [[-26, 13], [-7, 16.5], [12, 13.8], [29, 17]]) for (const [dx, dy, l, h] of [[0, 0, 6, 1], [-0.5, 1, 4, 1], [0.5, 2, 2, 1], [1.6, 1, 2, 0.5]]) a.ajouter(bloc(l, h, 1.2, 0), nu, x + dx, y + dy, -34);
    s.add(a.finir({ ombres: false }));

    // une grosse planète avec son anneau, des étoiles, des pixels qui montent, et des faisceaux de lumière
    const pl = new THREE.Group(), tex = texCanvas(256, 128, (g) => { const q = alea(5); for (let y = 0; y < 128; y += 8) { g.fillStyle = ['#ff7ab8', '#ff9a6a', '#d85ad0', '#ffb86a'][(q() * 4) | 0]; g.fillRect(0, y, 256, 8); } g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 26; i++) g.fillRect(((q() * 32) | 0) * 8, ((q() * 16) | 0) * 8, 24, 8); });
    tex.magFilter = THREE.NearestFilter;
    pl.add(new THREE.Mesh(new THREE.SphereGeometry(6, 40, 28), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.8, fog: false })));
    const an = new THREE.Mesh(new THREE.RingGeometry(7.6, 10.4, 72), new THREE.MeshBasicMaterial({ color: 0x8adfff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false })); an.rotation.x = 1.25; pl.add(an);
    pl.position.set(17, 21, -62); pl.rotation.z = 0.35; s.add(pl, halo(0xff6ac0, 34, 17, 21, -63, 0.35));
    const et = Array.from({ length: 420 }, () => { const q = r() * 5; return { x: -95 + r() * 190, y: 9 + r() * 60, z: -72, s: 0.09 + r() * r() * 0.3, c: q < 1 ? 0x3ad8ff : q < 2 ? 0xff8ad0 : 0xffffff }; });
    s.add(instances(new THREE.PlaneGeometry(1, 1), neon(0xffffff), et, { recoit: false }));
    s.add(flottants(170, { zone: [50, 10, 24], centre: [0, 5, -7], taille: 0.09, couleurs: [0x3ad8ff, 0xff4fa8], vitesse: [0.1, 0.7, 0], scintille: 0.6, force: 1.5 }));
    s.add(rayons([[-20, -0.35, 0.22], [-6, 0.25, 0.16], [9, -0.28, 0.2], [24, 0.3, 0.2]].map(([x, incline, force]) => ({ x, y: 13, z: -33, l: 4, h: 32, incline: Math.PI + incline, force })), 0x9a7aff));
  }
}
