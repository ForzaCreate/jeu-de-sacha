import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat, basic, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc, sculpter, tour, tube } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { buissons, fanions, fleurs, immeuble, instances, volants, T } from '../models/decor.js';
import { caisse, chutes, flottants, plante } from '../models/details.js';
import { GEOS as G, creerZombie, creerBoss, creerSoleil } from '../models/personnages.js';

// Difficulté du défi : c'est ici qu'on la règle.
const REGLAGES = {
  vitesseZombie: 5.5,      // vitesse des premiers zombies (unités par seconde)
  accelerationZombie: 0.15, // un peu plus vite à chaque zombie touché…
  bonusVitesseMax: 3.5,    // …mais jamais plus que ça
  attenteBoss: 1,          // secondes avant que le boss se mette à marcher
  vitesseBoss: 2.2,
};

// Niveau 5 — la ville. Dans Scratch : des zombies arrivent de la droite.
// On clique dessus : ils se transforment en soleil ! Après 15 s arrive le boss zombie
// (15 points de vie : 15 clics). Si un zombie ou le boss touche Gobo : perdu.
export class Ville extends Niveau {
  static titre = 'La ville des zombies';
  static icone = '🧟';
  static consigne = '<b>Clique sur les zombies</b> avant qu’ils touchent Gobo.<br>Puis bats le <b>boss zombie</b> (15 clics) !';
  static musique = 'ville';
  static clics = true;

  creer() {
    const s = this.scene, r = alea(505);
    this.ciel({ haut: '#3a93e6', milieu: '#93cdf6', bas: '#eaf6ff', sol: '#8a6a5a', soleil: [6, 10, 8], nuages: 0.5 });
    s.fog = new THREE.Fog(0xd9ecfb, 45, 170);
    this.lumieres({ ambiance: 0.6, ciel: 0xeaf6ff, sol: 0x9a7060, douce: 0.45, soleil: 0xfff0d8, force: 3.1, dir: [-6, 10, 8], zone: 46, centre: [0, 0, -3] });

    const a = new Assemblage(), loin = new Assemblage();
    // Route rouge-brun usée, caniveaux, trottoirs dallés avec bordure
    const dalle = mat(0xe6d6b6, { tex: 'dalles', relief: 1, roughness: 0.85 }), bordure = mat(0xc9bfae, { tex: 'beton', relief: 0.7 }), fer = mat(0x2f3440, { roughness: 0.45, metalness: 0.6 });
    a.ajouter(bloc(120, 0.5, 9, 0, T.asphalte), mat(0xb0685a, { tex: 'asphalte', relief: 1.2, roughness: 0.9 }), 0, -0.25, 0);
    a.ajouter(bloc(120, 0.5, 3.8, 0, 3), dalle, 0, -0.08, -6.6); a.ajouter(bloc(120, 0.5, 15, 0, 3), dalle, 0, -0.08, 12.2);
    for (let i = -30; i < 30; i++) { a.ajouter(bloc(1.96, 0.5, 0.32, 0.05, T.beton), bordure, i * 2 + 1, -0.06, -4.62); a.ajouter(bloc(1.96, 0.5, 0.32, 0.05, T.beton), bordure, i * 2 + 1, -0.06, 4.62); }
    // peinture au sol, un peu écaillée
    const texPeinture = texCanvas(256, 256, (g, w, h) => { g.fillStyle = '#f7f2e8'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 7, 1 + r() * 3, r() * 3, 0, 7); g.fill(); } });
    const peinture = new THREE.MeshStandardMaterial({ map: texPeinture, transparent: true, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const bande = (l, p, x, z) => a.ajouter(new THREE.PlaneGeometry(l, p).rotateX(-Math.PI / 2), peinture, x, 0.012, z);
    for (let i = 0; i < 6; i++) bande(3.2, 0.7, 3, -3.4 + i * 1.35);
    for (let i = 0; i < 20; i++) bande(2, 0.15, -50 + i * 5, 4.1);
    // plaque d'égout et grilles
    a.ajouter(new THREE.CylinderGeometry(0.55, 0.55, 0.03, 36), fer, -4.5, 0.01, 1.8); a.ajouter(new THREE.TorusGeometry(0.46, 0.025, 6, 36).rotateX(Math.PI / 2), fer, -4.5, 0.025, 1.8); for (let i = -2; i <= 2; i++) a.ajouter(bloc(0.7, 0.03, 0.06, 0.01), fer, -4.5, 0.025, 1.8 + i * 0.14);
    for (const x of [-14, 8, 22]) for (let i = 0; i < 6; i++) a.ajouter(bloc(0.07, 0.02, 0.4, 0), fer, x + i * 0.14, 0.01, -4.15);

    // Boutiques avec stores rayés bleu et blanc (comme le décor « Urban »)
    const murs = [[0xd0674a, 'brique'], [0xf0bf62, 'enduit'], [0xc24a42, 'brique'], [0xf2dfb8, 'enduit'], [0x9a72b8, 'enduit'], [0xd98a48, 'brique']].map(([c, tex]) => { const m = mat(c, { tex, relief: 1.2, roughness: 0.92 }); m.userData.tuile = T[tex]; return m; });
    const encadres = [mat(0xf6ead6, { tex: 'enduit', relief: 0.5 }), mat(0x6b4630, { tex: 'bois', relief: 0.8 }), mat(0xf2e6d0, { tex: 'enduit', relief: 0.5 })];
    const volets = [mat(0x2f6f8f, { tex: 'bois' }), mat(0x3f7a4a, { tex: 'bois' }), mat(0x7a3a2a, { tex: 'bois' })];
    const vitres = [mat(0x5f8fb8, { roughness: 0.07, metalness: 0.55 }), mat(0x43688c, { roughness: 0.07, metalness: 0.55 }), mat(0xffdf9a, { roughness: 0.3, emissive: 0xffb84a, emissiveIntensity: 0.55 }), mat(0x5f8fb8, { roughness: 0.07, metalness: 0.55 })];
    const store = [mat(0x2b62bd, { tex: 'tissu', side: THREE.DoubleSide }), mat(0xffffff, { tex: 'tissu', side: THREE.DoubleSide })];
    const noms = ['BOULANGERIE', 'JOUETS', 'LIVRES', 'FLEURS', 'BONBONS', 'MUSIQUE', 'CINÉMA', 'GLACES', 'CAFÉ'];
    const texEnseignes = texCanvas(1024, 1152, (g) => { noms.forEach((t, i) => { const y = i * 128; g.fillStyle = ['#7a2f22', '#1f4f7a', '#24583a', '#7a2454', '#c2541a', '#3a2f6a', '#8a1f2a', '#1f6a72', '#4a3020'][i]; g.fillRect(0, y, 1024, 128); g.strokeStyle = '#f4cf7a'; g.lineWidth = 6; g.strokeRect(12, y + 12, 1000, 104); g.fillStyle = '#ffe9b8'; g.font = '900 78px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, y + 68); }); });
    const enseigne = new THREE.MeshStandardMaterial({ map: texEnseignes, roughness: 0.5 });
    // l'intérieur des vitrines : des étagères et des choses colorées
    const texVitrine = texCanvas(1024, 512, (g, w, h) => {
      const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#ffe7b0'); d.addColorStop(1, '#a8703c'); g.fillStyle = d; g.fillRect(0, 0, w, h);
      const q = alea(9); for (const y of [170, 320, 470]) { for (let x = 24; x < w - 40;) { const l = 22 + q() * 52, k = 30 + q() * 84; g.fillStyle = `hsl(${q() * 360},62%,${48 + q() * 22}%)`; if (q() < 0.5) { g.beginPath(); g.roundRect(x, y - k, l, k, 8); g.fill(); } else { g.beginPath(); g.arc(x + l / 2, y - l / 2, l / 2, 0, 7); g.fill(); } x += l + 6 + q() * 20; } g.fillStyle = '#6b3d1c'; g.fillRect(0, y, w, 14); }
      g.fillStyle = 'rgba(255,255,255,.16)'; for (const x of [120, 200, 700]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x - 140, h); g.lineTo(x - 200, h); g.fill(); }
    });
    const vitrine = new THREE.MeshStandardMaterial({ map: texVitrine, roughness: 0.08, emissiveMap: texVitrine, emissive: 0xffffff, emissiveIntensity: 0.35 });
    for (let i = 0; i < 9; i++) {
      const x = -36 + i * 9, h = 9 + (i * 37 % 5) * 1.9, zf = -8.5, enc = encadres[i % 3];
      immeuble(a, { x, z: -11, l: 8.7, h, p: 5, mur: murs[i % 6], encadre: enc, vitre: vitres, etages: Math.round((h - 4.6) / 2.9), travees: 3, base: 4.6, volets: i % 3 === 1 ? volets[i % 2] : i % 3 === 0 ? volets[2] : null, balcon: i % 3 === 2 ? fer : false });
      // devanture en bois : vitrine à gauche, porte à droite
      const dev = volets[(i * 2) % 3];
      a.ajouter(bloc(8.3, 0.75, 0.35, 0.05, T.bois), dev, x, 0.5, zf); a.ajouter(bloc(8.3, 0.95, 0.35, 0.05, T.bois), dev, x, 4.15, zf);
      for (const px of [-4.0, 1.55, 4.0]) { a.ajouter(bloc(0.36, 3.7, 0.42, 0.05, T.bois), dev, x + px, 2.1, zf); a.ajouter(bloc(0.48, 0.2, 0.52, 0.04), enc, x + px, 3.62, zf); }
      a.ajouter(new THREE.PlaneGeometry(5.3, 2.8), vitrine, x - 1.25, 2.28, zf + 0.06); for (const px of [-1.35, 0.4]) a.ajouter(bloc(0.07, 2.9, 0.1, 0.02), dev, x - 1.25 + px, 2.28, zf + 0.1);
      a.ajouter(bloc(1.95, 3.3, 0.1, 0.03, T.bois), dev, x + 2.8, 1.85, zf + 0.04); a.ajouter(bloc(1.3, 1.7, 0.12, 0.02), vitres[0], x + 2.8, 2.5, zf + 0.06); a.ajouter(G.sphere, mat(0xe0b04a, { roughness: 0.25, metalness: 0.85 }), x + 2.12, 1.5, zf + 0.16, { s: 0.08 });
      a.ajouter(bloc(2.2, 0.12, 0.7, 0.03), bordure, x + 2.8, 0.2, zf + 0.35);
      const pl = new THREE.PlaneGeometry(6.4, 0.8), uv = pl.attributes.uv; for (let k = 0; k < 4; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 9);
      a.ajouter(pl, enseigne, x, 4.15, zf + 0.19);
      // store en toile, bombé, avec ses festons
      for (let k = 0; k < 14; k++) {
        const g = new THREE.PlaneGeometry(0.54, 1, 4, 10), sx = x - 3.5 + k * 0.54;
        sculpter(g, (v) => { const t = 0.5 - v.y; if (t < 0.8) { const q = t / 0.8; v.z = q * 1.75; v.y = -q * 0.85 - Math.sin(q * 3.14) * 0.08; } else { const q = (t - 0.8) / 0.2; v.z = 1.75; v.y = -0.85 - q * (0.18 + 0.16 * Math.sqrt(Math.max(0, 1 - (v.x / 0.27) ** 2))); } });
        a.ajouter(g, store[k % 2], sx, 3.72, zf + 0.2);
      }
      // goulotte et toit
      a.ajouter(new THREE.CylinderGeometry(0.07, 0.07, h - 0.6, 10), fer, x - 4.32, h / 2, zf + 0.06);
      if (i % 2) { a.ajouter(bloc(1.1, 1.8, 1.1, 0.05, T.brique), murs[2], x + 2, h + 0.8, -11.5); a.ajouter(new THREE.CylinderGeometry(0.2, 0.24, 0.6, 14), encadres[1], x + 1.8, h + 1.95, -11.5); } else { a.ajouter(new THREE.CylinderGeometry(0.95, 0.95, 1.7, 24), encadres[1], x - 1.5, h + 1.9, -12); a.ajouter(G.cone, fer, x - 1.5, h + 3.1, -12, { s: [1.1, 0.8, 1.1] }); for (const [q, t] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) a.ajouter(bloc(0.1, 1.2, 0.1, 0), fer, x - 1.5 + q, h + 0.6, -12 + t); }
    }
    // Immeubles au fond
    const mLoin = [0xf0dfc4, 0xe3c7a8, 0xd9d3cf].map((c) => { const m = mat(c, { tex: 'enduit', roughness: 0.95 }); m.userData.tuile = T.enduit; return m; });
    for (let i = 0; i < 9; i++) { const h = 19 + r() * 14; immeuble(loin, { x: -46 + i * 11.5, z: -24, l: 9.6, h, p: 8, mur: mLoin[i % 3], encadre: encadres[0], vitre: vitres, etages: Math.round(h / 3), travees: 4, simple: true, base: 1 }); }
    s.add(loin.finir({ ombres: false }));

    // Lampadaires, bancs, bornes, poubelles et jardinières
    const lampe = basic(0xfff0c0, { lueur: 1.5 });
    for (let i = 0; i < 8; i++) {
      const x = -31.5 + i * 9;
      a.ajouter(tour([[0.24, 0], [0.22, 0.2], [0.11, 0.35], [0.075, 0.6], [0.06, 3.6], [0.1, 3.7], [0.0001, 3.75]], 16), fer, x, 0.15, -5.35);
      a.ajouter(tube([[x, 3.85, -5.35], [x, 4.35, -5.25], [x, 4.45, -4.85], [x, 4.25, -4.6]], 0.045, 14, 8), fer); a.ajouter(tour([[0.0001, 0.28], [0.12, 0.25], [0.3, 0.02], [0.3, 0]], 20), fer, x, 4.05, -4.6); a.ajouter(G.sphere, lampe, x, 4.02, -4.6, { s: 0.17 });
    }
    const boisB = mat(0xa8683a, { tex: 'bois', relief: 1.4 });
    for (const x of [-18, -0.4, 17.6]) { for (let k = 0; k < 3; k++) a.ajouter(bloc(2, 0.06, 0.15, 0.025, T.bois), boisB, x, 0.66, -5.95 + k * 0.18); for (let k = 0; k < 2; k++) a.ajouter(bloc(2, 0.16, 0.05, 0.02, T.bois), boisB, x, 0.95 + k * 0.22, -6.08 - k * 0.05); for (const q of [-0.8, 0.8]) { a.ajouter(bloc(0.07, 0.5, 0.5, 0.02), fer, x + q, 0.4, -5.8); a.ajouter(bloc(0.07, 0.65, 0.06, 0.02), fer, x + q, 0.95, -6.12); } }
    for (const x of [-23, 6.4, 24]) { a.ajouter(tour([[0.2, 0], [0.22, 0.06], [0.15, 0.1], [0.15, 0.6], [0.19, 0.64], [0.15, 0.7], [0.1, 0.84], [0.0001, 0.88]], 20), mat(0xe03a2a, { roughness: 0.35 }), x, 0.17, -5.2); for (const q of [-1, 1]) a.ajouter(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12).rotateZ(Math.PI / 2), mat(0xe03a2a, { roughness: 0.35 }), x + q * 0.19, 0.65, -5.2); }
    const bac = [], fl = [];
    for (const x of [-27, -9.2, 11, 27.5]) { a.ajouter(bloc(1.9, 0.6, 0.75, 0.06, T.bois), boisB, x, 0.45, -5.9); for (let k = 0; k < 3; k++) bac.push({ x: x - 0.6 + k * 0.6, y: 0.78, z: -5.9, s: 0.3 }); for (let k = 0; k < 9; k++) fl.push({ x: x - 0.8 + k * 0.2, y: 0.72, z: -5.62 + r() * 0.1, s: 0.85, ry: r() * 6 }); }
    // Notre trottoir : terrasse de café, massif de fleurs et feuilles tombées
    const cafe = mat(0xf5f0e6, { roughness: 0.4 }), rouge = mat(0xd8402f, { roughness: 0.45 });
    for (const [x, z] of [[-11.5, 7.4], [11.8, 7.2]]) {
      a.ajouter(tour([[0.0001, 0], [0.42, 0], [0.38, 0.05], [0.05, 0.09], [0.05, 0.74], [0.0001, 0.75]], 24), fer, x, 0.17, z); a.ajouter(tour([[0.0001, 0], [0.7, 0], [0.72, 0.03], [0.7, 0.06], [0.0001, 0.06]], 36), cafe, x, 0.9, z);
      for (const q of [-0.18, 0.2]) { a.ajouter(tour([[0.0001, 0], [0.05, 0], [0.085, 0.12], [0.07, 0.12], [0.0001, 0.03]], 18), rouge, x + q, 0.96, z + q); a.ajouter(tour([[0.0001, 0], [0.12, 0.012], [0.0001, 0.013]], 18), cafe, x + q, 0.96, z + q); }
      for (const q of [-1, 1]) { a.ajouter(tour([[0.0001, 0], [0.32, 0], [0.33, 0.04], [0.0001, 0.06]], 24), rouge, x + q * 1.05, 0.62, z); for (let k = 0; k < 4; k++) { const t = k * 1.571 + 0.78; a.ajouter(tube([[Math.cos(t) * 0.2, 0.62, Math.sin(t) * 0.2], [Math.cos(t) * 0.3, 0.17, Math.sin(t) * 0.3]], 0.022, 3, 6), fer, x + q * 1.05, 0, z); } a.ajouter(new THREE.TorusGeometry(0.3, 0.03, 8, 24, Math.PI), fer, x + q * 1.33, 0.66, z, { ry: Math.PI / 2 }); }
    }
    for (const x of [-3.5, 4.5]) {
      a.ajouter(bloc(4.6, 0.32, 1.3, 0.08, T.beton), bordure, x, 0.28, 7.5); a.ajouter(bloc(4.3, 0.08, 1.0, 0.02, T.terre), mat(0x6b4a30, { tex: 'terre' }), x, 0.43, 7.5);
      for (let k = 0; k < 46; k++) fl.push({ x: x - 2 + r() * 4, y: 0.44, z: 7.1 + r() * 0.8, s: 0.75 + r() * 0.35, ry: r() * 6 });
      for (const q of [-1.9, 1.9]) bac.push({ x: x + q, y: 0.62, z: 7.5, s: 0.3 });
    }
    const feuilles = []; for (let i = 0; i < 70; i++) feuilles.push({ x: -18 + r() * 36, y: r() < 0.3 ? 0.02 : 0.19, z: 5 + r() * 6, ry: r() * 6, rz: (r() - 0.5) * 0.5, s: 0.7 + r() * 0.6, c: [0xe08a2a, 0xc2502a, 0xe8c04a][(r() * 3) | 0] });
    for (const f of feuilles) if (f.y < 0.1) f.z = -4 + r() * 8;
    s.add(instances(new THREE.SphereGeometry(0.13, 8, 4).scale(1, 0.12, 0.55), mat(0xffffff, { roughness: 0.8 }), feuilles));
    // Poubelles, boîte aux lettres, cageots de fruits, affiches, plantes devant les boutiques, lierre, feuilles qui volent
    const vert = mat(0x2f6a4a, { metalness: 0.3, roughness: 0.5 }), jaune = mat(0xf2b81e, { roughness: 0.4 }), fruits = [0xe0402f, 0xff9a2a, 0x7ac040].map((c) => mat(c, { roughness: 0.4 }));
    for (const x of [-26.5, -13.2, 1.8, 14.6, 27]) { a.ajouter(tour([[0.0001, 0], [0.3, 0], [0.36, 0.95], [0.4, 0.98], [0.38, 1.06], [0.25, 1.08], [0.22, 0.98], [0.0001, 0.9]], 20), vert, x, 0.17, -4.9); for (let k = 0; k < 8; k++) a.ajouter(bloc(0.05, 0.8, 0.03, 0.01), fer, x + Math.cos(k * 0.785) * 0.35, 0.62, -4.9 + Math.sin(k * 0.785) * 0.35, { ry: -k * 0.785 + Math.PI / 2 }); }
    for (const x of [-17.6, 21.4]) { a.ajouter(bloc(0.85, 1, 0.55, 0.12), jaune, x, 1.35, -5.3); a.ajouter(bloc(0.55, 0.08, 0.04, 0.01), fer, x, 1.6, -5.02); a.ajouter(bloc(0.4, 0.75, 0.3, 0.04), fer, x, 0.5, -5.3); }
    for (const [x, f] of [[-9.2, 0], [-8.1, 1], [10.2, 2], [11.3, 1]]) { caisse(a, x, 0.17, -5.5, 0.72, 0.1); for (let k = 0; k < 12; k++) a.ajouter(new THREE.SphereGeometry(0.115, 12, 9), fruits[f], x - 0.22 + (k % 4) * 0.15, 0.94 + (k > 8 ? 0.1 : 0), -5.7 + Math.floor(k / 4) * 0.2); }
    for (const [x, g] of [[-21.4, 3], [-3.6, 4], [3.4, 5], [17.8, 6]]) plante(a, x, -5.4, { y: 0.17, h: 1.15, pot: [0xd8703f, 0xf2f4fa][g % 2], graine: g });
    s.add(chutes(46, { zone: [52, 9], centre: [0, 0], haut: 11, sol: 0.05, taille: 0.13, couleurs: [0xe08a2a, 0xc2502a], planent: true, attente: 3 }));
    s.add(flottants(110, { zone: [44, 9, 12], centre: [0, 4.6, 0], taille: 0.05, couleurs: [0xffe6b8, 0xffffff], vitesse: [0.4, 0.04, 0.05], force: 0.7 }));
    // Fanions de fête entre les lampadaires, et pigeons dans le ciel
    for (let i = 0; i < 7; i++) fanions(a, [-31.5 + i * 9, 4.4, -5.2], [-22.5 + i * 9, 4.4, -5.2], 14, [0xff4a5e, 0xffc93d, 0x3fa8f0, 0x5cc85a, 0xffffff], 0.55);
    s.add(volants(8, { oiseau: true, zone: [34, 4, 6], centre: [0, 13, -6], taille: 0.55, couleurs: [0xd8dde6, 0x9aa4b4], battement: 9, vitesse: 1 }));
    // mélangées, pour que chaque bac garde des fleurs même en mode rapide
    for (let i = fl.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [fl[i], fl[j]] = [fl[j], fl[i]]; }
    s.add(buissons(bac), fleurs(fl, [0xff4a6e, 0xffffff, 0xffc93d]));
    s.add(a.finir());

    // Gobo à gauche
    s.add(this.hero.objet);
    this.hero.placer(-9, 0, 0, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -13, maxX: 4, minZ: -3.5, maxZ: 3.5 }, profondeur: true });
    this.placerCamera(new THREE.Vector3(0, 5, 16.5), new THREE.Vector3(0, 2.5, -2));

    // Les 4 zombies (comme les 4 lutins Zombie de Sacha) : départ à 4, 5, 7 et 9 s.
    this.zombies = [4, 5, 7, 9].map((depart, i) => {
      const m = creerZombie(1.3);
      m.objet.visible = false;
      m.objet.rotation.y = -Math.PI / 2;
      s.add(m.objet);
      return { ...m, depart, revient: i > 0, actif: false, attente: 0, centreY: 1.4, rayonClic: 1.5 };
    });
    // Le boss
    this.boss = creerBoss();
    this.boss.objet.visible = false;
    this.boss.objet.rotation.y = -Math.PI / 2;
    this.boss.centreY = 2.6; this.boss.rayonClic = 2.6;
    s.add(this.boss.objet);
    this.vieBoss = 15;
    this.bossEtat = 'cache';
    // Soleils (quand un zombie est cliqué)
    this.soleils = [];
    this.tue = 0;
  }

  demarrer() {
    this.audio.voix('zombie', 1.2);
    this.objectif('Zombies : 0');
    for (const z of this.zombies) this.apres(z.depart, () => this.lancerZombie(z, false));
    this.apres(15, () => this.arriveeBoss());
  }

  lancerZombie(z, auHasard) {
    if (this.bossEtat === 'battu') return;
    z.objet.position.set(15, 0, auHasard ? -3 + Math.random() * 6 : 0);
    z.objet.visible = true;
    z.actif = true;
    z.attente = 1; // dans Scratch : attendre 1 s avant de marcher
    z.vitesse = REGLAGES.vitesseZombie + Math.min(REGLAGES.bonusVitesseMax, this.tue * REGLAGES.accelerationZombie);
  }

  arriveeBoss() {
    this.bossEtat = 'arrive';
    this.boss.objet.position.set(13, 0, -1);
    this.boss.objet.visible = true;
    this.hud.boss(this.vieBoss, 15);
    this.hud.message('LE BOSS ZOMBIE !', 1.8);
    this.audio.sfx('boss');
    this.apres(REGLAGES.attenteBoss, () => { if (this.bossEtat === 'arrive') this.bossEtat = 'marche'; });
  }

  clic(rayon) {
    if (!this.enJeu) return;
    const cibles = this.zombies.filter((z) => z.actif);
    if (this.bossEtat === 'arrive' || this.bossEtat === 'marche') cibles.push(this.boss);
    const c = this.cibleTouchee(rayon, cibles);
    if (!c) return;
    if (c === this.boss) {
      this.vieBoss--;
      this.boss.touche();
      this.audio.sfx('boss');
      const p = this.boss.objet.position.clone(); p.y += 4.5;
      this.fx.jet(p, { n: 14, couleurs: [0x8fc23a, 0xffffff, 0xffe14d] });
      this.ajouterScore(1, p);
      this.hud.boss(this.vieBoss, 15);
      if (this.vieBoss <= 0) this.bossBattu();
      return;
    }
    // Le zombie devient un soleil !
    c.actif = false;
    c.objet.visible = false;
    this.tue++;
    const sol = creerSoleil();
    sol.position.copy(c.objet.position); sol.position.y += 1.3;
    this.scene.add(sol);
    this.soleils.push({ o: sol, t: 0 });
    this.audio.sfx('soleil');
    this.fx.jet(sol.position, { n: 16, couleurs: [0xffd21f, 0xff9a1a, 0xffffff], vitesse: 4 });
    this.ajouterScore(1, sol.position.clone().add(new THREE.Vector3(0, 1, 0)));
    this.objectif(`Zombies : ${this.tue}`);
    if (c.revient) this.lancerZombie(c, true); // un nouveau zombie arrive (le « clone » de Scratch)
  }

  bossBattu() {
    this.bossEtat = 'battu';
    this.game.secouer(0.8, 0.7);
    this.hud.boss(null);
    const p = this.boss.objet.position.clone(); p.y += 2.5;
    for (let i = 0; i < 4; i++) this.apres(i * 0.15, () => this.fx.jet(p, { n: 30, couleurs: [0x8fc23a, 0xffd21f, 0xffffff, 0xff5d8f], vitesse: 7 }));
    this.boss.objet.visible = false;
    for (const z of this.zombies) { if (z.actif) { z.actif = false; z.objet.visible = false; this.fx.jet(z.objet.position, { n: 10 }); } }
    this.audio.sfx('soleil');
    this.apres(0.8, () => this.gagner());
  }

  update(dt) {
    this.suivreCamera(new THREE.Vector3(this.hero.pos.x * 0.3 + 1, 0, 0), new THREE.Vector3(0, 5, 16.5), dt, 2.5, new THREE.Vector3(0, 2.5, -2));

    for (const z of this.zombies) {
      if (!z.actif) continue;
      if (z.attente > 0) { z.attente -= dt; z.anim(dt * 0.3, 1); continue; }
      if (this.enJeu) z.objet.position.x -= z.vitesse * dt;
      z.anim(dt, 1.6);
      if (this.enJeu && this.hero.touche(z.objet.position, 0.5, 2.6)) { this.perdre('Un zombie a attrapé Gobo'); return; }
      if (z.objet.position.x < -16) z.objet.position.x = 15; // il repasse s'il rate Gobo
    }

    if (this.bossEtat === 'arrive' || this.bossEtat === 'marche') {
      if (this.bossEtat === 'marche' && this.enJeu) this.boss.objet.position.x -= REGLAGES.vitesseBoss * dt;
      this.boss.anim(this.bossEtat === 'marche' ? dt : dt * 0.3);
      if (this.boss.objet.position.x < -18) this.boss.objet.position.x = 17; // il revient si Gobo l'a esquivé
      if (this.enJeu && this.hero.touche(this.boss.objet.position, 1.2, 4.5)) { this.perdre('Le boss a attrapé Gobo'); return; }
    }

    // Soleils qui s'envolent un peu à droite (+40 dans Scratch) puis disparaissent
    this.soleils = this.soleils.filter((s) => {
      s.t += dt;
      s.o.position.x += dt * 4;
      s.o.rotation.z += dt * 3;
      s.o.scale.setScalar(1 + s.t * 1.5);
      if (s.t > 0.35) { this.scene.remove(s.o); return false; }
      return true;
    });
  }
}
