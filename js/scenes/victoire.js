import * as THREE from 'three';
import { Niveau } from '../levels/niveau.js';
import { basic, mat, mesh, perso } from '../engine/materials.js';
import { Assemblage, tour, tube } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { fleurs, nuages } from '../models/decor.js';
import { creerGiga } from '../models/personnages.js';
import { creerCage, entre, melange } from '../models/objets.js';

const CAGE = new THREE.Vector3(-1.6, 0, 2);

// L'écran cœur du jeu de Sacha : Gobo danse, et Giga est enfermée dans une cage.
// Bouton « Suivant » : elle tord les barreaux et s'enfuit (voir fuir()).
export class Victoire extends Niveau {
  static musique = 'victoire';

  creer() {
    const s = this.scene, r = alea(88);
    this.ciel({ haut: '#8a4fd0', milieu: '#d9a0f0', bas: '#ffd6ec', sol: '#b880d8', soleil: [-5, 5, -9], cSoleil: '#fff0d0', nuages: 0.5, cNuage: '#fff0fa', cOmbre: '#c49ae6' });
    s.fog = new THREE.Fog(0xf0c4ee, 30, 150);
    this.lumieres({ ambiance: 0.7, ciel: 0xffe6ff, sol: 0xb880d8, douce: 0.5, soleil: 0xfff0dc, force: 2.7, dir: [4, 8, 8], zone: 30 });

    // Le cœur
    const forme = new THREE.Shape();
    forme.moveTo(0, -1.6);
    forme.bezierCurveTo(-0.6, -1.0, -2.2, -0.2, -2.2, 0.8);
    forme.bezierCurveTo(-2.2, 2.0, -0.6, 2.4, 0, 1.3);
    forme.bezierCurveTo(0.6, 2.4, 2.2, 2.0, 2.2, 0.8);
    forme.bezierCurveTo(2.2, -0.2, 0.6, -1.0, 0, -1.6);
    const geo = new THREE.ExtrudeGeometry(forme, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.35, bevelSegments: 12, curveSegments: 48 });
    geo.center();
    this.coeur = new THREE.Mesh(geo, perso(0xe884ff, { emissive: 0xb030e0, emissiveIntensity: 0.35, roughness: 0.16 }));
    this.coeur.position.set(-3.5, 4.5, -6);
    this.coeur.scale.setScalar(1.4);
    s.add(this.coeur);
    this.coeur.castShadow = true;
    // Une île-podium dans les nuages, avec des fleurs, des étoiles et des ballons
    const a = new Assemblage(), or = mat(0xffcf4a, { roughness: 0.25, metalness: 0.7 }), rose = mat(0xf3b6f0, { tex: 'enduit', roughness: 0.6 }), violet = mat(0xa868d8, { tex: 'enduit', roughness: 0.6 });
    a.ajouter(tour([[0.0001, 0], [8.6, 0], [8.8, -0.08], [8.8, -0.5], [0.0001, -0.5]].reverse(), 80), rose, 0, 0, 0);
    a.ajouter(tour([[0.0001, -0.5], [10, -0.5], [10.2, -0.6], [10.2, -1.1], [6, -3.2], [0.0001, -4.2]].reverse(), 80), violet, 0, 0, 0);
    a.ajouter(new THREE.TorusGeometry(8.8, 0.1, 10, 90).rotateX(Math.PI / 2), or, 0, -0.1, 0); a.ajouter(new THREE.TorusGeometry(10.2, 0.12, 10, 90).rotateX(Math.PI / 2), or, 0, -0.7, 0);
    s.add(a.finir());
    const fl = []; for (let i = 0; i < 130; i++) { const t = r() * 6.28, q = 9.0 + r() * 0.9; fl.push({ x: Math.cos(t) * q, y: -0.52, z: Math.sin(t) * q, ry: r() * 6, s: 1.3 + r() * 0.6 }); }
    s.add(fleurs(fl, [0xff5d8f, 0xffd93d, 0xffffff, 0x8f6bff]));
    this.ballons = [];
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group(), c = [0xff4a6e, 0xffc93d, 0x4ab8ff, 0x7ae06a, 0xff8a3d][i % 5];
      const m = mesh(new THREE.SphereGeometry(0.55, 28, 20).scale(1, 1.2, 1), perso(c, { roughness: 0.12 }), 0, 0, 0, g); m.castShadow = true;
      mesh(tube([[0, -0.66, 0], [0.08, -1.3, 0], [-0.06, -2, 0]], 0.012, 10, 5), basic(0xffffff), 0, 0, 0, g);
      g.position.set(-11 + i * 2.7, 4.5 + r() * 3, -7 - r() * 4); g.userData.y = g.position.y; s.add(g); this.ballons.push(g);
    }
    s.add(nuages(14, 42, -9, 0xffeefa));

    s.add(this.hero.objet);
    this.hero.placer(-4.9, 0, 2.2, 0.35);
    this.giga = creerGiga();
    this.giga.objet.position.copy(CAGE);
    this.giga.objet.scale.setScalar(1.15);
    s.add(this.giga.objet);
    this.cage = creerCage();
    this.cage.objet.position.copy(CAGE);
    s.add(this.cage.objet);
    // les bras tendus de Giga, quand elle attrape les barreaux
    const rouge = perso(0xc81f2e, { roughness: 0.55 }), blanc = perso(0xf0eef2, { roughness: 0.5 });
    this.bras = [0, 1].map(() => {
      const bras = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12), rouge, 0, 0, 0, s), main = mesh(new THREE.SphereGeometry(0.095, 18, 14), blanc, 0, 0, 0, s);
      bras.visible = main.visible = false;
      return { bras, main };
    });
    this.tFuite = -1;
    this.placerCamera(new THREE.Vector3(0, 3.2, 13), new THREE.Vector3(0, 2.4, 0));
    this.confettis = 0;
  }

  // La petite scène de la fuite (presque 9 secondes), puis apres().
  fuir(apres) {
    this.tFuite = 0;
    this.apresFuite = apres;
    this.camDepart = this.camera.position.clone();
    this.regardDepart = this.camCible.clone();
    this.hero.objet.rotation.y = 0.75;
  }
  passer() { if (this.tFuite > 0.3) this.finFuite(); }
  finFuite() { const f = this.apresFuite; this.apresFuite = null; if (f) f(); }

  jouerFuite(dt) {
    const avant = this.tFuite, t = this.tFuite = avant + dt, moment = (x) => avant < x && t >= x;
    const g = this.giga.objet, h = this.hero.objet;
    if (moment(0.3)) this.hud.bulle(g, 'Ha ha ha, je vais m’enfuir d’ici !', 3.4, 2.55);
    if (moment(0.3)) this.audio.sfx('rire');
    for (const x of [1.6, 2.3, 3.2]) if (moment(x)) this.audio.bip({ type: 'sawtooth', f1: 90, f2: 210, duree: 0.5, volume: 0.16 });
    if (moment(4.4)) this.audio.sfx('saut');
    if (moment(5.8)) { this.hud.bulle(h, 'Ah, elle s’est enfuie !', 2.9, 2.9); this.audio.sfx('surprise'); }

    // Elle attrape les barreaux et tire en trois fois
    const effort = entre(1.4, 1.9, t) * (1 - entre(4.0, 4.3, t));
    const k = 0.12 * entre(1.5, 1.9, t) + 0.33 * entre(2.2, 2.7, t) + 0.55 * entre(3.1, 3.9, t);
    this.cage.plier(k);
    let x = CAGE.x, y = 0, z = CAGE.z + 0.55 * entre(0.9, 1.4, t), tourne = 0, vitesse = 0;
    if (t > 4.4) { const q = entre(4.4, 5.3, t); z = CAGE.z + melange(0.55, 2.6, q); y = Math.sin(Math.PI * q) * 0.35; vitesse = 6; }
    if (t > 5.3) { const q = Math.min(1, (t - 5.3) / 1.6); x += q * q * 9.5 + q * 1.2; tourne = 1.45 * entre(5.3, 5.6, t); vitesse = 9; }
    g.position.set(x + Math.sin(t * 45) * 0.025 * effort, y, z);
    g.rotation.y = tourne;
    g.scale.set(1.15 + 0.05 * effort, 1.15 - 0.06 * effort * Math.abs(Math.sin(t * 6)), 1.15);
    g.visible = t < 7.1;
    this.giga.anim(dt, { vitesse });
    const tient = t > 1.35 && t < 4.25, tendu = entre(1.35, 1.6, t) * (1 - entre(4.0, 4.25, t));
    this.giga.petitsBras.visible = !tient;
    this.bras.forEach(({ bras, main }, i) => {
      bras.visible = main.visible = tient;
      if (!tient) return;
      const barreau = this.cage.prise(i, k, 0.62).add(CAGE), cote = Math.sign(barreau.x - CAGE.x);
      const epaule = new THREE.Vector3(x + cote * 0.2, 0.5, z + 0.05), bout = epaule.clone().lerp(barreau, tendu), d = bout.clone().sub(epaule);
      main.position.copy(bout);
      bras.position.copy(epaule).add(bout).multiplyScalar(0.5);
      bras.scale.y = Math.max(0.01, d.length());
      bras.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    });

    // Gobo la regarde partir et sursaute
    h.position.y = t > 5.6 && t < 7 ? Math.abs(Math.sin((t - 5.6) * 7)) * 0.45 * (1 - entre(6.6, 7, t)) : 0;
    h.rotation.y = melange(0.75, 1.15, entre(5.4, 6.2, t));
    this.hero.modele.anim(dt, {});

    // La caméra s'approche, puis recule quand elle file
    const c1 = entre(0, 1.5, t), c2 = entre(5, 6.6, t), p = this.camDepart, r = this.regardDepart;
    this.camera.position.set(melange(melange(p.x, -1.7, c1), -1.2, c2), melange(p.y, 2.7, c1), melange(melange(p.z, 9.3, c1), 11.5, c2));
    this.camera.lookAt(melange(melange(r.x, -1.8, c1), -1.6, c2), melange(r.y, 1.9, c1), 0);
    if (t >= 8.75) this.finFuite();
  }

  update(dt) {
    const t = performance.now() / 1000;
    this.coeur.rotation.y = Math.sin(t) * 0.4;
    this.coeur.scale.setScalar(1.4 + Math.sin(t * 4) * 0.06);
    if (this.tFuite >= 0) this.jouerFuite(dt);
    else {
      // Gobo danse (petits sauts), Giga attend dans sa cage
      this.hero.objet.position.y = Math.abs(Math.sin(t * 4)) * 0.8;
      this.hero.objet.rotation.y = t * 2;
      this.hero.modele.anim(dt, { enLair: this.hero.objet.position.y > 0.1, vy: Math.cos(t * 4) * 10 });
      this.giga.objet.rotation.y = Math.sin(t * 1.3) * 0.35;
      this.giga.anim(dt, {});
    }
    this.ballons.forEach((b, i) => { b.position.y = b.userData.y + Math.sin(t * 0.8 + i * 1.7) * 0.5; b.rotation.z = Math.sin(t * 0.7 + i) * 0.1; });
    this.confettis -= dt;
    if (this.confettis <= 0) {
      this.confettis = 0.15;
      this.fx.jet(new THREE.Vector3((Math.random() - 0.5) * 12, 8, (Math.random() - 0.5) * 4), { n: 6, forme: 'confetti', couleurs: [0xff5d8f, 0xffe14d, 0x5dd6ff, 0x8eff7a, 0xffffff], vitesse: 1.5, gravite: 3, vie: 3, haut: 0, taille: 1.4 });
    }
  }
}
