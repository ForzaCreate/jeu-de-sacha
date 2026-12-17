import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { toon, mesh, texCanvas } from '../engine/materials.js';
import { tableau } from '../models/decor.js';
import { GEOS as G, creerGiga } from '../models/personnages.js';

// Niveau 2 — dans la maison (le décor « bibliothèque » du jeu de Sacha).
// Défi : aller voir Giga. Gobo s'étonne : « Un voleur a volé ! »
export class Maison extends Niveau {
  static titre = 'Dans la maison';
  static icone = '📚';
  static consigne = 'Va voir <b>Giga</b> au fond de la pièce.';
  static musique = 'calme';

  creer() {
    const s = this.scene;
    s.background = new THREE.Color(0x3a2a30);
    this.lumieres({ ciel: 0xfff1e0, sol: 0x8a5a5a, intensite: 0.9, dir: [3, 8, 8] });
    const lampe = new THREE.PointLight(0xffd9a0, 30, 18);
    lampe.position.set(0, 6, 2);
    s.add(lampe);

    // Sol, murs (rose avec des ronds, comme le dessin)
    const sol = mesh(G.boite, toon(0x9c6a6e), 0, -0.25, 4, s); sol.scale.set(40, 0.5, 26);
    const texMur = texCanvas(128, 128, (g, w, h) => {
      g.fillStyle = '#b98088'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#c99198';
      for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]]) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
    });
    texMur.wrapS = texMur.wrapT = THREE.RepeatWrapping; texMur.repeat.set(8, 3);
    const mur = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), new THREE.MeshLambertMaterial({ map: texMur }));
    mur.position.set(0, 4.5, -7); s.add(mur);
    const murG = mesh(G.boite, toon(0xa87078), -13, 4.5, 0, s); murG.scale.set(0.3, 9, 14);
    const murD = mesh(G.boite, toon(0xa87078), 13, 4.5, 0, s); murD.scale.set(0.3, 9, 14);
    // Tapis
    const tapis = mesh(G.cyl, toon(0xe0b04a), 2, 0.02, 1, s); tapis.scale.set(4, 0.02, 2.5);

    // Étagères orange remplies de livres de toutes les couleurs
    this.etagere(-9.5, -6.2);
    this.etagere(9.5, -6.2);
    this.etagere(-11.8, -1, Math.PI / 2);

    // Les dessins de Sacha accrochés au mur !
    const t1 = tableau('assets/dessins/maison-colline.svg', 3.2, 2.4);
    t1.position.set(-2.5, 5.2, -6.9); s.add(t1);
    const t2 = tableau('assets/dessins/giga-robot.svg', 2.2, 2.2);
    t2.position.set(2.8, 5.2, -6.9); s.add(t2);

    // Table et chaise
    const bois = toon(0x8a5a2b);
    const table = mesh(G.boite, bois, 5.5, 1.5, -3.5, s); table.scale.set(3, 0.2, 1.6);
    for (const [x, z] of [[4.2, -4.1], [6.8, -4.1], [4.2, -2.9], [6.8, -2.9]]) { const p = mesh(G.boite, bois, x, 0.7, z, s); p.scale.set(0.15, 1.4, 0.15); }
    const livre = mesh(G.boite, toon(0x2f7de1), 5.2, 1.7, -3.5, s); livre.scale.set(0.8, 0.15, 0.6); livre.rotation.y = 0.3;
    const chaise = mesh(G.boite, bois, 7.5, 0.9, -1.6, s); chaise.scale.set(1, 0.15, 1);
    const dossier = mesh(G.boite, bois, 7.5, 1.8, -2.05, s); dossier.scale.set(1, 1.8, 0.12);

    // Giga
    this.giga = creerGiga();
    this.giga.objet.position.set(7, 0, 1);
    this.giga.objet.rotation.y = -Math.PI / 2;
    this.giga.objet.scale.setScalar(1.25);
    s.add(this.giga.objet);

    // Gobo entre par la gauche (un peu plus grand ici, comme dans Scratch)
    s.add(this.hero.objet);
    this.hero.placer(-10, 0, 1.5, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -11, maxX: 11.5, minZ: -4.5, maxZ: 4 }, profondeur: true });
    this.placerCamera(new THREE.Vector3(-4, 6, 15), new THREE.Vector3(-2, 1.5, 0));
    this.rencontre = false;
  }

  etagere(x, z, ry = 0) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; this.scene.add(g);
    const orange = toon(0xe8a040);
    const fond = mesh(G.boite, toon(0xc98030), 0, 3.5, -0.4, g); fond.scale.set(5, 7, 0.1);
    for (const sx of [-2.5, 2.5]) { const c = mesh(G.boite, orange, sx, 3.5, 0, g); c.scale.set(0.2, 7, 1); }
    const couleurs = [0x2f7de1, 0xe23b3b, 0x2bb673, 0xffc83d, 0x8e5bd8, 0x30c6d8, 0xff7a3d, 0x555566];
    const livres = new THREE.InstancedMesh(G.boite, toon(0xffffff), 4 * 14);
    const o = new THREE.Object3D(); const c = new THREE.Color();
    let n = 0;
    for (let rang = 0; rang < 4; rang++) {
      const y = 0.9 + rang * 1.7;
      const pl = mesh(G.boite, orange, 0, y - 0.1, 0, g); pl.scale.set(5, 0.15, 1);
      let bx = -2.2;
      while (bx < 2.1 && n < livres.count) {
        const l = 0.2 + Math.random() * 0.15, h = 0.8 + Math.random() * 0.5;
        o.position.set(bx + l / 2, y + h / 2, 0); o.scale.set(l, h, 0.7); o.rotation.set(0, 0, Math.random() < 0.1 ? 0.25 : 0);
        o.updateMatrix(); livres.setMatrixAt(n, o.matrix);
        livres.setColorAt(n, c.set(couleurs[(Math.random() * couleurs.length) | 0]));
        n++; bx += l + 0.03;
        if (Math.random() < 0.15) bx += 0.6;
      }
    }
    livres.count = n;
    g.add(livres);
  }

  demarrer() { this.objectif('Va voir Giga →'); }

  update(dt) {
    this.giga.anim(dt, {});
    this.suivreCamera(this.hero.pos, new THREE.Vector3(1.5, 5, 13), dt, 3, new THREE.Vector3(2, 1.2, 0));

    // Dans Scratch : quand Gobo touche Giga, il change de tête et dit « Un voleur a volé ! »
    if (this.enJeu && !this.rencontre && this.hero.touche(this.giga.objet.position, 0.6, 2)) {
      this.rencontre = true;
      this.hero.controle = false;
      this.hero.vel.set(0, 0, 0);
      this.hero.modele.etonne(true);
      this.audio.sfx('surprise');
      this.audio.voix('un-voleur-a-vole');
      this.hud.bulle(this.hero.objet, 'Un voleur a volé !', 2.6, 2);
      this.objectif('');
      this.apres(2.6, () => this.gagner());
    }
    if (this.rencontre) {
      // Gobo et Giga se regardent
      this.giga.objet.rotation.y = Math.atan2(this.hero.pos.x - this.giga.objet.position.x, this.hero.pos.z - this.giga.objet.position.z);
    }
  }
}
