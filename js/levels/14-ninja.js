import * as THREE from 'three';
import { Immeuble } from './immeuble.js';
import { mat } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { T } from '../models/decor.js';
import { creerNinja } from '../models/ennemis.js';
import { creerShuriken } from '../models/objets.js';

const TOUCHES = 5;                        // toucher le ninja 5 fois
const SAUT = 0.5, HAUTEUR = 1.9;          // il saute toutes les demi-secondes
const VITESSE = 24;
const BAC = -7;

// Niveau 14 — lance les shurikens (idée de Sacha, 24/12/2026) : touche 3 pour en prendre un dans le bac, clic droit pour
// le lancer vers la souris. Le ninja saute sans arrêt. On ne peut pas perdre (choix de Romain).
export class Ninja extends Immeuble {
  static titre = 'À toi de lancer !';
  static icone = '🎯';
  static consigne = '<b>Touche le ninja 5 fois !</b><br><b>3</b> : prendre un shuriken dans le bac &nbsp;·&nbsp; vise avec la souris &nbsp;·&nbsp; <b>Clic droit</b> : lancer';
  static musique = 'volcan';
  static clics = true;

  creer() {
    const s = this.scene;
    this.creerPiece({ meubles: [['paysage', -7.4], ['etagere', -11], ['plante', -13.6], ['affiche', 5], ['classeur', 6.6], ['eau', 8.9], ['paysage', 9], ['horloge', -7.4], ['plante', 11.2], ['plante', -5.6]], trous: [{ x: -1, l: 8, y0: 2, y1: 6.2 }, { x: 15, l: 6, y0: 2, y1: 6.2 }] });
    this.ville.position.y = -14;
    const a = new Assemblage(), bois = mat(0xa8713c, { tex: 'bois', relief: 1.3 }), r = alea(3);
    for (const k of [-1, 1]) { a.ajouter(bloc(2.6, 1.1, 0.14, 0.04, T.bois), bois, BAC, 0.55, -1 + k * 0.75); a.ajouter(bloc(0.14, 1.1, 1.6, 0.04, T.bois), bois, BAC + k * 1.25, 0.55, -1); }
    a.ajouter(bloc(2.5, 0.8, 1.5, 0.04, T.bois), bois, BAC, 0.4, -1);
    const modele = creerShuriken();
    for (let i = 0; i < 24; i++) a.ajouter(modele.geometry.clone(), modele.material, BAC + (r() - 0.5) * 1.9, 0.95 + r() * 0.5, -1 + (r() - 0.5) * 1.1, { rx: -1.2 + r() * 0.8, ry: r() * 2 - 1, rz: r() * 6, s: 0.95 });
    modele.geometry.dispose();
    s.add(a.finir());

    this.ninja = creerNinja(); this.ninja.sac.visible = this.ninja.poignard.visible = false; this.ninja.shuriken.visible = true;
    this.ninja.objet.position.set(5.5, 0, 0); this.ninja.objet.rotation.y = -0.8; s.add(this.ninja.objet);
    this.voles = Array.from({ length: 4 }, () => { const objet = creerShuriken(1.1); objet.visible = false; s.add(objet); return { objet, v: new THREE.Vector3(), t: 0 }; });
    this.main = creerShuriken(0.8); this.main.position.set(0.5, 0.95, 0.5); this.main.visible = false; this.hero.objet.add(this.main);

    s.add(this.hero.objet);
    this.hero.placer(-3.8, 0, 0, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -9.5, maxX: 0, minZ: 0, maxZ: 0 }, profondeur: false, poussieres: [0xcfd6ee, 0xaab4d8] });
    this.touches = 0; this.prise = 0; this.tSaut = 0; this.plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); this.rayon = new THREE.Raycaster();
    this.placerCamera(new THREE.Vector3(-0.2, 3.9, 14.4), new THREE.Vector3(-0.2, 3.1, 0));
    this.ombresSur(0, 0, 0);
  }

  detruire() { this.main.removeFromParent(); super.detruire(); }

  demarrer() {
    this.hud.etiquette('Prends un shuriken avec le numéro 3', 'Vise avec la souris  ·  Clic droit : lancer');
    this.barre();
  }

  barre() { this.hud.boss(TOUCHES - this.touches, TOUCHES, `NINJA · touché : ${this.touches} / ${TOUCHES}`); }

  conseil(texte) { const p = this.hero.pos; this.hud.flottant(p.clone().setY(p.y + 2.7), texte); }

  prendre() {
    if (this.main.visible || this.prise > 0) return;
    this.prise = 0.001;                                                  // il saute du bac jusque dans sa main
    this.main.visible = true;
    this.audio.sfx('point');
  }

  lancer() {
    if (!this.main.visible || this.prise > 0) { this.conseil('Appuie sur 3 !'); return; }
    const s = this.voles.find((q) => !q.objet.visible);
    if (!s) return;
    this.rayon.setFromCamera(this.game.input.mouse, this.camera);
    const but = this.rayon.ray.intersectPlane(this.plan, new THREE.Vector3());
    if (!but) return;
    this.main.getWorldPosition(s.objet.position); s.objet.position.z = 0;
    s.v.subVectors(but, s.objet.position).setZ(0).normalize().multiplyScalar(VITESSE);
    s.objet.visible = true; s.t = 0;
    this.main.visible = false;
    if (Math.abs(this.hero.vel.x) < 1) this.hero.direction = s.v.x < 0 ? -Math.PI / 2 : Math.PI / 2;
    this.audio.bruit({ duree: 0.16, volume: 0.35, filtre: 3000 });
  }

  clic() { this.conseil(this.main.visible ? 'Clic droit pour lancer !' : 'Appuie sur 3 !'); }

  avancer(s, dt) {
    const o = s.objet;
    if (!o.visible) return;
    s.t += dt; o.rotation.z += dt * 22;
    const n = Math.ceil(VITESSE * dt / 0.3), q = this.ninja.objet.position;         // petits pas : il ne traverse pas le ninja
    for (let i = 0; i < n; i++) {
      o.position.addScaledVector(s.v, dt / n);
      if (!this.battu && Math.abs(o.position.x - q.x) < 0.95 && o.position.y > q.y - 0.3 && o.position.y < q.y + 2.8) { o.visible = false; this.toucher(o.position); return; }
      if (o.position.y < 0.2) { o.visible = false; this.fx.jet(o.position, { n: 6, forme: 'poussiere', couleurs: [0xcfd6ee], vitesse: 1.5, vie: 0.4 }); this.audio.sfx('atterrit'); return; }
    }
    if (s.t > 1.6) o.visible = false;
  }

  toucher(p) {
    this.touches++;
    this.ninja.touche();
    this.audio.sfx('boss');
    this.fx.jet(p, { n: 20, couleurs: [0xffe14d, 0xffffff, 0xff8a8a], vitesse: 4 });
    this.game.secouer(0.15, 0.2);
    this.ajouterScore(2, this.ninja.objet.position.clone().setY(this.ninja.objet.position.y + 3));
    this.barre();
    if (this.touches < TOUCHES) return;
    this.battu = 0.001; this.yBattu = this.ninja.objet.position.y;
    this.ninja.ko(true); this.ninja.shuriken.visible = false;
    this.hud.boss(null); this.hud.objectif('');
    this.audio.sfx('soleil');
    this.apres(1.4, () => this.gagner());
  }

  update(dt) {
    const o = this.ninja.objet, i = this.game.input;
    if (this.enJeu && !this.battu) {
      if (i.pressed.has('Digit3') || i.pressed.has('Numpad3')) this.prendre();
      if (i.droit.appuye) this.lancer();
      this.tSaut += dt;
      const u = (this.tSaut % SAUT) / SAUT;
      o.position.y = 4 * HAUTEUR * u * (1 - u);
      o.position.x = 5.5 + Math.sin(this.temps * 0.8) * 2;
      this.ninja.ombre.position.y = (0.03 - o.position.y) / 1.15;
    }
    if (this.prise > 0) {                                                // du bac à la main, en sautant
      const k = Math.min(1, (this.prise += dt / 0.28)), h = this.hero.objet;
      const p = h.worldToLocal(new THREE.Vector3(BAC, 1.3, -1)), b = new THREE.Vector3(0.5, 0.95, 0.5);
      this.main.position.lerpVectors(p, b, k); this.main.position.y += Math.sin(k * Math.PI) * 1.4; this.main.rotation.z = k * 9;
      if (k === 1) this.prise = 0;
    }
    if (this.battu) {                                                    // il tombe sur le dos
      const k = Math.min(1, this.battu += dt / 0.7);
      o.position.y = this.yBattu * (1 - k * k) + 0.45 * k + Math.sin(k * Math.PI) * 0.8; o.rotation.set(0, -0.8 * (1 - k), -k * Math.PI / 2);
      this.ninja.ombre.visible = false;
      if (k === 1 && !this.pose) { this.pose = true; this.audio.sfx('atterrit'); this.fx.jet(o.position, { n: 16, forme: 'poussiere', couleurs: [0xcfd6ee, 0xffffff], vitesse: 3, haut: 0.5, gravite: 2, vie: 0.6, taille: 1.5 }); }
    }
    this.ninja.anim(dt, { saute: this.battu || !this.enJeu ? 0 : 1 });
    for (const s of this.voles) this.avancer(s, dt);
  }
}
