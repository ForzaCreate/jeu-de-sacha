import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { toon, mesh } from '../engine/materials.js';
import { arbres, nuages, maison, instances } from '../models/decor.js';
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
    const s = this.scene;
    this.fondCiel('#5fb6ff', '#d8f1ff');
    s.fog = new THREE.Fog(0xcfeeff, 45, 140);
    this.lumieres({ ciel: 0xd6f0ff, sol: 0x4c8a2a });

    // Sol vert avec les collines
    const geo = new THREE.PlaneGeometry(140, 60, 140, 20);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      // les collines sont plus hautes au fond, et le chemin suit la fonction hauteur()
      const fond = z < -6 ? (-z - 6) * 0.25 * (1 + Math.sin(x * 0.12)) : 0;
      p.setY(i, this.hauteur(x) + fond);
    }
    geo.computeVertexNormals();
    const herbe = new THREE.Mesh(geo, toon(0x19c22a));
    s.add(herbe);

    // Le chemin (le trait noir du dessin devient un petit chemin de terre)
    const pts = [];
    for (let x = -40; x <= 31; x += 1) pts.push(new THREE.Vector3(x, this.hauteur(x) + 0.03, 0));
    for (let i = 0; i < pts.length; i++) pts[i].y = this.hauteur(pts[i].x) + 0.04;
    const bande = new THREE.Mesh(this.ruban(pts, 2.6), toon(0xd8b27a));
    s.add(bande);

    // La maison orange aux fenêtres bleues
    this.maison = maison();
    this.maison.position.set(36, this.hauteur(36), -0.5);
    s.add(this.maison);

    // Arbres, fleurs, nuages
    const pa = [];
    for (let i = 0; i < 40; i++) {
      const x = -45 + Math.random() * 90;
      const z = -9 - Math.random() * 25;
      if (Math.abs(x - 36) < 6 && z > -12) continue;
      pa.push({ x, y: this.hauteur(x) + (-z - 6) * 0.25 * (1 + Math.sin(x * 0.12)) - 0.2, z, s: 0.8 + Math.random() * 0.9 });
    }
    s.add(arbres(pa));
    const fleurs = [];
    const couleurs = [0xff5d8f, 0xffe14d, 0xffffff, 0xb36bff];
    this.fleursMeshes = couleurs.map(() => []);
    for (let i = 0; i < 160; i++) {
      const x = -40 + Math.random() * 80, z = (Math.random() < 0.5 ? -1 : 1) * (2.2 + Math.random() * 6);
      if (z < -6) continue;
      fleurs.push({ x, z, c: i % couleurs.length });
    }
    couleurs.forEach((c, k) => {
      const l = fleurs.filter((f) => f.c === k).map((f) => ({ x: f.x, y: this.hauteur(f.x) + 0.15, z: f.z, s: 0.14 }));
      s.add(instances(G.sphereBas, toon(c), l));
    });
    s.add(nuages(10, 70, 22));

    // Petits rochers le long du chemin
    const rochers = [];
    for (let i = 0; i < 18; i++) {
      const x = -38 + i * 4 + Math.random() * 2;
      rochers.push({ x, y: this.hauteur(x), z: (i % 2 ? 1 : -1) * 2.0, s: 0.25 + Math.random() * 0.2 });
    }
    s.add(instances(new THREE.DodecahedronGeometry(1, 0), toon(0x9aa0a6, { flatShading: true }), rochers));

    // Une flèche pour montrer où aller
    this.fleche = new THREE.Group();
    const f1 = mesh(G.cone, toon(0xffe14d, { emissive: 0x554400 }), 0, 0, 0, this.fleche);
    f1.scale.set(0.5, 0.8, 0.5); f1.rotation.z = Math.PI;
    this.fleche.position.set(31.5, this.hauteur(31.5) + 3.2, 0);
    s.add(this.fleche);

    // Gobo
    s.add(this.hero.objet);
    this.hero.placer(-32, this.hauteur(-32), 0, Math.PI / 2);
    this.hero.reglages({
      limites: { minX: -36, maxX: 33.2, minZ: -1.2, maxZ: 1.2 },
      profondeur: true,
      sol: (x) => this.hauteur(x),
    });
    this.placerCamera(new THREE.Vector3(-32, 4.5, 13), new THREE.Vector3(-30, 2, 0));
  }

  // Une bande plate qui suit une ligne (le chemin)
  ruban(pts, largeur) {
    const pos = [], idx = [];
    pts.forEach((p, i) => {
      pos.push(p.x, p.y, -largeur / 2, p.x, p.y, largeur / 2);
      if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  demarrer() { this.objectif('Va jusqu’à la maison →'); }

  detruire() { this.hero.objet.scale.setScalar(1); super.detruire(); }

  update(dt) {
    const h = this.hero;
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
