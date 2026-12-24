import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { mat, basic, mesh } from '../engine/materials.js';
import { peindre, sculpter } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { instances, lave, panache, rochers, terrain, T } from '../models/decor.js';
import { chutes, cristaux, flottants, gravats } from '../models/details.js';
import { creerTambour } from '../models/personnages.js';

// Niveau 3 — le volcan. Dans Scratch : 10 tambours arrivent de la droite,
// il faut sauter par-dessus avec Espace. Si un tambour touche Gobo : perdu.
export class Volcan extends Niveau {
  static titre = 'Le volcan';
  static icone = '🌋';
  static consigne = 'Appuie sur <b>Espace</b> pour sauter par-dessus les <b>10 tambours</b> !';
  static musique = 'volcan';

  creer() {
    const s = this.scene, r = alea(303);
    this.ciel({ haut: '#1d1550', milieu: '#6a2a78', bas: '#ff8a4a', sol: '#5a1404', soleil: [-7, 3.1, -16], cSoleil: '#ffcf80', disque: 0.085, nuages: 0.62, cNuage: '#ff8a6a', cOmbre: '#3a2260' });
    s.fog = new THREE.Fog(0x7a3458, 34, 190);
    s.userData.net = [45, 150]; // le volcan est la vedette : il reste presque net
    this.lumieres({ ambiance: 0.42, ciel: 0xb0b4ff, sol: 0xb0401a, douce: 0.95, soleil: 0xffe6cc, force: 3, dir: [-5, 8, 7], zone: 40 });
    // la lave éclaire le chemin par en dessous
    for (const [x, z] of [[-7, 4.6], [7, 4.6], [0, -5]]) { const l = new THREE.PointLight(0xff7a2a, 9, 11, 1.8); l.position.set(x, 0.4, z); s.add(l); }

    // Le chemin de roche où Gobo se tient : grosses dalles de lave refroidie, bords cassés
    const basalte = mat(0x7c7a94, { tex: 'basalte', relief: 1.4, roughness: 0.82, vertexColors: true });
    const g = new THREE.PlaneGeometry(64, 7.4, 200, 30); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; let n = 0;
    sculpter(g, (v) => {
      uv.setXY(n++, v.x / T.basalte, -v.z / T.basalte);
      const bord = 2.75 + Math.sin(v.x * 1.7) * 0.12 + Math.sin(v.x * 4.1 + 1) * 0.09, d = Math.abs(v.z) - bord;
      if (d > 0) { v.y = -Math.min(1.3, d * 2.6); v.z = Math.sign(v.z) * (bord + Math.min(0.42, d * 0.5) + Math.sin(v.x * 6 + v.y * 5) * 0.05); }
    });
    // les bords, tout près de la lave, rougeoient
    peindre(g, (v, c) => { const k = THREE.MathUtils.smoothstep(-v.y, 0.12, 1.0); c.setRGB(1 + k * 2.6, 1 - k * 0.35, 1 - k * 0.75); });
    const chemin = new THREE.Mesh(g, basalte); chemin.receiveShadow = true; s.add(chemin);

    // Lave qui coule (devant et derrière le chemin)
    this.laves = [];
    const mer = new THREE.PlaneGeometry(240, 100); mer.rotateX(-Math.PI / 2);
    const u = mer.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 240, u.getY(i) * 100);
    const lac = lave(mer, { echelle: 0.045, croute: 0.56 }); lac.position.set(0, -0.72, -12); s.add(lac); this.laves.push(lac);

    // Le grand volcan au fond : flancs ravinés et coulées de lave qui descendent du cratère
    const cx = 13, cz = -62, R = 36, Hv = 36;
    const vol = new THREE.CylinderGeometry(6.2, R, Hv, 128, 48, true);
    const ravin = (a, k) => Math.sin(a * 9 + Math.sin(k * 5) * 0.6) * 0.5 + Math.sin(a * 17 + k * 3) * 0.3 + Math.sin(a * 31 + k * 7) * 0.2;
    const uvv = vol.attributes.uv;
    for (let i = 0; i < uvv.count; i++) uvv.setXY(i, uvv.getX(i) * 14, uvv.getY(i) * 4);
    sculpter(vol, (v) => {
      const k = (v.y + Hv / 2) / Hv, a = Math.atan2(v.z, v.x), q = Math.hypot(v.x, v.z);
      const creuse = 1 - 0.3 * Math.sin(k * Math.PI) + ravin(a, k) * 0.085 * (1 - k * 0.45);
      v.x = Math.cos(a) * q * creuse; v.z = Math.sin(a) * q * creuse; v.y += k > 0.98 ? Math.sin(a * 5) * 0.9 + Math.sin(a * 11) * 0.4 : 0;
    });
    peindre(vol, (v, c) => { const k = (v.y + Hv / 2) / Hv; c.setRGB(0.2, 0.15, 0.24).lerp(new THREE.Color(1.1, 0.24, 0.06), Math.pow(k, 2.4) + Math.exp(-k * 22) * 0.8).multiplyScalar(0.9 + ravin(Math.atan2(v.z, v.x), k) * 0.5); });
    mesh(vol, mat(0xffffff, { tex: 'falaise', relief: 2, vertexColors: true, roughness: 0.95 }), cx, Hv / 2 - 2, cz, s);
    // rayon du volcan à une hauteur et un angle donnés (pour poser les coulées dessus)
    const rayon = (a, k) => (R + (6.2 - R) * k) * (1 - 0.3 * Math.sin(k * Math.PI) + ravin(a, k) * 0.085 * (1 - k * 0.45));
    for (const [a0, bas, larg] of [[1.2, 0.06, 1.7], [1.75, 0.3, 1.1], [2.2, 0.0, 1.5], [0.72, 0.42, 1.0], [2.75, 0.45, 0.9]]) {
      const p = [], t = [], idx = [], N = 46;
      for (let i = 0; i <= N; i++) {
        const k = 1 - (i / N) * (1 - bas), a = a0 + Math.sin(k * 9 + a0 * 5) * 0.05, w = larg * (0.6 + (1 - k) * 0.9) * (i === N ? 0.2 : 1);
        for (let j = 0; j <= 4; j++) { const f = (j / 4) * 2 - 1, da = f * w / Math.max(6, rayon(a, k)), q = rayon(a + da, k) + 0.35 * (1 - f * f) + 0.1; p.push(cx + Math.cos(a + da) * q, k * Hv - 2 + 0.1, cz + Math.sin(a + da) * q); t.push(j * larg * 0.6, -i * 1.1); }
        if (i) for (let j = 0; j < 4; j++) { const b = i * 5 + j; idx.push(b - 5, b, b - 4, b - 4, b, b + 1); }
      }
      const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); f.setIndex(idx);
      const c = lave(f, { echelle: 0.09, vitesse: 3, croute: 0.42, direction: [0, 2.2], brouillard: false }); c.material.side = THREE.DoubleSide; s.add(c); this.laves.push(c);
    }
    const cratere = mesh(new THREE.CircleGeometry(6.4, 40).rotateX(-Math.PI / 2), basic(0xff8a20, { lueur: 2, fog: false }), cx, Hv - 2.6, cz, s);
    this.cratere = cratere.position.clone();
    this.fumee = panache({ n: 46, hauteur: 46, largeur: 9, taille: 15 }); this.fumee.position.copy(this.cratere); s.add(this.fumee);

    // Montagnes sombres à l'horizon
    for (const [z, h, c] of [[-88, 15, 0x4a2c50], [-115, 24, 0x6a3a68]]) s.add(terrain({ l: 420, p: 40, cz: z, nx: 160, nz: 10, tex: 'falaise', couleur: c, relief: 1.5, hauteur: (x, zz) => Math.cos((zz - z) / 40 * Math.PI) * h * (0.45 + 0.35 * Math.abs(Math.sin(x * 0.06 + z)) + 0.2 * Math.abs(Math.sin(x * 0.19)) + 0.08 * Math.sin(x * 0.8)) - 3 }));

    // Rochers et aiguilles de pierre qui sortent de la lave
    const ro = [], pics = [];
    for (let i = 0; i < 46; i++) { const x = -52 + r() * 104, z = -6.5 - r() * 32; ro.push({ x, y: -0.5, z, s: 0.5 + r() * 2.1, ry: r() * 6 }); }
    for (let i = 0; i < 12; i++) ro.push({ x: -17 + r() * 34, y: -0.65, z: 4.6 + r() * 1.5, s: 0.25 + r() * 0.4, ry: r() * 6 });
    s.add(rochers(ro, 0x5c5672));
    for (let i = 0; i < 16; i++) { const x = (r() < 0.5 ? -1 : 1) * (9 + r() * 38), z = -11 - r() * 26, q = 0.8 + r() * 1.5; pics.push({ x, y: -1, z, sx: q, sy: 2.5 + r() * 5.5, sz: q, ry: r() * 6, rz: (r() - 0.5) * 0.25 }); }
    const pic = new THREE.CylinderGeometry(0.12, 1, 1, 14, 12); pic.translate(0, 0.5, 0);
    sculpter(pic, (v) => { const a = Math.atan2(v.z, v.x), k = 1 + 0.16 * Math.sin(a * 3 + v.y * 6) + 0.1 * Math.sin(a * 5 - v.y * 11); v.x *= k; v.z *= k; });
    s.add(instances(pic, mat(0x4c4664, { tex: 'falaise', relief: 2, roughness: 0.95 }), pics, { ombre: true }));

    // Cailloux et cendres sur le chemin, cristaux de feu, bouts de roche qui tombent et braises qui montent
    const gr = []; for (let i = 0; i < 520; i++) { const z = (r() < 0.5 ? -1 : 1) * (1.5 + r() * 1.2); gr.push({ x: -24 + r() * 48, y: 0.01, z: r() < 0.2 ? (r() - 0.5) * 3 : z, s: 0.025 + r() * r() * 0.12 }); }
    s.add(gravats(gr, [0x4c4660, 0x37304a, 0x6a6280]));
    const cr = []; for (let i = 0; i < 22; i++) { const x = -26 + r() * 52, devant = i % 4 === 0; cr.push({ x, y: devant ? -0.75 : -0.6, z: devant ? 4.3 + r() * 0.8 : -4.6 - r() * 9, s: devant ? 0.5 + r() * 0.3 : 0.8 + r() * 1.3, ry: r() * 6, rx: (r() - 0.5) * 0.5, rz: (r() - 0.5) * 0.5 }); }
    s.add(cristaux(cr, 0xff3206, 0.22));
    s.add(chutes(46, { zone: [40, 12], centre: [0, -7], haut: 13, sol: -0.7, taille: 0.17, couleurs: [0x2c2436, 0x574a66], attente: 1.5 }));
    s.add(chutes(16, { zone: [26, 1.2], centre: [0, -2.1], haut: 12, taille: 0.09, couleurs: [0x3c3448, 0x6a5c78], attente: 4, graine: 53 }));
    s.add(flottants(240, { zone: [46, 13, 26], centre: [0, 5.4, -9], taille: 0.075, couleurs: [0xffb040, 0xff4a14], vitesse: [0.5, 1.3, 0.2], danse: 0.5, scintille: 0.7, force: 1.6 }));

    // Gobo à gauche (comme dans Scratch : x = -205)
    s.add(this.hero.objet);
    this.hero.placer(-7, 0, 0.3, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -11, maxX: 9, minZ: -1.5, maxZ: 1.8 }, profondeur: true, poussieres: [0xb89a90, 0x8a6e68] });
    this.placerCamera(new THREE.Vector3(0, 3.6, 12), new THREE.Vector3(0, 1.8, 0));

    this.tambour = creerTambour();
    this.tambour.objet.visible = false;
    s.add(this.tambour.objet);
    this.passes = 0;
    this.enRoute = false;
    this.braises = 0;
  }

  demarrer() {
    this.objectif('Tambours : 0 / 10  ·  Espace = sauter');
    this.apres(1, () => this.audio.voix('esquiver')); // « Esquiver » enregistré par Sacha
    this.apres(3, () => this.lancerTambour());       // dans Scratch : 5 s d'attente
  }

  lancerTambour() {
    // Secondes pour traverser l'écran : doux pour un débutant, puis un peu plus vite à chaque tambour (dans Scratch : 1 s).
    this.dureeTraversee = Math.max(2.2, 3 - this.passes * 0.09);
    this.tambour.objet.position.set(10.5, 0, this.hero.pos.z);
    this.tambour.objet.visible = true;
    this.enRoute = true;
    this.prepare = 0.45; // le tambour tremble un instant avant de foncer : on a le temps de le voir
    this.compteDejaFait = false;
    this.audio.sfx('tambour');
  }

  update(dt) {
    for (const l of this.laves) l.userData.avancer(dt);
    this.fumee.userData.avancer(dt);
    // braises qui montent doucement devant nous
    if (Math.random() < dt * 9) this.fx.jet(new THREE.Vector3(-14 + Math.random() * 28, -0.4, -9 + Math.random() * 14), { n: 1, couleurs: [0xff7a20, 0xffb040], vitesse: 0.5, gravite: -0.7, haut: 0.8, vie: 4, taille: 0.5 });
    this.suivreCamera(new THREE.Vector3(this.hero.pos.x * 0.3, 0, 0), new THREE.Vector3(0, 3.6, 12), dt, 3, new THREE.Vector3(0, 1.8, 0));

    // Le volcan crache des braises
    this.braises -= dt;
    if (this.braises <= 0) {
      this.braises = 0.12;
      this.fx.jet(this.cratere, { n: 3, couleurs: [0xffd000, 0xff6a00, 0xff2a00], vitesse: 6, gravite: 6, vie: 3, taille: 6, haut: 12 });
    }

    // bulles de lave qui éclatent de chaque côté du chemin
    if (Math.random() < dt * 6) {
      const z = Math.random() < 0.5 ? -3.5 - Math.random() * 4 : 3.2 + Math.random() * 3;
      this.fx.jet(new THREE.Vector3(-12 + Math.random() * 24, -0.5, z), { n: 4, couleurs: [0xffd000, 0xff6a00], vitesse: 1.2, gravite: 8, haut: 3, vie: 0.6, taille: 1.2 });
    }

    if (!this.enRoute) return;
    const t = this.tambour;
    if (this.prepare > 0) {
      this.prepare -= dt;
      t.roule.rotation.z = Math.sin(this.temps * 40) * 0.12;
      t.objet.position.z = this.hero.pos.z;
      return;
    }
    const vitesse = 24 / this.dureeTraversee;
    t.objet.position.x -= vitesse * dt;
    t.roule.rotation.z += (vitesse / 0.55) * dt;
    if (Math.random() < 0.3) this.fx.jet(new THREE.Vector3(t.objet.position.x + 0.5, 0.1, t.objet.position.z), { n: 1, forme: 'poussiere', couleurs: [0xb89a90, 0x8a6e68], vitesse: 0.8, gravite: 0, haut: 0.6, vie: 0.6, taille: 1.6 });

    // Contact avec Gobo ? (dans Scratch : Game over) Un peu plus petit que le tambour : frôler ne compte pas.
    if (this.enJeu && this.hero.touche(t.objet.position, 0.4, 0.9)) {
      this.enRoute = false;
      this.fx.jet(this.hero.pos, { n: 25, couleurs: [0xe8321e, 0xffffff] });
      this.perdre('Le tambour a touché Gobo');
      return;
    }
    // Tambour passé derrière Gobo : +1
    if (!this.compteDejaFait && t.objet.position.x < this.hero.pos.x - 1) {
      this.compteDejaFait = true;
      this.passes++;
      this.ajouterScore(1, new THREE.Vector3(this.hero.pos.x, this.hero.pos.y + 2.2, this.hero.pos.z));
      this.audio.sfx('point');
      this.objectif(`Tambours : ${this.passes} / 10  ·  Espace = sauter`);
    }
    if (t.objet.position.x < -14) {
      this.enRoute = false;
      t.objet.visible = false;
      if (this.passes >= 10) this.gagner();
      else this.lancerTambour();
    }
  }
}
