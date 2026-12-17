import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { toon, basic, mesh, texCanvas } from '../engine/materials.js';
import { instances } from '../models/decor.js';
import { GEOS as G, creerTambour } from '../models/personnages.js';

// Niveau 3 — le volcan. Dans Scratch : 10 tambours arrivent de la droite,
// il faut sauter par-dessus avec Espace. Si un tambour touche Gobo : perdu.
export class Volcan extends Niveau {
  static titre = 'Le volcan';
  static icone = '🌋';
  static consigne = 'Appuie sur <b>Espace</b> pour sauter par-dessus les <b>10 tambours</b> !';
  static musique = 'volcan';

  creer() {
    const s = this.scene;
    this.fondCiel('#2a0505', '#ff7a1a', '#b3200e');
    s.fog = new THREE.Fog(0x7a1a08, 40, 120);
    this.lumieres({ ciel: 0xffb070, sol: 0x401010, intensite: 0.9, soleil: 0xffc08a, dir: [-4, 8, 8] });

    // Le chemin de roche où Gobo se tient
    const roche = toon(0x3b2a2a, { flatShading: true });
    const chemin = mesh(G.boite, roche, 0, -0.5, 0, s); chemin.scale.set(60, 1, 5);
    const bord = mesh(G.boite, toon(0x2a1c1c), 0, -0.45, 2.6, s); bord.scale.set(60, 0.9, 0.3);

    // Lave qui bouge (devant et derrière le chemin)
    this.texLave = texCanvas(128, 128, (g, w, h) => {
      g.fillStyle = '#ff5a00'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = i % 2 ? '#ffb000' : '#ff2a00';
        g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 16, 3 + Math.random() * 6, Math.random() * 3, 0, 7); g.fill();
      }
    });
    this.texLave.wrapS = this.texLave.wrapT = THREE.RepeatWrapping;
    this.texLave.repeat.set(12, 6);
    const lave = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshBasicMaterial({ map: this.texLave }));
    lave.rotation.x = -Math.PI / 2; lave.position.y = -0.6;
    s.add(lave);

    // Le grand volcan au fond
    const texVolcan = texCanvas(256, 256, (g, w, h) => {
      g.fillStyle = '#2b1414'; g.fillRect(0, 0, w, h);
      // coulées de lave qui descendent du cratère (v = 1 en haut du cône)
      for (let i = 0; i < 9; i++) {
        let x = Math.random() * w;
        g.strokeStyle = i % 2 ? '#ff7a00' : '#ffb000';
        g.lineWidth = 3 + Math.random() * 4;
        g.beginPath(); g.moveTo(x, 0);
        for (let y = 0; y < h * (0.5 + Math.random() * 0.45); y += 12) { x += (Math.random() - 0.5) * 14; g.lineTo(x, y); }
        g.stroke();
      }
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(30, 34, 24, 4, true), new THREE.MeshBasicMaterial({ map: texVolcan }));
    cone.position.set(14, 15, -60); s.add(cone);
    const cratere = mesh(G.cyl, basic(0xffa000), 14, 31.5, -60, s); cratere.scale.set(6.2, 0.6, 6.2);
    this.cratere = cratere.position.clone();
    // Petits volcans et rochers
    const rochers = [];
    for (let i = 0; i < 40; i++) {
      const x = -50 + Math.random() * 100, z = -8 - Math.random() * 30;
      rochers.push({ x, y: -0.3, z, s: 0.6 + Math.random() * 2.2, ry: Math.random() * 3 });
    }
    s.add(instances(new THREE.DodecahedronGeometry(1, 0), toon(0x2a1a1a, { flatShading: true }), rochers));
    // Un gros soleil couchant
    const soleil = mesh(G.sphere, basic(0xffd27a, { fog: false }), -40, 18, -150, s); soleil.scale.setScalar(14);

    // Gobo à gauche (comme dans Scratch : x = -205)
    s.add(this.hero.objet);
    this.hero.placer(-7, 0, 0.3, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -11, maxX: 9, minZ: -1.5, maxZ: 1.8 }, profondeur: true });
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
    // Les premiers tambours vont un peu moins vite, puis comme dans Scratch (tout l'écran en 1 s).
    this.dureeTraversee = Math.max(1.0, 1.6 - this.passes * 0.07);
    this.tambour.objet.position.set(10.5, 0, this.hero.pos.z);
    this.tambour.objet.visible = true;
    this.enRoute = true;
    this.prepare = 0.45; // le tambour tremble un instant avant de foncer : on a le temps de le voir
    this.compteDejaFait = false;
    this.audio.sfx('tambour');
  }

  update(dt) {
    this.texLave.offset.x += dt * 0.03;
    this.texLave.offset.y += dt * 0.015;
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
    if (Math.random() < 0.3) this.fx.jet(new THREE.Vector3(t.objet.position.x + 0.5, 0.1, t.objet.position.z), { n: 1, couleurs: [0x888888, 0x5a4a4a], vitesse: 1, haut: 1, vie: 0.5, taille: 1 });

    // Contact avec Gobo ? (dans Scratch : Game over)
    if (this.enJeu && this.hero.touche(t.objet.position, 0.55, 1.1)) {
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
