import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat, perso, mesh } from '../engine/materials.js';
import { Assemblage, bloc, peindre } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { arbres, buissons, fleurs, foretLointaine, herbe, maison, nuages, rochers, terrain, vague, volants, T } from '../models/decor.js';
import { champignons, chutes, flottants, gravats, rayons, souche } from '../models/details.js';
import { GEOS as G } from '../models/personnages.js';

// Niveau 1 — d'après le premier décor de Sacha : la colline verte et la maison orange.
// Défi : avancer jusqu'à la maison (dans Scratch : D pour avancer, Q pour reculer).
export class Colline extends Niveau {
  static titre = 'La colline';
  static icone = '🏡';
  static consigne = 'Avance avec <b>D</b> (et recule avec <b>Q</b>) jusqu’à la maison orange !<br>Les flèches marchent aussi.';
  static musique = 'calme';

  // Hauteur des collines (les deux bosses du dessin de Sacha)
  hauteur(x) {
    const bosse = (c, l, h) => h * Math.exp(-((x - c) * (x - c)) / (l * l));
    return bosse(-14, 6, 1.6) + bosse(2, 7, 2.6) + bosse(16, 5, 1.2);
  }

  creer() {
    const s = this.scene, r = alea(101);
    this.ciel({ haut: '#2f8fea', milieu: '#7cc4f8', bas: '#e4f5ff', sol: '#5b8a3a', soleil: [-6, 5, -7], nuages: 0.42 });
    s.fog = new THREE.Fog(0xcfe9fb, 40, 190);
    this.lumieres({ ciel: 0xd6f0ff, sol: 0x5c8a3a, soleil: 0xfff0d2, force: 3.3, dir: [-6, 9, 7], zone: 52 });

    // Sol vert avec les collines : hautes au fond, et le chemin suit la fonction hauteur()
    const H = (x, z) => {
      const fond = z < -6 ? (-z - 6) * 0.25 * (1 + Math.sin(x * 0.12)) : 0;
      const pres = Math.abs(z) > 2 ? vague(x * 1.6, z * 1.6) * 0.22 * Math.min(1, (Math.abs(z) - 2) / 3) : 0;
      return this.hauteur(x) + fond + pres;
    };
    const cVert = (x, z, c) => {
      const v = vague(x * 1.3 + 4, z * 1.3), t = vague(x * 0.45, z * 0.5 + 9);
      c.setHSL(0.285 - v * 0.022 - t * 0.02, 0.62 + t * 0.06, 0.37 + v * 0.045 + t * 0.03);
    };
    const bordChemin = (x) => 1.25 + Math.sin(x * 0.9) * 0.14 + Math.sin(x * 2.3) * 0.08;
    s.add(terrain({ l: 170, p: 74, cz: -10, nx: 230, nz: 90, hauteur: H, teinte: (x, z, c) => { cVert(x, z, c); c.multiplyScalar(1.25); } }));

    // Le chemin de terre (le trait noir du dessin), avec des bords irréguliers et de l'herbe qui déborde
    s.add(this.chemin(bordChemin));
    // Collines lointaines, en couches de plus en plus bleues
    for (const [z, h, c, g] of [[-62, 11, 0x6fae62, 1], [-95, 19, 0x86b99a, 2], [-135, 30, 0xa3c6cf, 3]]) {
      s.add(terrain({ l: 420, p: 60, cz: z, nx: 120, nz: 12, couleur: c, relief: 0.5, hauteur: (x, zz) => { const k = Math.cos((zz - z) / 60 * Math.PI); return k * h * (0.7 + 0.3 * Math.sin(x * 0.045 * (1 + g * 0.1) + g * 2) + 0.18 * Math.sin(x * 0.11 + g)) - 2; } }));
    }

    // La maison orange aux fenêtres bleues
    this.maison = maison();
    this.maison.position.set(36, this.hauteur(36), -0.5);
    s.add(this.maison);

    // De l'herbe épaisse qui bouge au vent (plus dense près du chemin)
    s.add(herbe(21000, (q) => {
      const x = -48 + q() * 92, z = q() < 0.62 ? 7.5 - q() * 15 : -7.5 - q() * 15, b = bordChemin(x);
      if (Math.abs(z) < b + 0.02 || (x > 32.6 && Math.abs(z + 0.5) < 2.9)) return null;
      return { x, y: H(x, z) - 0.03, z, t: Math.abs(z) < b + 0.5 ? 0.6 : z < -7.5 ? 1.35 : 1 };
    }, (x, z, c) => { cVert(x, z, c); c.multiplyScalar(1.28); }));

    // Arbres, buissons, fleurs, nuages
    const pa = [];
    for (let i = 0; i < 46; i++) {
      const x = -52 + r() * 104, z = -8.5 - r() * 26;
      if (Math.abs(x - 36) < 7 && z > -13) continue;
      pa.push({ x, y: H(x, z) - 0.15, z, s: 0.95 + r() * 0.75 });
    }
    s.add(arbres(pa));
    const pb = []; for (let i = 0; i < 26; i++) { const x = -48 + r() * 82, z = -5 - r() * 5; pb.push({ x, y: H(x, z), z, s: 0.38 + r() * 0.35 }); }
    pb.push({ x: 33.2, y: H(33, 3), z: 2.9, s: 0.5 }, { x: 35.2, y: H(35, 3), z: 2.9, s: 0.42 }, { x: 37.6, y: H(37, 3), z: 2.8, s: 0.52 });
    s.add(buissons(pb));
    const fl = [];
    for (let i = 0; i < 90; i++) { // par petits bouquets
      const cx = -44 + r() * 78, cz = (r() < 0.5 ? -1 : 1) * (2.1 + r() * 4.2);
      for (let k = 0; k < 4; k++) { const x = cx + (r() - 0.5) * 1.3, z = cz + (r() - 0.5) * 1.1; if (Math.abs(z) > 1.6 && x < 32) fl.push({ x, y: H(x, z), z, ry: r() * 6.3, s: 1.1 + r() * 0.5 }); }
    }
    s.add(fleurs(fl));
    s.add(nuages(9, 120, 34));
    const bois = [];
    for (let i = 0; i < 260; i++) { const [z0, h, g] = [[-62, 11, 1], [-95, 19, 2]][i % 2], x = -130 + r() * 260, z = z0 + 4 + r() * 16, k = Math.cos((z - z0) / 60 * Math.PI); bois.push({ x, z, y: k * h * (0.7 + 0.3 * Math.sin(x * 0.045 * (1 + g * 0.1) + g * 2) + 0.18 * Math.sin(x * 0.11 + g)) - 1.4, s: 1.1 + r() * 1.5 }); }
    s.add(foretLointaine(bois, [0x4f9a4a, 0x67ad55, 0x3f8a52]));
    s.add(volants(16, { zone: [64, 1.6, 9], centre: [-2, 3.4, 0.5] }));
    s.add(volants(9, { oiseau: true, zone: [70, 6, 20], centre: [0, 22, -45], taille: 1.3, couleurs: [0xffffff, 0xe4ecf4], battement: 6, vitesse: 0.7 }));

    // Petits rochers le long du chemin
    const ro = [];
    for (let i = 0; i < 26; i++) {
      const x = -40 + i * 2.8 + r() * 2, z = (i % 2 ? 1 : -1) * (1.7 + r() * 0.6);
      ro.push({ x, y: H(x, z) + 0.03, z, s: 0.16 + r() * 0.24, ry: r() * 6 });
    }
    for (let i = 0; i < 14; i++) { const x = -46 + r() * 84, z = -7 - r() * 12; ro.push({ x, y: H(x, z), z, s: 0.6 + r() * 0.9, ry: r() * 6 }); }
    s.add(rochers(ro));

    // Champignons, souches, cailloux du chemin, pollen, feuilles qui tombent et rayons de soleil
    const ch = []; for (let i = 0; i < 26; i++) { const cx = -44 + r() * 80, cz = r() < 0.4 ? 3 + r() * 2.5 : -3.4 - r() * 5; for (let k = 0; k < 3; k++) { const x = cx + (r() - 0.5) * 0.9, z = cz + (r() - 0.5) * 0.7; if (x < 32) ch.push({ x, y: H(x, z) - 0.02, z, s: 0.7 + r() * 0.9, ry: r() * 6, rz: (r() - 0.5) * 0.3 }); } }
    s.add(champignons(ch));
    const gr = []; for (let i = 0; i < 420; i++) { const x = -44 + r() * 77, z = (r() < 0.75 ? (r() < 0.5 ? 1 : -1) * (0.95 + r() * 0.6) : (r() - 0.5) * 1.7); gr.push({ x, y: this.hauteur(x) + 0.03, z, s: 0.025 + r() * r() * 0.09 }); }
    s.add(gravats(gr, [0xc9a878, 0xa58a68, 0xdac4a0]));
    s.add(flottants(110, { zone: [74, 6, 14], centre: [-4, 4.4, 1], taille: 0.06, couleurs: [0xfff6c8, 0xffffff], vitesse: [0.35, 0.05, 0.1], force: 0.8 }));
    s.add(chutes(34, { zone: [78, 9], centre: [-6, -7], haut: 7.5, sol: 1.2, taille: 0.13, couleurs: [0xc6d84a, 0x7fbf3c], planent: true, attente: 2 }));
    s.add(rayons(Array.from({ length: 9 }, (_, i) => ({ x: -40 + i * 9 + r() * 4, y: 7.5, z: -7 - r() * 4, l: 1.6 + r() * 2, h: 12, incline: 0.45, force: 0.1 + r() * 0.1 }))));

    // Barrière en bois au bord du chemin, et un panneau vers la maison
    const b = new Assemblage(), planche = mat(0xa9763f, { tex: 'bois', relief: 2, roughness: 0.9 });
    for (const [x0, n] of [[-30, 5], [-9, 6], [17, 6]]) for (let i = 0; i <= n; i++) {
      const x = x0 + i * 1.7, z = -2.5, y = H(x, z);
      b.ajouter(bloc(0.17, 1.15, 0.17, 0.045, T.bois), planche, x, y + 0.45, z, { rz: (r() - 0.5) * 0.12, rx: (r() - 0.5) * 0.1 });
      if (i < n) for (const h of [0.45, 0.8]) { const y2 = H(x + 1.7, z), dy = y2 - y; b.ajouter(bloc(Math.hypot(1.85, dy), 0.12, 0.06, 0.03, T.bois), planche, x + 0.85, y + dy / 2 + h, z + 0.1, { rz: Math.atan2(dy, 1.7) + (r() - 0.5) * 0.04 }); }
    }
    for (const [x, z, q] of [[-22, -4.3, 1.1], [9, -4, 0.9], [26, 4.2, 0.8]]) souche(b, x, H(x, z), z, q, x);
    const xp = -26, yp = H(xp, -1.9);
    b.ajouter(bloc(0.16, 1.9, 0.16, 0.04, T.bois), planche, xp, yp + 0.8, -1.95);
    b.ajouter(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.8, -0.24], [0.55, -0.24], [0.9, 0], [0.55, 0.24], [-0.8, 0.24]].map((q) => new THREE.Vector2(...q))), { depth: 0.08, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), planche, xp + 0.1, yp + 1.5, -1.85, { rz: 0.05 });
    s.add(b.finir());

    // Une flèche pour montrer où aller
    this.fleche = new THREE.Group();
    const or = perso(0xffd93d, { emissive: 0xffa800, emissiveIntensity: 0.7, roughness: 0.3 });
    const f1 = mesh(G.cone, or, 0, 0, 0, this.fleche); f1.scale.set(0.5, 0.7, 0.5); f1.rotation.z = Math.PI;
    const f2 = mesh(G.capsule, or, 0, 0.6, 0, this.fleche); f2.scale.set(0.18, 0.26, 0.18);
    f1.castShadow = f2.castShadow = true;
    this.fleche.position.set(31.5, this.hauteur(31.5) + 3.2, 0);
    s.add(this.fleche);

    // Gobo
    s.add(this.hero.objet);
    this.hero.placer(-32, this.hauteur(-32), 0, Math.PI / 2);
    this.hero.reglages({
      limites: { minX: -36, maxX: 33.2, minZ: -1.2, maxZ: 1.2 },
      profondeur: true,
      // le chemin est un peu bombé : Gobo marche dessus, pas dedans
      sol: (x, z) => this.hauteur(x) + 0.062 * Math.max(0, 1 - (z / bordChemin(x)) ** 4),
      poussieres: [0xe3c79a, 0xd2b07c],
    });
    this.placerCamera(new THREE.Vector3(-32, 4.5, 13), new THREE.Vector3(-30, 2, 0));
  }

  // Le chemin : une bande de terre bombée, plus sombre sur les bords
  chemin(bord) {
    const pos = [], uv = [], idx = [], n = 7;
    let c = 0;
    for (let x = -60; x <= 33.5; x += 0.5, c++) {
      for (let i = 0; i < n; i++) {
        const k = (i / (n - 1)) * 2 - 1, z = k * (bord(k > 0 ? x : x + 40) + 0.12);
        pos.push(x, this.hauteur(x) + 0.05 * (1 - k * k * k * k) + 0.008, z); uv.push(x / T.terre, -z / T.terre);
        if (c && i) { const a = c * n + i; idx.push(a - n - 1, a - n, a - 1, a - n, a, a - 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.reverse()); g.computeVertexNormals(); }
    peindre(g, (v, col) => { const k = Math.min(1, Math.abs(v.z) / bord(v.x)); col.setHex(0xe8bf85).multiplyScalar(1.12 - 0.42 * k ** 4); });
    const m = new THREE.Mesh(g, mat(0xffffff, { tex: 'terre', relief: 1.2, roughness: 1, vertexColors: true }));
    m.receiveShadow = true;
    return m;
  }

  demarrer() { this.objectif('Va jusqu’à la maison →'); }

  detruire() { this.hero.objet.scale.setScalar(1); super.detruire(); }

  update(dt) {
    const h = this.hero;
    this.ombresSur(h.pos.x + 2, 0, -4);
    this.fleche.position.y = this.hauteur(31.5) + 3.2 + Math.sin(this.temps * 4) * 0.3;
    this.fleche.rotation.y += dt * 2;
    this.suivreCamera(h.pos, new THREE.Vector3(1.5, 3.8, 11), dt, 4, new THREE.Vector3(2, 1.2, 0));

    // Dans Scratch : quand Gobo touche la couleur bleue de la maison → décor suivant
    if (this.enJeu && h.pos.x > 33) {
      h.controle = false;
      this.audio.sfx('porte');
      this.fx.jet(new THREE.Vector3(33.5, h.pos.y + 1, 0), { n: 30, couleurs: [0x8eb4bf, 0xffffff, 0xffe14d] });
      this.entre = true;
      this.gagner();
    }
    // Gobo rapetisse en passant la porte, comme s'il entrait dans la maison
    if (this.entre) {
      const k = Math.max(0, h.objet.scale.x - dt * 1.2);
      h.objet.scale.setScalar(k);
    }
  }
}
