import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat } from '../engine/materials.js';
import { Assemblage, bloc, tour } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { arbres, fleurs, foretLointaine, herbe, nuages, rochers, terrain, vague, volants, T } from '../models/decor.js';
import { champignons, chutes, flottants, rayons, souche } from '../models/details.js';
import { GEOS as G, creerGiga } from '../models/personnages.js';

// Niveau 4 — la plaine. Dans Scratch : Giga dit « Touche-moi ! » et file partout ;
// il faut cliquer dessus 10 fois.
export class Plaine extends Niveau {
  static titre = 'La plaine';
  static icone = '🌾';
  static consigne = '<b>Clique 10 fois sur Giga</b> pendant qu’elle file partout.<br>Tant qu’elle ne bouge pas, ça ne compte pas !';
  static musique = 'plaine';
  static clics = true;

  creer() {
    const s = this.scene, r = alea(404);
    // Fin d'après-midi dorée
    this.ciel({ haut: '#3f8fdc', milieu: '#a9d3f0', bas: '#ffdf9e', sol: '#8a8a3a', soleil: [-9, 3.4, -12], cSoleil: '#ffe0a0', disque: 0.075, nuages: 0.4, cNuage: '#fff3dc', cOmbre: '#c9a9b0' });
    s.fog = new THREE.Fog(0xffe0ac, 34, 200);
    this.lumieres({ ambiance: 0.6, ciel: 0xfff0d0, sol: 0x7a8a30, douce: 0.55, soleil: 0xffdca0, force: 3.4, dir: [-8, 7.5, 3], zone: 48, centre: [0, 0, -6] });

    const H = (x, z) => { const d = Math.max(0, Math.max(Math.abs(x) - 13, -z - 13) / 14); return Math.min(1.6, d) * (1.1 + vague(x * 0.8, z * 0.8) * 1.3) * (z > 4 ? 0.3 : 1); };
    const cPre = (x, z, c) => { const v = vague(x * 1.1, z * 1.1 + 3), t = vague(x * 0.4 + 7, z * 0.45); c.setHSL(0.235 - v * 0.025 - t * 0.03, 0.6 + t * 0.05, 0.37 + v * 0.04 + t * 0.035); };
    s.add(terrain({ l: 260, p: 130, cz: -46, nx: 170, nz: 90, hauteur: H, teinte: (x, z, c) => { cPre(x, z, c); c.multiplyScalar(1.2); } }));
    // Hautes herbes dorées, plus rases là où Giga et Gobo courent
    s.add(herbe(23000, (q) => {
      const x = (q() - 0.5) * (q() < 0.6 ? 34 : 84), z = q() < 0.62 ? 9 - q() * 24 : -13 - q() * 30, loin = Math.abs(x) > 13 || z < -13;
      return { x, y: H(x, z) - 0.03, z, t: loin ? 1.75 : 0.85 };
    }, (x, z, c) => { cPre(x, z, c); c.multiplyScalar(1.28); }));
    const fl = [];
    for (let i = 0; i < 150; i++) { const cx = -28 + r() * 56, cz = 7 - r() * 30; for (let k = 0; k < 3; k++) { const x = cx + (r() - 0.5) * 1.6, z = cz + (r() - 0.5) * 1.6; fl.push({ x, y: H(x, z), z, ry: r() * 6.3, s: 1 + r() * 0.5 }); } }
    s.add(fleurs(fl, [0xff4f3a, 0xffd93d, 0xffffff, 0x7f8bff]));

    // Collines au loin, arbres, bottes de foin, moulin, nuages
    for (const [z, h, c, k] of [[-88, 10, 0x8fb24a, 1], [-118, 17, 0xa2b866, 2], [-150, 27, 0xbcc79a, 3]]) s.add(terrain({ l: 460, p: 60, cz: z, nx: 120, nz: 12, couleur: c, relief: 0.5, hauteur: (x, zz) => Math.cos((zz - z) / 60 * Math.PI) * h * (0.7 + 0.32 * Math.sin(x * 0.04 + k * 2.2) + 0.14 * Math.sin(x * 0.1 + k)) - 2 }));
    const pa = []; for (let i = 0; i < 38; i++) { const x = -58 + r() * 116, z = -22 - r() * 34; pa.push({ x, y: H(x, z) - 0.15, z, s: 1.1 + r() * 0.95 }); }
    s.add(arbres(pa, [0x7cb83a, 0xa3c640, 0xd9a93a, 0x5da23a]));
    s.add(rochers([[-15, -9, 0.9], [-16.3, -8.4, 0.5], [14.5, -12, 1.1], [15.8, -10.8, 0.45], [15.5, 2, 0.5]].map(([x, z, k]) => ({ x, y: H(x, z), z, s: k, ry: x })), 0xb8ac98));
    const foin = mat(0xffd873, { tex: 'paille', relief: 1.6, roughness: 1 }), a = new Assemblage();
    for (const [x, z, ry] of [[-19, -17, 0.4], [-21.5, -15.5, 1.3], [18, -19, -0.5], [24, -26, 0.9], [-30, -27, 0.2]]) {
      const y = H(x, z) + 0.95;
      a.ajouter(new THREE.CylinderGeometry(1.05, 1.05, 1.5, 32, 1).rotateX(Math.PI / 2), foin, x, y, z, { ry });
      for (const q of [0.35, 0.6, 0.85]) for (const k of [-1, 1]) a.ajouter(new THREE.TorusGeometry(q, 0.045, 6, 30), foin, x + Math.sin(ry) * 0.75 * k, y, z + Math.cos(ry) * 0.75 * k, { ry });
    }
    // Le moulin, dont les ailes tournent
    const mx = 21, mz = -36, my = H(mx, mz) - 0.3, pierre = mat(0xf2e4cc, { tex: 'enduit', relief: 1.6 }), boisM = mat(0x7a4a26, { tex: 'bois', relief: 1.6 }), tuile = mat(0xb5482f, { tex: 'brique', relief: 1.4 });
    a.ajouter(tour([[2.7, 0], [2.45, 1], [2.0, 6.2], [1.95, 6.4]], 36), pierre, mx, my, mz); a.ajouter(tour([[2.85, 0], [2.8, 0.7], [2.55, 0.8]], 36), mat(0xb5a68f, { tex: 'roche' }), mx, my, mz);
    a.ajouter(tour([[2.25, 0], [2.2, 0.15], [1.2, 1.5], [0.0001, 2.5]], 36), tuile, mx, my + 6.4, mz);
    a.ajouter(bloc(1.1, 2, 0.3, 0.08, T.bois), boisM, mx, my + 1, mz + 2.5); for (const y of [3, 4.9]) { a.ajouter(bloc(0.8, 0.9, 0.3, 0.05), boisM, mx, my + y, mz + 2.25 - y * 0.05); a.ajouter(bloc(0.6, 0.7, 0.32, 0.02), mat(0x9fd3ea, { roughness: 0.1 }), mx, my + y, mz + 2.27 - y * 0.05); }
    s.add(a.finir());
    const b = new Assemblage(), voile = mat(0xfff6e4, { tex: 'tissu', side: THREE.DoubleSide });
    b.ajouter(G.sphere, boisM, 0, 0, 0.1, { s: 0.38 });
    for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2, c = Math.cos(t), d = Math.sin(t); b.ajouter(bloc(0.16, 4.8, 0.12, 0.03, T.bois), boisM, -d * 2.4, c * 2.4, 0, { rz: t }); b.ajouter(bloc(1.0, 3.6, 0.05, 0.01), voile, -d * 2.9 + c * 0.55, c * 2.9 + d * 0.55, 0.02, { rz: t }); for (let k = 0; k < 6; k++) b.ajouter(bloc(1.1, 0.06, 0.09, 0.01), boisM, -d * (1.2 + k * 0.68) + c * 0.5, c * (1.2 + k * 0.68) + d * 0.5, 0.04, { rz: t }); }
    this.ailes = b.finir(); this.ailes.position.set(mx, my + 6.6, mz + 2.6); s.add(this.ailes);
    s.add(nuages(9, 150, 40, 0xfff1da));
    const bois = [];
    for (let i = 0; i < 300; i++) { const [z0, h, k] = [[-88, 10, 1], [-118, 17, 2]][i % 2], x = -150 + r() * 300, z = z0 + 6 + r() * 14; if (vague(x * 0.35, z) < -0.1) continue; bois.push({ x, z, y: Math.cos((z - z0) / 60 * Math.PI) * h * (0.7 + 0.32 * Math.sin(x * 0.04 + k * 2.2) + 0.14 * Math.sin(x * 0.1 + k)) - 1.2, s: 1.3 + r() * 1.8 }); }
    s.add(foretLointaine(bois, [0x6f9a3a, 0x8aa83e, 0xb8963a, 0x5a8a3e]));
    s.add(volants(18, { zone: [26, 1.6, 14], centre: [0, 1.4, -3] }));
    s.add(volants(11, { oiseau: true, zone: [90, 7, 20], centre: [0, 24, -60], taille: 1.5, couleurs: [0x5a4a5a, 0x4a3e52], battement: 6, vitesse: 0.7 }));

    // Pollen doré, feuilles d'automne, champignons, souches, clôture au loin et rayons du soir
    s.add(flottants(170, { zone: [44, 6, 24], centre: [0, 3.2, -4], taille: 0.06, couleurs: [0xffe08a, 0xffffff], vitesse: [0.45, 0.08, 0.1], force: 1.1 }));
    s.add(chutes(44, { zone: [60, 14], centre: [0, -22], haut: 9, sol: 0.7, taille: 0.17, couleurs: [0xe08a2a, 0xd8b13a], planent: true, attente: 2 }));
    s.add(rayons(Array.from({ length: 7 }, (_, i) => ({ x: -26 + i * 8 + r() * 4, y: 9, z: -19 - r() * 5, l: 2 + r() * 2.4, h: 17, incline: 0.65, force: 0.09 + r() * 0.08 })), 0xffdf9a));
    const ch = []; for (let i = 0; i < 18; i++) { const cx = (r() < 0.5 ? -1 : 1) * (13.5 + r() * 9), cz = 3 - r() * 22; for (let k = 0; k < 3; k++) { const x = cx + (r() - 0.5), z = cz + (r() - 0.5) * 0.8; ch.push({ x, y: H(x, z) - 0.02, z, s: 0.9 + r() * 0.9, ry: r() * 6 }); } }
    s.add(champignons(ch, 0xc8682a));
    const cl = new Assemblage(), piquet = mat(0xa87c50, { tex: 'bois', relief: 2, roughness: 0.95 });
    for (let x = -34; x < 36; x += 2.1) { const y = H(x, -15.5), y2 = H(x + 2.1, -15.5); cl.ajouter(bloc(0.2, 1.3, 0.2, 0.05, T.bois), piquet, x, y + 0.5, -15.5, { rz: (r() - 0.5) * 0.14, rx: (r() - 0.5) * 0.1 }); for (const h of [0.45, 0.9]) cl.ajouter(bloc(Math.hypot(2.2, y2 - y), 0.13, 0.07, 0.03, T.bois), piquet, x + 1.05, (y + y2) / 2 + h, -15.38, { rz: Math.atan2(y2 - y, 2.1) + (r() - 0.5) * 0.04 }); }
    for (const [x, z, q] of [[-14.5, -4, 1.1], [15.2, -6.5, 1.3]]) souche(cl, x, H(x, z), z, q, x);
    s.add(cl.finir());

    // Giga
    this.giga = creerGiga();
    this.giga.objet.position.set(3, 0, -6);
    this.giga.objet.scale.setScalar(1.4);
    s.add(this.giga.objet);
    this.giga.rayonClic = 1.8; this.giga.centreY = 1.3;
    this.depart = new THREE.Vector3();
    this.arrivee = new THREE.Vector3();
    this.tGlisse = 0;
    this.touches = 0;
    this.bouge = false;

    // Gobo à gauche
    s.add(this.hero.objet);
    this.hero.placer(-6, 0, 0, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -12, maxX: 12, minZ: -14, maxZ: 5 }, profondeur: true, poussieres: [0xd9e8a0, 0xf0e2b0] });
    this.placerCamera(new THREE.Vector3(0, 6, 14), new THREE.Vector3(0, 1, -3));
  }

  demarrer() {
    this.objectif('Giga touchée : 0 / 10');
    // Giga dit « Touche-moi ! » au moment où elle part : avant, on ne peut pas la toucher.
    this.apres(1, () => {
      this.bouge = true;
      this.nouvelleCible();
      this.hud.bulle(this.giga.objet, 'Touche-moi !', 2.2, 2.4);
      this.audio.voix('touche-moi');
    });
  }

  nouvelleCible() {
    // « glisser en 0.8 s à une position au hasard »
    this.depart.copy(this.giga.objet.position);
    // (jamais tout près : sinon elle resterait presque immobile)
    do this.arrivee.set(-10 + Math.random() * 20, 0, -9 + Math.random() * 11);
    while (this.arrivee.distanceTo(this.depart) < 4);
    this.tGlisse = 0;
    this.dureeGlisse = 0.8;
    this.hauteurSaut = 0.5 + Math.random() * 2.5;
  }

  clic(rayon) {
    if (!this.enJeu || this.touches >= 10) return;
    const c = this.cibleTouchee(rayon, [this.giga]);
    if (!c) return;
    if (!this.bouge) { // immobile : ce serait de la triche
      this.hud.flottant(this.giga.objet.position.clone().setY(3.6), 'Attends !');
      return;
    }
    this.touches++;
    this.giga.touchee();
    this.audio.voix('aie', 1.3);
    const p = this.giga.objet.position.clone(); p.y += 2.8;
    this.fx.jet(p, { n: 18, couleurs: [0xffe14d, 0xffffff, 0xd9232e], vitesse: 4 });
    this.ajouterScore(1, p);
    this.objectif(`Giga touchée : ${this.touches} / 10`);
    if (this.touches >= 10) {
      this.bouge = false;
      this.apres(1.0, () => this.gagner());
    }
  }

  update(dt) {
    const g = this.giga;
    let vitesse = 0;
    this.ailes.rotation.z -= dt * 0.6;
    // graines de pissenlit portées par le vent
    if (Math.random() < dt * 4) this.fx.jet(new THREE.Vector3(-16 + Math.random() * 26, 0.5 + Math.random() * 2, -10 + Math.random() * 14), { n: 1, forme: 'poussiere', couleurs: [0xffffff, 0xfff0c0], vitesse: 1.2, haut: 0.1, gravite: -0.05, vie: 5, taille: 0.22 });
    if (this.bouge) {
      this.tGlisse += dt;
      const k = Math.min(1, this.tGlisse / this.dureeGlisse);
      g.objet.position.lerpVectors(this.depart, this.arrivee, k);
      g.objet.position.y = Math.sin(k * Math.PI) * this.hauteurSaut;
      g.ombre.position.y = -g.objet.position.y + 0.02;
      const dx = this.arrivee.x - this.depart.x, dz = this.arrivee.z - this.depart.z;
      g.objet.rotation.y = Math.atan2(dx, dz);
      vitesse = Math.hypot(dx, dz) / this.dureeGlisse;
      if (k >= 1) this.nouvelleCible();
      // petite traînée d'étincelles derrière Giga
      this.trainee = (this.trainee || 0) - dt;
      if (this.trainee <= 0) {
        this.trainee = 0.04;
        const p = g.objet.position.clone(); p.y += 0.8;
        this.fx.jet(p, { n: 1, couleurs: [0xffe14d, 0xff8bd1, 0xffffff], vitesse: 0.5, gravite: 1, haut: 0.3, vie: 0.6, taille: 0.9 });
      }
    } else {
      g.objet.position.y = Math.max(0, g.objet.position.y - dt * 5);
      g.ombre.position.y = -g.objet.position.y + 0.02;
      // regarde la caméra
      g.objet.rotation.y += (Math.atan2(this.camera.position.x - g.objet.position.x, this.camera.position.z - g.objet.position.z) - g.objet.rotation.y) * Math.min(1, dt * 5);
    }
    g.anim(dt, { vitesse, vole: g.objet.position.y > 0.2 });
    this.suivreCamera(new THREE.Vector3(this.hero.pos.x * 0.25, 0, -3), new THREE.Vector3(0, 6, 15), dt, 2, new THREE.Vector3(0, 1, -2));
  }
}
