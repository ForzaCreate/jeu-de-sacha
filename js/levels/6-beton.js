import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat, basic, perso, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc, sculpter, tour, tube } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { arbres, buissons, fleurs, herbe, immeuble, instances, volants, T } from '../models/decor.js';
import { chutes, flottants, gravats, rayons } from '../models/details.js';
import { GEOS as G, creerBouteille } from '../models/personnages.js';

// Niveau 6 — la ville en béton. Dans Scratch : des bouteilles de jus d'orange tombent du ciel,
// Gobo doit les attraper. Si une bouteille touche le sol : perdu. 10 bouteilles = gagné.
export class Beton extends Niveau {
  static titre = 'La pluie de jus d’orange';
  static icone = '🧃';
  static consigne = 'Attrape <b>10 bouteilles de jus d’orange</b> avant qu’elles touchent le sol !<br>Bouge avec <b>Q</b> et <b>D</b>.';
  static musique = 'beton';

  creer() {
    const s = this.scene, r = alea(606);
    this.ciel({ haut: '#2f7fd8', milieu: '#86bdec', bas: '#e6f1fb', sol: '#808080', soleil: [7, 8, -9], nuages: 0.55 });
    s.fog = new THREE.Fog(0xcfe0f0, 40, 190);
    this.lumieres({ ambiance: 0.6, ciel: 0xeef4ff, sol: 0x8a8580, douce: 0.45, soleil: 0xfff2dc, force: 3.2, dir: [7, 11, 7], zone: 46, centre: [0, 0, -4] });

    const a = new Assemblage(), loin = new Assemblage();
    const beton = mat(0xd0cdc6, { tex: 'beton', relief: 1, roughness: 0.9 }), betonC = mat(0xf0ece2, { tex: 'beton', relief: 0.9, roughness: 0.88 }), betonF = mat(0xaaaab2, { tex: 'beton', relief: 1.2, roughness: 0.92 });
    for (const m of [beton, betonC, betonF]) m.userData.tuile = T.beton;
    const vitres = [mat(0x5f86a8, { roughness: 0.06, metalness: 0.6 }), mat(0x456a8c, { roughness: 0.06, metalness: 0.6 }), mat(0x7ba3c4, { roughness: 0.06, metalness: 0.6 }), mat(0xffdf9a, { emissive: 0xffb84a, emissiveIntensity: 0.4 })];
    const metal = mat(0x4a505c, { roughness: 0.4, metalness: 0.7 }), orange = mat(0xff8a1e, { roughness: 0.45 });

    // Place en grandes dalles de béton, avec une allée plus claire où court Gobo
    a.ajouter(bloc(160, 1, 80, 0, T.dalles), mat(0xd6d3cc, { tex: 'dalles', relief: 0.9, roughness: 0.85 }), 0, -0.5, -20);
    a.ajouter(bloc(26, 0.04, 3.4, 0.015, T.dalles), mat(0xf6efe0, { tex: 'dalles', relief: 0.8, roughness: 0.75 }), 0, 0, 0);
    for (const z of [-1.8, 1.8]) a.ajouter(bloc(26, 0.05, 0.16, 0.02), orange, 0, 0.002, z);

    // Grands immeubles gris : balcons, joints, fenêtres reflétant le ciel
    for (let i = 0; i < 14; i++) {
      const h = 22 + r() * 30, cote = i % 2 ? 1 : -1, x = cote * (17 + r() * 12), z = -14 - (i >> 1) * 10, pres = i < 6, m = [beton, betonC, betonF][i % 3];
      immeuble(pres ? a : loin, { x, z, l: 9, h, p: 9, mur: m, encadre: m === betonC ? beton : betonC, vitre: vitres, etages: Math.round(h / 3.1), travees: 3, base: 1.5, balcon: pres && i % 3 === 0 ? metal : false, simple: !pres });
      if (pres) { // la façade qui regarde la place
        const xf = x - cote * 4.52, ne = Math.round(h / 3.1), pas = (h - 1.5) / ne;
        for (let e = 0; e < ne; e++) {
          for (let t = 0; t < 3; t++) { a.ajouter(bloc(0.06, 1.5, 1.7, 0), vitres[(e * 5 + t * 3 + i) % 4 === 3 && (e + t) % 3 ? 0 : (e * 5 + t * 3 + i) % 4], xf - cote * 0.02, 1.5 + pas * (e + 0.52), z - 2.8 + t * 2.8); a.ajouter(bloc(0.4, 0.14, 2.1, 0.03), betonC, xf - cote * 0.14, 1.5 + pas * (e + 0.52) - 0.82, z - 2.8 + t * 2.8); }
          a.ajouter(bloc(0.2, 0.2, 9.1, 0.03), m === betonC ? beton : betonC, xf, 1.5 + pas * e, z);
        }
        for (const t of [-1.4, 1.4, -4.4, 4.4]) a.ajouter(bloc(0.5, h, 0.35, 0.05, T.beton), m, xf, h / 2, z + t);
      }
      const as = pres ? a : loin; as.ajouter(bloc(3, 1.6, 3, 0.05, T.beton), betonF, x + 1, h + 0.7, z); as.ajouter(new THREE.CylinderGeometry(0.05, 0.05, 4, 6), metal, x - 2, h + 2, z);
    }
    // Le pont en béton (comme sur la photo du décor)
    a.ajouter(bloc(90, 1.3, 6.4, 0.12, T.beton), beton, 0, 9, -24); a.ajouter(bloc(90, 0.35, 7.2, 0.08, T.beton), betonC, 0, 9.75, -24); a.ajouter(bloc(90, 0.5, 2.6, 0.1, T.beton), betonF, 0, 8.2, -24);
    for (let i = -4; i <= 4; i++) {
      a.ajouter(tour([[1.15, 0], [1.1, 0.4], [0.72, 0.8], [0.66, 6], [0.95, 7.2], [1.6, 8.1]], 28), beton, i * 9 + 4.5, 0, -24);
      a.ajouter(bloc(3.4, 0.6, 5.4, 0.15, T.beton), betonF, i * 9 + 4.5, 8.05, -24);
    }
    for (let i = -44; i <= 44; i++) a.ajouter(bloc(0.07, 0.95, 0.07, 0), metal, i, 10.35, -20.7);
    for (const y of [10.4, 10.82]) a.ajouter(bloc(90, 0.08, 0.1, 0.02), metal, 0, y, -20.7);
    for (let i = -4; i <= 4; i++) { a.ajouter(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 10), metal, i * 10, 11.9, -21.2); a.ajouter(tube([[i * 10, 14, -21.2], [i * 10, 14.5, -20.9], [i * 10, 14.45, -20]], 0.05, 10, 7), metal); a.ajouter(bloc(0.24, 0.1, 0.7, 0.04), basic(0xfff4d0, { lueur: 1.2 }), i * 10, 14.4, -19.8); }

    // La place : bacs plantés, bancs, bornes, caisses d'oranges
    const bac = [], arb = [], fl = [], oranges = [];
    for (const [x, z] of [[-9.5, -9], [9.5, -9], [-15, -6], [15, -6]]) {
      a.ajouter(bloc(3.6, 0.9, 2.2, 0.12, T.beton), betonC, x, 0.4, z); a.ajouter(bloc(3.2, 0.1, 1.8, 0.02, T.terre), mat(0x6b4a30, { tex: 'terre' }), x, 0.84, z);
      arb.push({ x, y: 0.75, z, s: 1.05 + r() * 0.25 }); for (const k of [-1.15, 1.15]) bac.push({ x: x + k, y: 1.0, z: z + 0.2, s: 0.4 });
      for (let k = 0; k < 12; k++) fl.push({ x: x - 1.4 + k * 0.25, y: 0.84, z: z + 0.7 + r() * 0.15, s: 0.95, ry: r() * 6 });
    }
    // La fontaine au milieu de la place, qui jaillit pour de vrai
    const eau = mat(0x4fb4dc, { roughness: 0.04, metalness: 0.35, emissive: 0x1a6a90, emissiveIntensity: 0.25 });
    a.ajouter(tour([[3.0, 0], [3.1, 0.1], [3.1, 0.62], [2.98, 0.72], [2.75, 0.72], [2.7, 0.6], [2.7, 0.1]], 60), betonC, 0, 0, -13); a.ajouter(new THREE.CircleGeometry(2.72, 48).rotateX(-Math.PI / 2), eau, 0, 0.55, -13);
    a.ajouter(tour([[0.5, 0.3], [0.34, 0.7], [0.26, 1.6], [0.4, 1.8], [1.35, 2.1], [1.42, 2.24], [1.3, 2.24], [0.4, 2.02], [0.0001, 2.0]], 44), beton, 0, 0, -13); a.ajouter(new THREE.CircleGeometry(1.3, 40).rotateX(-Math.PI / 2), eau, 0, 2.2, -13);
    // Lierre sur les murs, mauvaises herbes, cailloux, feuilles mortes, rayons de lumière et gouttes dans l'air
    const grr = alea(66), cail = [], brins = []; for (let i = 0; i < 260; i++) cail.push({ x: (grr() - 0.5) * 38, y: 0.01, z: grr() < 0.5 ? -8.6 + grr() * 1.6 : 6 + grr() * 3, s: 0.02 + grr() * grr() * 0.09 });
    s.add(gravats(cail, [0xb0b4ba, 0x868c96, 0xd0d2d4]));
    for (let i = 0; i < 260; i++) { const p = Math.round((grr() - 0.5) * 24) * 1.5; brins.push({ x: grr() < 0.5 ? p : (grr() - 0.5) * 38, y: 0, z: grr() < 0.5 ? -8.2 - grr() * 3 : 5.6 + grr() * 3.4 }); }
    s.add(herbe(260, () => brins.pop() || null, (x, z, c) => c.setHSL(0.27, 0.5, 0.42), { taille: 0.32, graine: 67 }));
    s.add(chutes(36, { zone: [40, 14], centre: [0, -4], haut: 11, sol: 0.03, taille: 0.13, couleurs: [0x9ac048, 0xd8a83a], planent: true, attente: 4 }));
    s.add(flottants(110, { zone: [40, 10, 16], centre: [0, 5, -4], taille: 0.05, couleurs: [0xffffff, 0xcfeaff], vitesse: [0.3, 0.04, 0.05], force: 0.7 }));
    s.add(rayons([[-13, 0.16], [-5, 0.12], [5, 0.15], [12, 0.12]].map(([x, force]) => ({ x, y: 9, z: -15, l: 3, h: 19, incline: 0.35, force })), 0xeaf4ff));
    // Flaques qui reflètent le ciel, et une marelle à la craie
    const flaque = mat(0xd6eaff, { roughness: 0.02, metalness: 0.95, transparent: true, opacity: 0.7, depthWrite: false });
    for (const [x, z, l, p] of [[-6.5, 5.2, 1.7, 0.7], [7.6, 4.2, 1.3, 0.55], [-2, -5.6, 1.5, 0.5], [11, -5.4, 1.2, 0.5]]) { const g = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2); sculpter(g, (v) => { const t = Math.atan2(v.z, v.x), k = 1 + 0.16 * Math.sin(t * 3 + x) + 0.09 * Math.sin(t * 5); v.x *= k * l; v.z *= k * p; }); a.ajouter(g, flaque, x, 0.012, z); }
    const texMarelle = texCanvas(512, 256, (g) => { const q = alea(3); g.strokeStyle = 'rgba(255,255,255,.9)'; g.fillStyle = '#fff'; g.lineWidth = 6; g.font = '700 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const c = [[20, 92], [92, 92], [164, 56], [164, 128], [236, 92], [308, 56], [308, 128], [380, 92]]; c.forEach(([x, y], i) => { g.strokeStyle = ['#fff', '#ffd6e8', '#cfeaff', '#fff3b8'][i % 4]; g.strokeRect(x, y, 72, 72); g.fillText(i + 1, x + 36, y + 38); }); g.beginPath(); g.arc(452, 128, 36, -1.57, 1.57); g.stroke(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.globalAlpha = 0.5; g.fillRect(q() * 512, q() * 256, 3, 2); } });
    a.ajouter(new THREE.PlaneGeometry(5.4, 2.7).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texMarelle, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 3.2, 0.012, 4.6);
    s.add(volants(9, { oiseau: true, zone: [40, 6, 12], centre: [0, 17, -20], taille: 0.8, couleurs: [0xffffff, 0xcfd6e0], battement: 8, vitesse: 0.9 }));
    s.add(volants(7, { zone: [24, 1.2, 6], centre: [0, 1.8, -7] }));
    s.add(arbres(arb, [0x5fae3c, 0x7cc24a]), buissons(bac), fleurs(fl, [0xff9a2e, 0xffffff, 0xffd93d]));
    for (const x of [-4.2, 4.2]) { a.ajouter(bloc(3, 0.22, 0.85, 0.06, T.beton), betonC, x, 0.62, -7.4); for (const q of [-1.1, 1.1]) a.ajouter(bloc(0.35, 0.55, 0.7, 0.05, T.beton), betonF, x + q, 0.27, -7.4); }
    for (let i = -6; i <= 6; i++) if (i) { a.ajouter(tour([[0.17, 0], [0.17, 0.75], [0.12, 0.86], [0.0001, 0.9]], 18), metal, i * 2.1, 0, -4.2); a.ajouter(new THREE.CylinderGeometry(0.176, 0.176, 0.12, 18), orange, i * 2.1, 0.62, -4.2); }
    const cageot = mat(0xc98f50, { tex: 'bois', relief: 1.4 });
    for (const [x, z, y] of [[-12.4, -2.8, 0], [-13.6, -3.1, 0], [-12.9, -2.9, 0.62], [12.6, -3, 0], [13.8, -2.7, 0]]) {
      for (const k of [0.12, 0.32, 0.5]) { for (const q of [-1, 1]) { a.ajouter(bloc(1.1, 0.13, 0.05, 0.015, T.bois), cageot, x, y + k, z + q * 0.4); a.ajouter(bloc(0.05, 0.13, 0.8, 0.015, T.bois), cageot, x + q * 0.55, y + k, z); } }
      a.ajouter(bloc(1.1, 0.05, 0.8, 0, T.bois), cageot, x, y + 0.05, z); for (const q of [-1, 1]) for (const t of [-1, 1]) a.ajouter(bloc(0.08, 0.6, 0.08, 0.015), cageot, x + q * 0.5, y + 0.3, z + t * 0.35);
      if (y > 0 || x > 0 || x < -13) for (let i = 0; i < 12; i++) oranges.push({ x: x - 0.38 + (i % 4) * 0.25, y: y + 0.45 + (i % 2) * 0.05, z: z - 0.24 + ((i / 4) | 0) * 0.24, s: 0.14 });
    }
    s.add(instances(G.sphereBas, perso(0xff8a14, { roughness: 0.55 }), oranges, { ombre: true }));
    s.add(a.finir(), loin.finir({ ombres: false }));

    // Gobo en bas au milieu (x = 0, y = -150 dans Scratch). Il bouge de gauche à droite.
    s.add(this.hero.objet);
    this.hero.placer(0, 0, 0, 0);
    this.hero.reglages({ limites: { minX: -11, maxX: 11, minZ: 0, maxZ: 0 }, profondeur: false, vitesse: 9 });
    this.placerCamera(new THREE.Vector3(0, 6, 17), new THREE.Vector3(0, 4.5, 0));

    // La bouteille et la marque au sol qui montre où elle va tomber
    this.bouteille = creerBouteille();
    this.bouteille.objet.visible = false;
    s.add(this.bouteille.objet);
    this.cible = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.58, 48), basic(0xff8a00, { lueur: 1.4, transparent: true, opacity: 0.85, depthWrite: false }));
    this.cible.rotation.x = -Math.PI / 2; this.cible.position.y = 0.05; this.cible.visible = false;
    s.add(this.cible);
    this.attrapees = 0;
    this.tombe = false;
  }

  demarrer() {
    this.objectif('Bouteilles : 0 / 10  ·  Q ← → D');
    this.audio.voix('jus-d-orange'); // enregistré par Sacha
    this.apres(2, () => this.lancerBouteille(0));
  }

  lancerBouteille(x) {
    const b = this.bouteille.objet;
    b.position.set(x, 13, 0);
    b.rotation.set(0, 0, 0);
    b.visible = true;
    this.cible.position.x = x;
    this.cible.visible = true;
    this.tombe = true;
    // Comme Scratch (4 pas à chaque image) au début, puis de plus en plus vite.
    this.vitesse = Math.min(5.4, 4.2 + this.attrapees * 0.15);
  }

  update(dt) {
    // les gouttes de la fontaine
    if (Math.random() < dt * 45) this.fx.jet(new THREE.Vector3(0, 2.3, -13), { n: 2, forme: 'poussiere', couleurs: [0xffffff, 0xbfe8ff], vitesse: 1.1, haut: 3.2, gravite: 8, vie: 1.1, taille: 0.55 });
    if (!this.tombe) return;
    const b = this.bouteille.objet;
    if (this.enJeu) b.position.y -= this.vitesse * dt;
    b.rotation.y += dt * 2;
    b.rotation.z = Math.sin(this.temps * 5) * 0.2;
    const k = 1 - b.position.y / 13;
    this.cible.scale.setScalar(0.6 + k * 0.8);

    // Attrapée ?
    if (this.enJeu && this.hero.touche(b.position, 0.45, 1.4)) {
      this.tombe = false;
      b.visible = false; this.cible.visible = false;
      this.attrapees++;
      this.audio.sfx('point');
      this.fx.jet(b.position, { n: 18, couleurs: [0xffa51e, 0xffd36b, 0xffffff], vitesse: 3 });
      this.ajouterScore(1, b.position.clone().add(new THREE.Vector3(0, 1.5, 0)));
      this.objectif(`Bouteilles : ${this.attrapees} / 10  ·  Q ← → D`);
      if (this.attrapees >= 10) this.apres(0.5, () => this.gagner());
      else this.lancerBouteille(-10 + Math.random() * 20); // x au hasard, comme dans Scratch
      return;
    }
    // Touchée le sol ? (dans Scratch : le lutin « Sol » → Game over)
    if (this.enJeu && b.position.y <= 0) {
      this.tombe = false;
      b.visible = false; this.cible.visible = false;
      this.audio.sfx('splash');
      this.fx.jet(new THREE.Vector3(b.position.x, 0.1, 0), { n: 40, couleurs: [0xffa51e, 0xff7a00, 0xffd36b], vitesse: 5, haut: 2 });
      this.perdre('La bouteille est tombée par terre');
    }
  }
}
