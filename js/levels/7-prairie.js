import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { basic, mat, mesh } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { arbres, buissons, fleurs, foretLointaine, herbe, nuages, rochers, terrain, vague, volants, T } from '../models/decor.js';

// Les obstacles, vus de côté : x0-x1 = de gauche à droite, y0-y1 = de bas en haut. On ne peut pas les traverser.
const PIERRE = { x0: -7.1, x1: -4.9, y0: 0, y1: 1.15 };
const PIERRE_BASSE = { x0: -1.4, x1: 3.2, y0: 0, y1: 1.0 }, PIERRE_HAUTE = { x0: -1.4, x1: 3.2, y0: 3.75, y1: 6.2 };
const MUR = { x0: 9.4, x1: 10.7, y0: 4.6, y1: 12.2 }, FALAISE = { x0: 13.7, x1: 34, y0: 0, y1: 9.2 };
const PICS = [9.6, 10.5], PANNEAU = 22;

// Niveau 7 — la prairie (idée de Sacha, 22/12/2026). Giga s'est enfuie : Gobo court, saute sur les pierres
// et par-dessus les deux pics, grimpe entre les deux murs avec N, puis on clique sur la flèche.
export class Prairie extends Niveau {
  static titre = 'La prairie';
  static icone = '🏃';
  static consigne = '<b>Rattrape la voleuse !</b><br><b>Espace</b> : sauter au-dessus des obstacles.<br><b>N</b> : sauter d’un mur à l’autre. Attention aux pics !';
  static musique = 'plaine';
  static clics = true;

  creer() {
    const s = this.scene, r = alea(707);
    this.ciel({ haut: '#2f86e0', milieu: '#86c8f6', bas: '#eaf7ff', sol: '#5b8a4a', soleil: [-7, 7, 6], nuages: 0.45 });
    s.fog = new THREE.Fog(0xd4ecfb, 40, 190);
    this.lumieres({ ambiance: 0.6, ciel: 0xd6f0ff, sol: 0x5c8a4a, douce: 0.5, soleil: 0xfff2d8, force: 3.1, dir: [-5, 9, 8], zone: 46 });

    // La prairie : plate là où Gobo court, vallonnée derrière
    const H = (x, z) => { const d = Math.max(0, -z - 5) / 12; return Math.min(1.8, d) * (1.1 + vague(x * 0.7, z * 0.7) * 1.2); };
    const cPre = (x, z, c) => { const v = vague(x * 1.2 + 2, z * 1.2), t = vague(x * 0.4, z * 0.5 + 5); c.setHSL(0.31 - v * 0.02 - t * 0.02, 0.5 + t * 0.05, 0.36 + v * 0.04 + t * 0.03); };
    s.add(terrain({ l: 220, p: 90, cx: 8, cz: -28, nx: 180, nz: 80, hauteur: H, teinte: (x, z, c) => { cPre(x, z, c); c.multiplyScalar(1.25); } }));
    s.add(herbe(12000, (q) => {
      const x = -26 + q() * 66, z = q() < 0.6 ? 7 - q() * 13 : -6 - q() * 20;
      if (x > FALAISE.x0 - 0.2 && z < 2.6 && z > -4.2) return null;
      return { x, y: H(x, z) - 0.03, z, t: z < -6 ? 1.4 : Math.abs(z) < 1 ? 0.55 : 0.85 };
    }, (x, z, c) => { cPre(x, z, c); c.multiplyScalar(1.3); }));
    const fl = [];
    for (let i = 0; i < 130; i++) { const cx = -24 + r() * 60, cz = 6 - r() * 22; for (let k = 0; k < 3; k++) { const x = cx + (r() - 0.5) * 1.5, z = cz + (r() - 0.5) * 1.5; if (Math.abs(z) < 0.9 || (x > 13 && z < 2.8 && z > -4.4)) continue; fl.push({ x, y: H(x, z), z, ry: r() * 6.3, s: 1 + r() * 0.5 }); } }
    s.add(fleurs(fl, [0xb48bff, 0x6fa8ff, 0xffffff, 0xff9bd2]));
    const pa = []; for (let i = 0; i < 34; i++) { const x = -34 + r() * 84, z = -13 - r() * 24; pa.push({ x, y: H(x, z) - 0.15, z, s: 1.1 + r() * 0.9 }); }
    s.add(arbres(pa));
    const pb = []; for (let i = 0; i < 22; i++) { const x = -26 + r() * 64, z = -7 - r() * 4; pb.push({ x, y: H(x, z), z, s: 0.4 + r() * 0.35 }); }
    s.add(buissons(pb));
    for (const [z, h, c, k] of [[-85, 11, 0x7fb574, 1], [-118, 19, 0x93bfae, 2], [-150, 28, 0xabc9d8, 3]]) s.add(terrain({ l: 460, p: 60, cz: z, nx: 110, nz: 12, couleur: c, relief: 0.5, hauteur: (x, zz) => Math.cos((zz - z) / 60 * Math.PI) * h * (0.7 + 0.3 * Math.sin(x * 0.045 + k * 2) + 0.15 * Math.sin(x * 0.11 + k)) - 2 }));
    const bois = []; for (let i = 0; i < 130; i++) { const x = -130 + r() * 270, z = -80 + r() * 12; bois.push({ x, z, y: Math.cos((z + 85) / 60 * Math.PI) * 11 * (0.7 + 0.3 * Math.sin(x * 0.045 + 2) + 0.15 * Math.sin(x * 0.11 + 1)) - 1.4, s: 1.3 + r() * 1.8 }); }
    s.add(foretLointaine(bois, [0x5a9a4a, 0x6fae5a, 0x4f8a56]));
    s.add(nuages(9, 150, 42));
    s.add(volants(14, { zone: [40, 1.6, 10], centre: [4, 1.6, -4] }));

    // Les pierres de Sacha
    const roche = (b, ry, dessous = 0) => {
      const g = new THREE.Group(), l = (b.x1 - b.x0) / 2, h = b.y1 - b.y0 + dessous;
      g.add(rochers([{ x: 0, y: 0, z: 0, s: 1, ry }], 0xb4b6c4));
      const boite = new THREE.Box3().setFromObject(g), t = boite.getSize(new THREE.Vector3());
      g.scale.set(l * 2.12 / t.x, h * 1.04 / t.y, 2.9 / t.z);
      g.position.set((b.x0 + b.x1) / 2, b.y1 - boite.max.y * g.scale.y, 0);
      s.add(g);
    };
    roche(PIERRE, 0.4, 0.5); roche(PIERRE_BASSE, 1, 0.8); roche(PIERRE_HAUTE, 2.2);

    // Le mur suspendu au-dessus des deux pics, la falaise en face, et le panneau avec la flèche
    const a = new Assemblage(), brique = mat(0xb9a3c9, { tex: 'brique', relief: 1.4 }), terre = mat(0x9a7a66, { tex: 'roche', relief: 1.3, roughness: 0.95 }), gazon = mat(0x63b04a, { tex: 'herbe' });
    const acier = mat(0xdfe3ee, { metalness: 0.5, roughness: 0.3 }), bois2 = mat(0x8a5a30, { tex: 'bois' });
    const boite = (b, z, p, m, bord, dy = 0) => a.ajouter(bloc(b.x1 - b.x0, b.y1 - b.y0 - dy, p, bord, 3), m, (b.x0 + b.x1) / 2, (b.y0 + b.y1 - dy) / 2, z);
    boite(MUR, 0, 2.8, brique, 0.1);
    boite(FALAISE, -0.8, 6.4, terre, 0.12, 0.4);
    a.ajouter(bloc(FALAISE.x1 - FALAISE.x0 + 0.2, 0.42, 6.6, 0.18, T.herbe), gazon, (FALAISE.x0 + FALAISE.x1) / 2 - 0.05, FALAISE.y1 - 0.21, -0.8);
    for (const x of PICS) a.ajouter(new THREE.ConeGeometry(0.42, 1.0, 24), acier, x, 0.48, 0);
    a.ajouter(bloc(0.22, 2.6, 0.22, 0.04, T.bois), bois2, PANNEAU, FALAISE.y1 + 1.2, -0.9);
    s.add(a.finir());
    // herbe et fleurs en haut de la falaise
    s.add(herbe(900, (q) => { const x = FALAISE.x0 + 0.3 + q() * 19, z = -3.8 + q() * 6; return { x, y: FALAISE.y1 - 0.04, z, t: Math.abs(z) < 0.9 ? 0.45 : 0.8 }; }, (x, z, c) => { cPre(x, z, c); c.multiplyScalar(1.3); }, { graine: 23 }));

    this.panneau = new THREE.Group(); this.panneau.position.set(PANNEAU, FALAISE.y1 + 3, -0.7);
    mesh(bloc(3, 1.9, 0.22, 0.14), mat(0x5b3fc4, { roughness: 0.5 }), 0, 0, 0, this.panneau).castShadow = true;
    const f = new THREE.Shape(); [[-1, 0.24], [0.15, 0.24], [0.15, 0.62], [1.05, 0], [0.15, -0.62], [0.15, -0.24], [-1, -0.24]].forEach((p, i) => f[i ? 'lineTo' : 'moveTo'](...p));
    mesh(new THREE.ExtrudeGeometry(f, { depth: 0.08, bevelEnabled: false }), basic(0xffffff), 0, 0, 0.11, this.panneau);
    s.add(this.panneau);
    this.cible = { objet: this.panneau, rayonClic: 1.9, centreY: 0 };

    s.add(this.hero.objet);
    this.hero.placer(-14, 0, 0, Math.PI / 2);
    this.hero.reglages({
      limites: { minX: -16, maxX: 27, minZ: 0, maxZ: 0 }, profondeur: false, poussieres: [0xd2e8b8, 0xe8f2d8],
      solides: [PIERRE, PIERRE_BASSE, PIERRE_HAUTE, MUR, FALAISE],
      murs: { gauche: { x: MUR.x1, y0: MUR.y0, y1: MUR.y1 }, droite: { x: FALAISE.x0, y0: 0, y1: FALAISE.y1 }, pas: 1.9 },
    });
    this.regarder(null);
  }

  // La caméra suit Gobo, et monte avec lui entre les murs.
  regarder(dt) {
    const p = this.hero.pos, x = THREE.MathUtils.clamp(p.x + 2, -9, 21), y = Math.max(0, p.y - 1) * 0.92;
    this.suivreCamera(new THREE.Vector3(x, y, 0), new THREE.Vector3(0, 3.7, 14), dt, 4, new THREE.Vector3(0, 2.7, 0));
    this.ombresSur(x, 0, 0);
  }

  demarrer() {
    this.hud.etiquette('Rattrape la voleuse !', 'Espace : sauter au-dessus des obstacles  ·  N : sauter d’un mur à l’autre');
    this.enHaut = false;
  }

  clic(rayon) {
    if (!this.enJeu || !this.cibleTouchee(rayon, [this.cible])) return;
    if (!this.enHaut) { this.hud.flottant(this.panneau.position.clone(), 'Monte d’abord !'); return; }
    this.audio.sfx('clic');
    this.gagner();
  }

  update(dt) {
    const h = this.hero, p = h.pos;
    this.regarder(dt);
    this.panneau.scale.setScalar(this.enHaut ? 1 + Math.sin(this.temps * 5) * 0.06 : 1);
    if (!this.enJeu) return;
    if (!h.bond && p.y < 0.85 && PICS.some((x) => Math.abs(p.x - x) < 0.62)) {
      this.fx.jet(p, { n: 20, couleurs: [0xffffff, 0xb48bff] });
      this.perdre('Gobo a touché les pics');
      return;
    }
    if (!this.enHaut && h.auSol && p.y > FALAISE.y1 - 0.1) {
      this.enHaut = true;
      this.audio.sfx('etoile');
      this.hud.etiquette('Clique sur la flèche !', 'Tu as réussi à monter');
    }
  }
}
