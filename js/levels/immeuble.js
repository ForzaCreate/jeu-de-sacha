import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { basic, mat, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { creerVille } from '../models/bureau.js';
import { T } from '../models/decor.js';
import { cadre, classeur, etagereBureau, flottants, fontaineEau, horloge, plafonnier, plante, rayons } from '../models/details.js';
import { alea } from '../engine/textures.js';

// Les dessins accrochés aux murs
function dessinTableau(g, l, h) {
  g.fillStyle = '#fbfcff'; g.fillRect(0, 0, l, h); g.lineCap = 'round'; g.lineWidth = 6;
  g.fillStyle = '#e0463c'; g.font = '700 46px Fredoka, sans-serif'; g.fillText('PLAN DE LA MISSION', 40, 62);
  g.strokeStyle = '#2f6fd0'; g.strokeRect(50, 200, 90, 120); g.strokeRect(70, 250, 34, 70); g.beginPath(); g.moveTo(40, 200); g.lineTo(95, 140); g.lineTo(150, 200); g.stroke();
  g.strokeStyle = '#3aa05a'; g.setLineDash([16, 16]); g.beginPath(); g.moveTo(170, 270); g.bezierCurveTo(260, 130, 330, 360, 450, 230); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#ffb42a'; g.beginPath(); g.moveTo(300, 130); g.quadraticCurveTo(345, 215, 300, 222); g.quadraticCurveTo(255, 215, 300, 130); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(291, 196, 5, 0, 7); g.arc(309, 196, 5, 0, 7); g.fill();
  g.strokeStyle = '#e0463c'; g.beginPath(); g.moveTo(465, 205); g.lineTo(515, 255); g.moveTo(515, 205); g.lineTo(465, 255); g.stroke();
  [['#ffe98a', 560, 60], ['#ffb8d0', 580, 180], ['#a8e8c0', 545, 270]].forEach(([c, x, y], i) => { g.save(); g.translate(x, y); g.rotate((i - 1) * 0.08); g.fillStyle = c; g.fillRect(0, 0, 80, 76); g.fillStyle = 'rgba(40,40,80,.45)'; for (let k = 0; k < 4; k++) g.fillRect(10, 14 + k * 14, 58 - k * 9, 5); g.restore(); });
}
function dessinAffiche(g, l, h) {
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#3a5ad8'); d.addColorStop(1, '#8a4ad0'); g.fillStyle = d; g.fillRect(0, 0, l, h);
  g.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(l / 2, h * 0.55); g.arc(l / 2, h * 0.55, 400, i * 0.5236, i * 0.5236 + 0.26); g.fill(); }
  g.fillStyle = '#ffb42a'; g.beginPath(); g.moveTo(l / 2 + 10, 70); g.bezierCurveTo(l / 2 + 40, 150, l / 2 + 85, 190, l / 2 + 55, 255); g.quadraticCurveTo(l / 2, 300, l / 2 - 55, 255); g.bezierCurveTo(l / 2 - 85, 190, l / 2 - 20, 150, l / 2 + 10, 70); g.fill();
  for (const k of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(l / 2 + k * 24, 210, 17, 0, 7); g.fill(); g.fillStyle = '#4a2410'; g.beginPath(); g.arc(l / 2 + k * 22, 212, 9, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '700 38px Fredoka, sans-serif'; g.fillText('COURAGE !', l / 2, h - 34);
}
function dessinPaysage(g, l, h) {
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#ff9a6a'); d.addColorStop(0.6, '#ffe0a0'); g.fillStyle = d; g.fillRect(0, 0, l, h); g.fillStyle = '#fff3c8'; g.beginPath(); g.arc(l * 0.68, h * 0.42, 34, 0, 7); g.fill();
  [['#9a6ab0', 0.52, 46], ['#5a6aa8', 0.66, 34], ['#2f5a6a', 0.82, 22]].forEach(([c, y, a], i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= l; x += 6) g.lineTo(x, h * y - Math.abs(Math.sin(x * 0.012 * (i + 1.4) + i)) * a); g.lineTo(l, h); g.fill(); });
}

// Une grande pièce dans un immeuble, avec la ville derrière les fenêtres (le bureau, les deux combats contre le ninja).
export class Immeuble extends Niveau {
  // z = le mur du fond. trous = [{ x, l, y0, y1, porte }] : les fenêtres et la porte, de gauche à droite.
  creerPiece({ z = -7, trous = [], mur = 0xd9e2f2, sol = 0x7f8fc0, devant = 16, meubles = null } = {}) {
    const s = this.scene, a = new Assemblage(), L = 80, H = 18;
    this.ciel({ haut: '#2f86e0', milieu: '#86c8f6', bas: '#eaf7ff', sol: '#9aa8c0', soleil: [-5, 7, -6], nuages: 0.45 });
    s.fog = new THREE.Fog(0xcfe4fa, 45, 140);
    this.lumieres({ ambiance: 0.75, ciel: 0xffffff, sol: 0xb9a890, douce: 0.7, soleil: 0xfff4e0, force: 2.2, dir: [-5, 10, 9], zone: 42 });
    const mMur = mat(mur, { tex: 'enduit', relief: 0.6 }), blanc = mat(0xffffff, { roughness: 0.4 });
    const pan = (x0, x1, y0, y1) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) a.ajouter(bloc(x1 - x0, y1 - y0, 0.5, 0, T.enduit), mMur, (x0 + x1) / 2, (y0 + y1) / 2, z); };
    a.ajouter(bloc(L, 0.6, devant - z + 2, 0, 4), this.moquette(sol), 0, -0.3, (devant + z - 2) / 2);
    let x = -L / 2;
    for (const t of trous) {
      const g = t.x - t.l / 2, d = t.x + t.l / 2;
      pan(x, g, 0, H); pan(g, d, 0, t.y0); pan(g, d, t.y1, H); x = d;
      if (t.porte) continue;
      for (const k of [g, d]) a.ajouter(bloc(0.18, t.y1 - t.y0 + 0.3, 0.7, 0.04), blanc, k, (t.y0 + t.y1) / 2, z);
      for (const y of [t.y0, t.y1]) a.ajouter(bloc(t.l + 0.3, 0.18, 0.7, 0.04), blanc, t.x, y, z);
    }
    pan(x, L / 2, 0, H);
    const plinthe = mat(0x5b6aa0); x = -L / 2;
    for (const t of [...trous.filter((q) => q.porte), { x: L / 2, l: 0 }]) { const d = t.x - t.l / 2; a.ajouter(bloc(d - x, 0.3, 0.6, 0.05), plinthe, (x + d) / 2, 0.15, z + 0.1); x = t.x + t.l / 2; }
    this.meubler(a, z, trous, meubles);
    s.add(a.finir());
    // le mur derrière nous, avec ses fenêtres : on ne le voit que de l'autre côté de la pièce
    const vis = new THREE.Mesh(new THREE.PlaneGeometry(L, H), mat(mur, { roughness: 0.9 })); vis.position.set(0, H / 2, devant + 1); vis.rotation.y = Math.PI; s.add(vis);
    for (let i = -3; i <= 3; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 4.4), basic(0xbfe2fb)); f.position.set(3.4 + i * 7, 4.2, devant + 0.9); f.rotation.y = Math.PI; s.add(f); }
    this.ville = creerVille(z - 32); s.add(this.ville);
  }

  // Moquette en carrés, avec ses petites boucles de laine
  moquette(sol) {
    const c = new THREE.Color(sol), t = texCanvas(512, 512, (g) => {
      const r = alea(33), clair = [1, 0.9, 0.93, 1.05];
      for (let i = 0; i < 4; i++) { g.fillStyle = `#${c.clone().multiplyScalar(clair[i]).getHexString()}`; g.fillRect((i % 2) * 256, (i >> 1) * 256, 256, 256); }
      for (let i = 0; i < 15000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(10,15,50,.09)'; const x = r() * 512, y = r() * 512, h = ((x >> 8) + (y >> 8)) % 2; g.fillRect(x, y, h ? 7 : 2, h ? 2 : 7); }
      g.strokeStyle = 'rgba(15,20,60,.28)'; g.lineWidth = 2; for (const k of [0, 256]) { g.strokeRect(k, -4, 256, 520); g.strokeRect(-4, k, 520, 256); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 1, normalMap: mat(0xffffff, { tex: 'tissu' }).normalMap, normalScale: new THREE.Vector2(0.5, 0.5) });
  }

  // Un vrai bureau : lambris, radiateurs, stores, lampes, plantes, étagères, classeurs, tableaux, horloge, poussière au soleil.
  // meubles = [[quoi, x], …] posés contre le mur du fond
  meubler(a, z, trous, meubles) {
    const s = this.scene, f = z + 0.25, panneau = mat(0xf2f5fc, { roughness: 0.55 }), alu = mat(0xc4ccde, { metalness: 0.5, roughness: 0.4 }), store = mat(0xeef1f8, { roughness: 0.6 }), dalle = mat(0xe8ecf6, { tex: 'enduit', relief: 0.5 });
    const gene = (x, l = 0.7) => trous.some((t) => t.porte && Math.abs(t.x - x) < t.l / 2 + l);
    // lambris en bas du mur
    for (let x = -30; x < 31; x += 1.5) if (!gene(x, 1)) a.ajouter(bloc(1.32, 1.05, 0.08, 0.03), panneau, x, 0.92, f + 0.02);
    let x0 = -32; for (const t of [...trous.filter((q) => q.porte), { x: 32, l: 0 }]) { const d = t.x - t.l / 2 - (t.l ? 0.4 : 0); a.ajouter(bloc(d - x0, 0.12, 0.2, 0.04), panneau, (x0 + d) / 2, 1.55, f + 0.05); x0 = t.x + t.l / 2 + 0.4; }
    for (const t of trous) {
      if (t.porte) continue;
      a.ajouter(bloc(t.l + 0.7, 0.12, 0.75, 0.04), panneau, t.x, t.y0 - 0.06, f + 0.25);                       // rebord
      a.ajouter(bloc(0.09, t.y1 - t.y0, 0.12, 0.02), panneau, t.x, (t.y0 + t.y1) / 2, z); a.ajouter(bloc(t.l, 0.09, 0.12, 0.02), panneau, t.x, t.y0 + (t.y1 - t.y0) * 0.68, z);
      if (t === this.sansStore) continue;
      a.ajouter(bloc(t.l + 0.2, 0.2, 0.3, 0.05), alu, t.x, t.y1 + 0.12, f + 0.12); for (let i = 0; i < 7; i++) a.ajouter(bloc(t.l, 0.025, 0.17, 0.005), store, t.x, t.y1 - 0.06 - i * 0.13, f + 0.12, { rx: 0.5 });
      if (t.y0 > 1.8) { for (let i = 0; i < 15; i++) a.ajouter(bloc(0.14, 0.95, 0.16, 0.05), store, t.x - 1.4 + i * 0.2, 0.92, f + 0.28); a.ajouter(bloc(3.1, 0.07, 0.2, 0.02), store, t.x, 1.42, f + 0.28); }  // radiateur
    }
    // plafond à dalles et ses lampes (à part : il ne doit pas faire d'ombre dans la pièce)
    const p = new Assemblage();
    p.ajouter(bloc(62, 0.3, 24, 0), dalle, 0, 11.6, z + 12); for (let x = -30; x <= 30; x += 2) p.ajouter(bloc(0.07, 0.05, 24, 0), alu, x, 11.43, z + 12); for (let k = 0; k < 12; k++) p.ajouter(bloc(62, 0.05, 0.07, 0), alu, 0, 11.43, z + 0.5 + k * 2);
    for (let x = -21; x <= 21; x += 7) for (const k of [2.6, 9]) plafonnier(p, x, 8.6, z + k, 3.2);
    s.add(p.finir({ ombres: false }));

    const poser = {
      plante: (x) => plante(a, x, f + 0.75, { h: 1.7, graine: Math.abs(Math.round(x)) + 2, pot: Math.round(x) % 2 ? 0xf2f4fa : 0xf0a03a }),
      classeur: (x) => { classeur(a, x, f + 0.55); classeur(a, x + 1.14, f + 0.55, { couleur: 0xd9604a, tiroirs: 3 }); },
      etagere: (x) => etagereBureau(a, x, f + 0.42, { graine: Math.abs(Math.round(x)) + 1 }),
      eau: (x) => fontaineEau(a, x, f + 0.55),
      horloge: (x) => s.add(horloge(x, 7.3, f + 0.08)),
      tableau: (x) => { const c = cadre(4.2, 2.3, dessinTableau, 0xb8c0d4); c.position.set(x, 3.6, f + 0.08); s.add(c); a.ajouter(bloc(3.4, 0.06, 0.24, 0.02), alu, x, 2.32, f + 0.2); ['#e0463c', '#2f6fd0', '#3aa05a'].forEach((k, i) => a.ajouter(bloc(0.32, 0.06, 0.06, 0.02), mat(new THREE.Color(k).getHex()), x - 0.6 + i * 0.5, 2.39, f + 0.2)); },
      affiche: (x) => { const c = cadre(1.7, 2.3, dessinAffiche, 0x3a4468); c.position.set(x, 3.9, f + 0.08); s.add(c); },
      paysage: (x) => { const c = cadre(2.6, 1.8, dessinPaysage, 0xc99a4a); c.position.set(x, 4.2, f + 0.08); s.add(c); },
    };
    for (const [quoi, x] of meubles || []) poser[quoi](x);
    s.add(flottants(120, { zone: [36, 8, 12], centre: [0, 4.4, z + 6], taille: 0.04, couleurs: [0xfff2d0, 0xffffff], vitesse: [0.08, 0.03, 0.02], force: 0.7 }));
    s.add(rayons(trous.filter((t) => !t.porte).flatMap((t) => [-1, 1].map((k) => ({ x: t.x + k * t.l / 4 + 0.8, y: t.y0 + 0.6, z: f + 1.1, l: t.l * 0.42, h: 6.4, incline: 0.32, force: 0.15 })))));
  }
}
