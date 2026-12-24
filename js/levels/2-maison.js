import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat, basic, mesh, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc, sculpter, tour } from '../engine/formes.js';
import { lumiereDe } from '../engine/ciel.js';
import { alea } from '../engine/textures.js';
import { instances, tableau, T } from '../models/decor.js';
import { flottants, plante, toiles } from '../models/details.js';
import { GEOS as G, creerGiga } from '../models/personnages.js';

// Niveau 2 — dans la maison (le décor « bibliothèque » du jeu de Sacha).
// Défi : aller voir Giga. Gobo s'étonne : « Un voleur a volé ! »
export class Maison extends Niveau {
  static titre = 'Dans la maison';
  static icone = '📚';
  static consigne = 'Va voir <b>Giga</b> au fond de la pièce.';
  static musique = 'calme';

  creer() {
    const s = this.scene, r = alea(202);
    s.background = new THREE.Color(0x2a1a1e);
    // Lumière chaude d'intérieur ; le soleil entre par la grande fenêtre
    this.lumiereInterieure();
    this.lumieres({ ambiance: 0.85, ciel: 0xfff6ee, sol: 0xb08a7a, douce: 0.9, soleil: 0xffe2b4, force: 2.1, dir: [5, 9, 8], zone: 34, centre: [0, 0, 0] });
    const lampe = new THREE.PointLight(0xffc070, 38, 16, 1.8);
    lampe.position.set(2, 5.2, 1);
    s.add(lampe);

    const a = new Assemblage();
    const bois = mat(0x9a6233, { tex: 'bois', relief: 1.3, roughness: 0.55 });
    const boisClair = mat(0xe39a3c, { tex: 'bois', relief: 1.2, roughness: 0.5 });
    const boisF = mat(0x5e3819, { tex: 'bois', relief: 1.3, roughness: 0.5 });
    const creme = mat(0xfff4e6, { roughness: 0.5 });
    const laiton = mat(0xe0b04a, { roughness: 0.25, metalness: 0.85 });

    // Parquet ciré
    a.ajouter(bloc(27, 0.5, 26, 0, T.parquet), mat(0xb87848, { tex: 'parquet', relief: 0.9, roughness: 0.38 }), 0, -0.25, 6);
    // Murs roses avec des ronds (comme le dessin), soubassement en bois et plinthes
    const texMur = texCanvas(512, 512, (g, w, h) => {
      g.fillStyle = '#dfa3ab'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 8; i += 2) g.fillRect(i * 64, 0, 64, h);
      for (const [x, y] of [[128, 128], [384, 384], [384, 128], [128, 384]]) {
        g.fillStyle = '#ecc0c4'; g.beginPath(); g.arc(x, y, 58, 0, 7); g.fill();
        g.strokeStyle = '#f8dcdc'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 45, 0, 7); g.stroke();
        g.fillStyle = '#dfa3ab'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.047) * 20, y + Math.sin(k * 1.047) * 20, 13, 7, k * 1.047, 0, 7); g.fill(); }
      }
    });
    texMur.wrapS = texMur.wrapT = THREE.RepeatWrapping;
    const papier = new THREE.MeshStandardMaterial({ map: texMur, roughness: 0.85 });
    const murs = new Assemblage(); // à part : les murs ne font pas d'ombre dans la pièce
    // mur du fond, où est accrochée la fenêtre
    murs.ajouter(bloc(26, 9, 0.3, 0, 3), papier, 0, 4.5, -7.15);
    murs.ajouter(bloc(0.3, 9, 26, 0, 3), papier, -13, 4.5, 5.9); murs.ajouter(bloc(0.3, 9, 26, 0, 3), papier, 13, 4.5, 5.9);
    murs.ajouter(bloc(26, 1.7, 0.12, 0.02, T.bois), creme, 0, 0.85, -6.95); murs.ajouter(bloc(26, 0.14, 0.24, 0.04, T.bois), creme, 0, 1.74, -6.92); murs.ajouter(bloc(26, 0.32, 0.22, 0.05), creme, 0, 0.16, -6.9);
    for (let i = -8; i <= 8; i++) murs.ajouter(bloc(1.15, 1.0, 0.07, 0.03), creme, i * 1.5, 0.98, -6.89);
    for (const sx of [-1, 1]) {
      murs.ajouter(bloc(0.12, 1.7, 26, 0.02), creme, sx * 12.8, 0.85, 5.9); murs.ajouter(bloc(0.24, 0.14, 26, 0.04), creme, sx * 12.77, 1.74, 5.9); murs.ajouter(bloc(0.22, 0.32, 26, 0.05), creme, sx * 12.75, 0.16, 5.9);
      for (let i = 0; i < 16; i++) murs.ajouter(bloc(0.07, 1.0, 1.15, 0.03), creme, sx * 12.74, 0.98, -5.9 + i * 1.5);
    }
    murs.ajouter(bloc(26, 0.35, 0.4, 0.1), creme, 0, 8.7, -6.85);
    s.add(murs.finir({ ombres: false }));

    // Tapis rond à motifs
    const texTapis = texCanvas(1024, 1024, (g, w) => {
      const rond = (q, c) => { g.fillStyle = c; g.beginPath(); g.arc(512, 512, q, 0, 7); g.fill(); };
      rond(512, '#a8322d'); rond(488, '#f0c35a'); rond(462, '#a8322d');
      for (let i = 0; i < 36; i++) { const k = i / 36 * 6.283; g.fillStyle = i % 2 ? '#f0c35a' : '#fff0cf'; g.beginPath(); g.arc(512 + Math.cos(k) * 415, 512 + Math.sin(k) * 415, 23, 0, 7); g.fill(); }
      rond(366, '#e0a83e'); rond(345, '#2f6f7e');
      for (let i = 0; i < 12; i++) { g.save(); g.translate(512, 512); g.rotate(i / 12 * 6.283); g.fillStyle = i % 2 ? '#f0c35a' : '#e7734a'; g.beginPath(); g.ellipse(225, 0, 96, 34, 0, 0, 7); g.fill(); g.restore(); }
      rond(118, '#a8322d'); rond(92, '#fff0cf'); rond(58, '#e0a83e');
    });
    const tapis = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.06, 0.06, 64), [mat(0x8e2a26, { tex: 'tissu' }), new THREE.MeshStandardMaterial({ map: texTapis, normalMap: mat(0xffffff, { tex: 'tissu' }).normalMap, roughness: 1 }), mat(0x8e2a26, { tex: 'tissu' })]);
    tapis.scale.z = 0.68; tapis.position.set(2, 0.03, 1); tapis.receiveShadow = true; s.add(tapis);

    // Étagères orange remplies de livres de toutes les couleurs
    this.livres = [];
    this.etagere(a, r, boisClair, bois, -9.5, -6.2);
    this.etagere(a, r, boisClair, bois, 9.5, -6.2);
    this.etagere(a, r, boisClair, bois, -12.1, -1, Math.PI / 2);
    const blivre = mat(0xffffff, { roughness: 0.6 }); s.add(instances(bloc(1, 1, 1, 0.09), blivre, this.livres, { ombre: true }));
    s.add(instances(bloc(1.02, 0.045, 0.6, 0.0), mat(0xf6d27a, { roughness: 0.3, metalness: 0.6 }), this.livres.flatMap((l) => [0.3, -0.32].map((k) => ({ ...l, c: null, y: l.y + l.sy * k, sy: 1 }))).map(({ c, ...l }) => ({ ...l, sz: l.sz * 1.68 }))));

    // Les dessins de Sacha accrochés au mur !
    const t1 = tableau('assets/dessins/maison-colline.svg', 3.2, 2.4);
    t1.position.set(-2.9, 5.0, -6.85); s.add(t1);
    const t2 = tableau('assets/dessins/giga-robot.svg', 2.2, 2.2);
    t2.position.set(0.9, 5.0, -6.85); s.add(t2);

    // La grande fenêtre, son rideau et la lumière du dehors
    const dehors = texCanvas(256, 256, (g, w, h) => {
      const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#5fb0f5'); d.addColorStop(0.7, '#dff3ff'); g.fillStyle = d; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; for (const [x, y, q] of [[60, 70, 20], [84, 62, 26], [112, 72, 20], [190, 110, 15], [208, 106, 18]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
      g.fillStyle = '#5fae3a'; g.beginPath(); g.ellipse(70, 262, 130, 80, 0, 0, 7); g.fill(); g.fillStyle = '#7cc64a'; g.beginPath(); g.ellipse(210, 270, 120, 74, 0, 0, 7); g.fill();
    });
    const vue = mesh(new THREE.PlaneGeometry(2.7, 3), new THREE.MeshBasicMaterial({ map: dehors }), 4.9, 4.7, -6.97, s); vue.material.color.multiplyScalar(1.25);
    for (const k of [-1, 1]) { a.ajouter(bloc(0.2, 3.4, 0.25, 0.04, T.bois), creme, 4.9 + k * 1.42, 4.7, -6.88); a.ajouter(bloc(3.04, 0.2, 0.25, 0.04, T.bois), creme, 4.9, 4.7 + k * 1.58, -6.88); }
    a.ajouter(bloc(0.09, 3, 0.12, 0.02), creme, 4.9, 4.7, -6.9); a.ajouter(bloc(2.7, 0.09, 0.12, 0.02), creme, 4.9, 5.2, -6.9); a.ajouter(bloc(3.4, 0.14, 0.55, 0.05), creme, 4.9, 3.0, -6.75);
    a.ajouter(new THREE.CylinderGeometry(0.055, 0.055, 4.4, 12), laiton, 4.9, 6.65, -6.55, { rz: Math.PI / 2 }); for (const k of [-1, 1]) a.ajouter(G.sphere, laiton, 4.9 + k * 2.2, 6.65, -6.55, { s: 0.12 });
    for (const k of [-1, 1]) { // rideaux plissés
      const g = new THREE.PlaneGeometry(0.95, 3.9, 40, 12);
      sculpter(g, (v) => { const h = (v.y + 1.95) / 3.9, serre = 1 - 0.32 * Math.exp(-((h - 0.38) ** 2) * 22); v.z = Math.sin(v.x * 34) * 0.075; v.x = v.x * serre + k * (1 - serre) * 0.42; });
      a.ajouter(g, mat(0x2f7f86, { tex: 'tissu', side: THREE.DoubleSide, roughness: 0.9 }), 4.9 + k * 1.75, 4.65, -6.5);
    }
    // Des livres qui traînent, une plante, une toile d'araignée dans le coin, et la poussière dans la lumière
    const dos = [0xc0392f, 0x2f7f86, 0xe0a83e, 0x4a5fb0, 0x5a9a4a].map((c) => mat(c, { roughness: 0.6 })), page = mat(0xfff6e2);
    const livre = (x, y, z, ry, k) => { a.ajouter(bloc(0.62, 0.05, 0.86, 0.015), dos[k], x, y + 0.025, z, { ry }); a.ajouter(bloc(0.56, 0.1, 0.8, 0.01), page, x, y + 0.1, z, { ry }); a.ajouter(bloc(0.62, 0.05, 0.86, 0.015), dos[k], x, y + 0.17, z, { ry }); };
    for (let i = 0; i < 5; i++) livre(-6.6, i * 0.2, -4.9, 0.3 + i * 0.5, i); for (let i = 0; i < 3; i++) livre(11.4, i * 0.2, -1.5, 1 + i * 0.4, 4 - i);
    livre(-5.4, 0, -3.4, 1.1, 1); livre(7.6, 0, -4.6, 0.5, 0);
    for (const k of [-1, 1]) a.ajouter(bloc(0.5, 0.03, 0.66, 0.01), page, -8.2 + k * 0.24, 0.08, -2.2, { rz: k * 0.16 }); // un livre ouvert
    plante(a, -11.6, 3.2, { h: 1.7, pot: 0xd8703f });
    s.add(toiles([[-12.8, 8.5, -6.9, 2.4], [12.8, 8.5, -6.85, 2, -Math.PI / 2]]));
    s.add(flottants(90, { zone: [18, 6, 9], centre: [2, 3.2, -1], taille: 0.035, couleurs: [0xffe6b0, 0xffffff], vitesse: [0.06, 0.04, 0.03], force: 0.8 }));
    // Rayon de soleil qui traverse la pièce, avec des poussières qui flottent
    const texRayon = texCanvas(64, 128, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(255,240,200,.55)'); d.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = d; g.fillRect(0, 0, w, h); });
    for (let i = 0; i < 3; i++) {
      const f = new THREE.PlaneGeometry(2.4, 7.5); sculpter(f, (v) => { v.x *= v.y < 0 ? 1.7 : 1; });
      const m = mesh(f, new THREE.MeshBasicMaterial({ map: texRayon, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 4.2 - i * 0.25, 2.9, -4.2 + i * 0.3, s);
      m.rotation.set(-0.75, 0, -0.2); m.renderOrder = 3;
    }

    // Table avec livres, lampe et globe ; chaise
    const pied = [[0.0001, 0], [0.07, 0], [0.09, 0.12], [0.055, 0.3], [0.085, 0.7], [0.06, 1.1], [0.1, 1.38], [0.0001, 1.4]];
    a.ajouter(bloc(3.2, 0.16, 1.7, 0.06, T.bois), bois, 5.5, 1.5, -3.5); a.ajouter(bloc(2.8, 0.22, 1.35, 0.03, T.bois), boisF, 5.5, 1.33, -3.5);
    for (const [x, z] of [[4.2, -4.1], [6.8, -4.1], [4.2, -2.9], [6.8, -2.9]]) a.ajouter(tour(pied, 16), bois, x, 0, z);
    const couv = [0x2f7de1, 0xd23b3b, 0x2b9b63]; couv.forEach((c, i) => { a.ajouter(bloc(0.85, 0.14, 0.6, 0.03), mat(c, { roughness: 0.5 }), 5.1, 1.66 + i * 0.145, -3.5, { ry: 0.3 + i * 0.35 }); a.ajouter(bloc(0.82, 0.1, 0.6, 0.01), creme, 5.12, 1.66 + i * 0.145, -3.485, { ry: 0.3 + i * 0.35 }); });
    a.ajouter(tour([[0.24, 0], [0.22, 0.05], [0.06, 0.1], [0.05, 0.5], [0.0001, 0.52]], 24), laiton, 6.5, 1.58, -3.75);
    a.ajouter(G.sphere, mat(0x4aa3d8, { roughness: 0.3 }), 6.5, 2.35, -3.75, { s: 0.33 });
    for (const [t, p] of [[0.4, 0.3], [1.7, -0.2], [2.9, 0.35], [4.2, -0.35], [5.3, 0.1]]) a.ajouter(G.sphereBas, mat(0x64b04a), 6.5 + Math.cos(t) * 0.24, 2.35 + p * 0.5, -3.75 + Math.sin(t) * 0.24, { s: [0.13, 0.14, 0.13] });
    a.ajouter(new THREE.TorusGeometry(0.4, 0.022, 8, 40, 4), laiton, 6.5, 2.35, -3.75, { rz: 1.2 });
    a.ajouter(bloc(1, 0.12, 1, 0.05, T.bois), bois, 7.6, 0.95, -1.7); a.ajouter(bloc(0.88, 0.12, 0.88, 0.06), mat(0xc0453a, { tex: 'tissu' }), 7.6, 1.05, -1.7);
    for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) a.ajouter(bloc(0.1, 0.95, 0.1, 0.03, T.bois), bois, 7.6 + x, 0.47, -1.7 + z);
    for (const x of [-0.4, 0.4]) a.ajouter(bloc(0.1, 1.5, 0.1, 0.03, T.bois), bois, 7.6 + x, 1.7, -2.12); for (const y of [1.55, 1.95, 2.35]) a.ajouter(bloc(0.8, 0.2, 0.07, 0.03, T.bois), bois, 7.6, y, -2.12);

    // Suspension au-dessus du tapis
    a.ajouter(new THREE.CylinderGeometry(0.02, 0.02, 3, 6), boisF, 2, 7.6, 1);
    a.ajouter(new THREE.LatheGeometry([[0.12, 0.5], [0.35, 0.42], [0.72, 0.12], [0.8, 0]].map((q) => new THREE.Vector2(...q)), 36), mat(0x2f7f86, { side: THREE.DoubleSide, roughness: 0.35 }), 2, 5.7, 1);
    a.ajouter(G.sphere, basic(0xffe2a8, { lueur: 2.2 }), 2, 5.72, 1, { s: 0.22 });

    // Plante verte dans son pot
    a.ajouter(tour([[0.0001, 0], [0.36, 0], [0.48, 0.65], [0.54, 0.68], [0.54, 0.8], [0.44, 0.8], [0.42, 0.7], [0.0001, 0.7]], 32), mat(0xd9703a, { tex: 'enduit', roughness: 0.7 }), 11.4, 0, -4.4);
    const feuille = mat(0x3f9d3f, { side: THREE.DoubleSide, roughness: 0.4 });
    for (let i = 0; i < 17; i++) {
      const g = new THREE.PlaneGeometry(0.36, 1.7, 4, 10), t = i * 2.4, pl = 0.35 + r() * 0.75;
      sculpter(g, (v) => { const k = (v.y + 0.85) / 1.7; v.x *= Math.sin(Math.PI * Math.min(1, k * 0.93 + 0.05)); v.z = k * k * pl * 1.2 - Math.abs(v.x) * 0.3; v.y = k * 1.7 * (1 - k * pl * 0.35); });
      a.ajouter(g, feuille, 11.4, 0.65, -4.4, { ry: t, s: 0.8 + r() * 0.5 });
    }
    s.add(a.finir());

    // Giga
    this.giga = creerGiga();
    this.giga.objet.position.set(7, 0, 1);
    this.giga.objet.rotation.y = -Math.PI / 2;
    this.giga.objet.scale.setScalar(1.25);
    s.add(this.giga.objet);

    // Gobo entre par la gauche (un peu plus grand ici, comme dans Scratch)
    s.add(this.hero.objet);
    this.hero.placer(-10, 0, 1.5, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -11, maxX: 11.5, minZ: -4.5, maxZ: 4 }, profondeur: true });
    this.placerCamera(new THREE.Vector3(-4, 6, 15), new THREE.Vector3(-2, 1.5, 0));
    this.rencontre = false;
  }

  // Les objets brillants reflètent une pièce chaude avec une fenêtre claire
  lumiereInterieure() {
    const g = new THREE.Group();
    const face = (c, x, y, z, l, h, p) => { const m = mesh(G.boite, basic(c[0], { lueur: c[1] }), x, y, z, g); m.scale.set(l, h, p); };
    face([0xb58a78, 0.75], 0, 14, 0, 40, 1, 40); face([0x7a4a30, 0.6], 0, -4, 0, 40, 1, 40);
    face([0xb07a80, 0.7], 0, 5, -18, 40, 20, 1); face([0xc99a80, 0.8], 0, 5, 18, 40, 20, 1); face([0xa87078, 0.7], -18, 5, 0, 1, 20, 40); face([0xa87078, 0.7], 18, 5, 0, 1, 20, 40);
    face([0xdff0ff, 5], 8, 8, -17, 7, 8, 1); face([0xffd9a0, 4], -6, 12, 6, 6, 1, 6);
    const env = lumiereDe(this.game.renderer, g);
    this.aLiberer.push(env); this.scene.environment = env.texture;
  }

  etagere(a, r, clair, fonce, x, z, ry = 0) {
    const co = Math.cos(ry), si = Math.sin(ry);
    const pose = (geo, m, px, py, pz) => a.ajouter(geo, m, x + px * co + pz * si, py, z - px * si + pz * co, { ry });
    pose(bloc(5, 7.2, 0.1, 0, T.bois), fonce, 0, 3.6, -0.42);
    for (const sx of [-2.5, 2.5]) pose(bloc(0.22, 7.2, 1.05, 0.04, T.bois), clair, sx, 3.6, 0);
    pose(bloc(5.5, 0.28, 1.25, 0.08, T.bois), clair, 0, 7.3, 0.04); pose(bloc(5.3, 0.2, 1.15, 0.05, T.bois), clair, 0, 7.05, 0.02);
    pose(bloc(5.3, 0.4, 1.15, 0.05, T.bois), clair, 0, 0.2, 0.02);
    const couleurs = [0x2f7de1, 0xd93a3a, 0x2bab6a, 0xf5bd34, 0x8250cc, 0x2bb5c8, 0xf0703a, 0x4c4f66, 0xe8d9b8];
    for (let rang = 0; rang < 4; rang++) {
      const y = 0.9 + rang * 1.7;
      pose(bloc(5, 0.14, 1, 0.03, T.bois), clair, 0, y - 0.08, 0);
      let bx = -2.3;
      while (bx < 2.05) {
        const l = 0.15 + r() * 0.17, h = 0.8 + r() * 0.5, penche = r() < 0.07 ? 0.2 : 0, pz = 0.02 + r() * 0.1;
        const px = bx + l / 2 + penche * 0.5;
        this.livres.push({ x: x + px * co + pz * si, y: y + h / 2, z: z - px * si + pz * co, ry, rz: penche, sx: l, sy: h, sz: 0.7, c: couleurs[(r() * couleurs.length) | 0] });
        bx += l + 0.012 + penche * 1.3;
        if (r() < 0.07) { // un petit objet entre deux livres
          bx += 0.12;
          if (r() < 0.5) pose(tour([[0.0001, 0], [0.12, 0], [0.19, 0.18], [0.1, 0.4], [0.13, 0.5], [0.0001, 0.5]], 20), mat(couleurs[(r() * 8) | 0], { roughness: 0.2 }), bx + 0.2, y, 0.05);
          else pose(new THREE.SphereGeometry(0.2, 20, 14), mat(0xe0b04a, { roughness: 0.25, metalness: 0.85 }), bx + 0.2, y + 0.19, 0.05);
          bx += 0.5;
        }
      }
    }
  }

  demarrer() { this.objectif('Va voir Giga →'); }

  update(dt) {
    this.giga.anim(dt, {});
    // poussières dorées dans le rayon de soleil
    if (Math.random() < dt * 5) this.fx.jet(new THREE.Vector3(1 + Math.random() * 6, 1 + Math.random() * 4, -5 + Math.random() * 5), { n: 1, forme: 'poussiere', couleurs: [0xfff0c0], vitesse: 0.15, haut: 0, gravite: -0.02, vie: 5, taille: 0.13 });
    this.suivreCamera(this.hero.pos, new THREE.Vector3(1.5, 5, 13), dt, 3, new THREE.Vector3(2, 1.2, 0));

    // Dans Scratch : quand Gobo touche Giga, il change de tête et dit « Un voleur a volé ! »
    if (this.enJeu && !this.rencontre && this.hero.touche(this.giga.objet.position, 0.6, 2)) {
      this.rencontre = true;
      this.hero.controle = false;
      this.hero.vel.set(0, 0, 0);
      this.hero.modele.etonne(true);
      this.audio.sfx('surprise');
      this.audio.voix('un-voleur-a-vole');
      this.hud.bulle(this.hero.objet, 'Un voleur a volé !', 2.6, 2);
      this.objectif('');
      this.apres(2.6, () => this.gagner());
    }
    if (this.rencontre) {
      // Gobo et Giga se regardent
      this.giga.objet.rotation.y = Math.atan2(this.hero.pos.x - this.giga.objet.position.x, this.hero.pos.z - this.giga.objet.position.z);
    }
  }
}
