import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { basic, mat, mesh } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { arbres, buissons, fleurs, foretLointaine, herbe, nuages, pierre, terrain, vague, volants, T } from '../models/decor.js';
import { champignons, chutes, flottants, gravats, lierre, rayons, souche } from '../models/details.js';

// Les obstacles, vus de côté : x0-x1 = de gauche à droite, y0-y1 = de bas en haut. On ne peut pas les traverser.
const PIERRE = { x0: -7.1, x1: -4.9, y0: 0, y1: 1.15 };
const PIERRE_BASSE = { x0: -1.4, x1: 3.2, y0: 0, y1: 1.0 }, PIERRE_HAUTE = { x0: -1.4, x1: 3.2, y0: 4.2, y1: 6.6 };
// Le dessous de la pierre haute est arrondi : la tête de Gobo ne cogne que là où on voit vraiment la pierre.
const COGNE = { x0: -0.7, x1: 2.5, y0: 4.2, y1: 6.6, marge: 0.1 };
const MUR = { x0: 9.4, x1: 10.7, y0: 4.6, y1: 12.2 }, FALAISE = { x0: 13.7, x1: 34, y0: 0, y1: 9.2 };
const PICS = [9.6, 10.5], PANNEAU = 22;

// Niveau 7 — la prairie (idée de Sacha, 22/12/2026). Giga s'est enfuie : Gobo court, saute sur les pierres
// et par-dessus les deux pics, grimpe entre les deux murs avec N, puis dépasse le panneau avec la flèche.
export class Prairie extends Niveau {
  static titre = 'La prairie';
  static icone = '🏃';
  static consigne = '<b>Rattrape la voleuse !</b><br><b>Espace</b> : sauter au-dessus des obstacles.<br><b>N</b> : sauter d’un mur à l’autre. Attention aux pics !';
  static musique = 'plaine';

  creer() {
    const s = this.scene, r = alea(707);
    this.ciel({ haut: '#2f86e0', milieu: '#86c8f6', bas: '#eaf7ff', sol: '#5b8a4a', soleil: [-7, 7, 6], nuages: 0.45 });
    s.fog = new THREE.Fog(0xd4ecfb, 40, 190);
    this.lumieres({ ambiance: 0.6, ciel: 0xd6f0ff, sol: 0x5c8a4a, douce: 0.5, soleil: 0xfff2d8, force: 3.1, dir: [-5, 9, 8], zone: 46 });

    // La prairie : plate là où Gobo court, vallonnée derrière
    const H = (x, z) => { const d = Math.max(0, -z - 5) / 12; return Math.min(1.8, d) * (1.1 + vague(x * 0.7, z * 0.7) * 1.2); };
    const cPre = (x, z, c) => { const v = vague(x * 1.2 + 2, z * 1.2), t = vague(x * 0.4, z * 0.5 + 5); c.setHSL(0.31 - v * 0.02 - t * 0.02, 0.5 + t * 0.05, 0.36 + v * 0.04 + t * 0.03); };
    s.add(terrain({ l: 220, p: 90, cx: 8, cz: -28, nx: 180, nz: 80, hauteur: H, teinte: (x, z, c) => { cPre(x, z, c); c.multiplyScalar(1.25); } }));
    s.add(herbe(20000, (q) => {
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

    // Champignons, souches, pollen, feuilles qui volent, rayons de soleil et petits cailloux au pied des pierres
    const ch = []; for (let i = 0; i < 26; i++) { const cx = -22 + r() * 58, cz = r() < 0.35 ? 2.6 + r() * 2.6 : -2.4 - r() * 7; if (cx > 12.5 && cz < 3.4 && cz > -5) continue; for (let k = 0; k < 3; k++) { const x = cx + (r() - 0.5), z = cz + (r() - 0.5) * 0.7; ch.push({ x, y: H(x, z) - 0.02, z, s: 0.8 + r(), ry: r() * 6, rz: (r() - 0.5) * 0.3 }); } }
    s.add(champignons(ch, 0xd8452f));
    const gr = []; for (const b of [PIERRE, PIERRE_BASSE, { x0: 9, x1: 13.6 }, { x0: 13.4, x1: 33 }]) for (let i = 0; i < 60; i++) gr.push({ x: b.x0 - 0.5 + r() * (b.x1 - b.x0 + 1), y: 0.02, z: b.x0 > 13 ? 2.45 + r() * 0.8 : (r() < 0.5 ? -1 : 1) * (1.1 + r() * 0.9), s: 0.03 + r() * r() * 0.16 });
    s.add(gravats(gr, [0xb4b6c4, 0x8f8a96, 0xa08a78]));
    s.add(flottants(130, { zone: [60, 7, 14], centre: [6, 4, 0], taille: 0.06, couleurs: [0xfff6c8, 0xffffff], vitesse: [0.35, 0.05, 0.1], force: 0.8 }));
    s.add(chutes(34, { zone: [66, 12], centre: [6, -13], haut: 9, sol: 0.8, taille: 0.14, couleurs: [0xb8d84a, 0x7fbf3c], planent: true, attente: 2 }));
    s.add(chutes(12, { zone: [1.6, 1.6], centre: [13.2, 0.4], haut: 9, taille: 0.08, couleurs: [0x8a6e5c, 0xa58a74], attente: 3, graine: 54 }));
    s.add(rayons(Array.from({ length: 8 }, (_, i) => ({ x: -24 + i * 8 + r() * 4, y: 8.5, z: -10 - r() * 4, l: 1.8 + r() * 2, h: 14, incline: 0.42, force: 0.1 + r() * 0.08 }))));
    // du lierre qui descend de la falaise et du mur
    const li = []; for (let i = 0; i < 16; i++) li.push([FALAISE.x0 + 0.6 + i * 1.2, FALAISE.y1 - 0.2, 2.46, 1.5 + r() * 3.5]); for (const x of [MUR.x0 + 0.3, MUR.x1 - 0.4]) li.push([x, MUR.y1, 1.46, 2.5 + r() * 2]);
    s.add(lierre(li));

    // Les pierres de Sacha
    s.add(pierre(PIERRE, { ry: 0.4, dessous: 0.5 }), pierre(PIERRE_BASSE, { ry: 1, dessous: 0.8 }), pierre(PIERRE_HAUTE, { ry: 2.2 }));

    // Le mur suspendu au-dessus des deux pics, la falaise en face, et le panneau avec la flèche
    const a = new Assemblage(), brique = mat(0xb9a3c9, { tex: 'brique', relief: 1.4 }), terre = mat(0x9a7a66, { tex: 'roche', relief: 1.3, roughness: 0.95 }), gazon = mat(0x63b04a, { tex: 'herbe' });
    const acier = mat(0xdfe3ee, { metalness: 0.5, roughness: 0.3 }), bois2 = mat(0x8a5a30, { tex: 'bois' });
    const boite = (b, z, p, m, bord, dy = 0) => a.ajouter(bloc(b.x1 - b.x0, b.y1 - b.y0 - dy, p, bord, 3), m, (b.x0 + b.x1) / 2, (b.y0 + b.y1 - dy) / 2, z);
    boite(MUR, 0, 2.8, brique, 0.1);
    boite(FALAISE, -0.8, 6.4, terre, 0.12, 0.4);
    a.ajouter(bloc(FALAISE.x1 - FALAISE.x0 + 0.2, 0.42, 6.6, 0.18, T.herbe), gazon, (FALAISE.x0 + FALAISE.x1) / 2 - 0.05, FALAISE.y1 - 0.21, -0.8);
    for (const x of PICS) a.ajouter(new THREE.ConeGeometry(0.42, 1.0, 24), acier, x, 0.48, 0);
    for (const [x, z, q] of [[-10.5, -3.6, 1.1], [6.5, -4.4, 1.3]]) souche(a, x, H(x, z), z, q, x);
    a.ajouter(bloc(0.22, 2.6, 0.22, 0.04, T.bois), bois2, PANNEAU, FALAISE.y1 + 1.2, -0.9);
    s.add(a.finir());
    // herbe et fleurs en haut de la falaise
    s.add(herbe(900, (q) => { const x = FALAISE.x0 + 0.3 + q() * 19, z = -3.8 + q() * 6; return { x, y: FALAISE.y1 - 0.04, z, t: Math.abs(z) < 0.9 ? 0.45 : 0.8 }; }, (x, z, c) => { cPre(x, z, c); c.multiplyScalar(1.3); }, { graine: 23 }));

    this.panneau = new THREE.Group(); this.panneau.position.set(PANNEAU, FALAISE.y1 + 3, -0.7);
    mesh(bloc(3, 1.9, 0.22, 0.14), mat(0x5b3fc4, { roughness: 0.5 }), 0, 0, 0, this.panneau).castShadow = true;
    const f = new THREE.Shape(); [[-1, 0.24], [0.15, 0.24], [0.15, 0.62], [1.05, 0], [0.15, -0.62], [0.15, -0.24], [-1, -0.24]].forEach((p, i) => f[i ? 'lineTo' : 'moveTo'](...p));
    mesh(new THREE.ExtrudeGeometry(f, { depth: 0.08, bevelEnabled: false }), basic(0xffffff), 0, 0, 0.11, this.panneau);
    s.add(this.panneau);

    s.add(this.hero.objet);
    this.hero.placer(-14, 0, 0, Math.PI / 2);
    this.hero.reglages({
      limites: { minX: -16, maxX: 27, minZ: 0, maxZ: 0 }, profondeur: false, poussieres: [0xd2e8b8, 0xe8f2d8],
      solides: [PIERRE, PIERRE_BASSE, COGNE, MUR, FALAISE],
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
    if (this.enHaut && p.x > PANNEAU) { this.audio.sfx('etoile'); this.gagner(); return; }
    if (!this.enHaut && h.auSol && p.y > FALAISE.y1 - 0.1) {
      this.enHaut = true;
      this.audio.sfx('etoile');
      this.hud.etiquette('Suis la flèche !', 'Dépasse le panneau pour continuer');
    }
  }
}
