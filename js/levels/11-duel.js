import * as THREE from 'three';
import { Salle } from './salle.js';
import { creerGiga } from '../models/personnages.js';
import { creerBalle, creerPistolet } from '../models/objets.js';

const CLICS = 45;                         // clics sur Giga pour gagner
const VITESSE = [6, 8];                   // vitesse des balles, au début et à la fin
const ENTRE = [1.9, 1.3];                 // secondes entre deux balles, au début et à la fin
const HAUTEUR = 0.72;                     // hauteur des balles : il faut sauter par-dessus

// Niveau 11 — le duel avec Giga (idée de Sacha, 22/12/2026) : sauter par-dessus les balles de son pistolet-jouet,
// et cliquer en même temps sur elle, 45 fois.
export class Duel extends Salle {
  static titre = 'Le duel avec Giga';
  static icone = '🎯';
  static consigne = '<b>Saute pour esquiver les balles</b> de pistolet avec <b>Espace</b>,<br>et <b>clique en même temps sur Giga</b> avec ta souris, 45 fois !';
  static musique = 'volcan';
  static clics = true;

  creer() {
    const s = this.scene;
    this.creerSalle({ mur: 0x8d7a98, sol: 0x8f8494, torches: [-14, -7, 0, 7, 14] });
    this.giga = creerGiga();
    const g = this.giga.objet; g.position.set(7, 0, 0); g.scale.setScalar(1.5); g.rotation.y = -1; s.add(g);
    this.pistolet = creerPistolet(); this.pistolet.position.set(-0.28, 0.4, 0.16); g.add(this.pistolet);
    this.balles = Array.from({ length: 6 }, () => { const objet = creerBalle(); objet.visible = false; s.add(objet); return { objet, v: 0 }; });
    this.cible = { objet: g, rayonClic: 1.45, centreY: 1.25 };

    s.add(this.hero.objet);
    this.hero.placer(-5, 0, 0, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -10, maxX: 2, minZ: 0, maxZ: 0 }, profondeur: false, poussieres: [0xcfc6d6, 0xa8a0b0] });
    this.touches = 0; this.attente = 1.4; this.recul = 0;
    this.placerCamera(new THREE.Vector3(0.8, 3.9, 15), new THREE.Vector3(0.8, 3.1, 0));
    this.ombresSur(0, 0, 0);
  }

  demarrer() {
    this.hud.etiquette('Saute pour esquiver les balles de pistolet', 'et clique en même temps sur Giga avec ta souris');
    this.barre();
  }

  barre() { this.hud.boss(CLICS - this.touches, CLICS, `GIGA · touchée : ${this.touches} / ${CLICS}`); }

  clic(rayon) {
    if (this.touches >= CLICS || !this.cibleTouchee(rayon, [this.cible])) return;
    this.touches++;
    this.giga.touchee(); this.recul = 1;
    this.audio.sfx('point');
    const p = this.giga.objet.position.clone(); p.y += 1.9;
    this.fx.jet(p, { n: 6, couleurs: [0xffe14d, 0xffffff], vitesse: 3 });
    this.hud.flottant(p.setY(p.y + 1), `${this.touches}`);
    this.barre();
    if (this.touches >= CLICS) this.gigaBattue();
  }

  gigaBattue() {
    this.battue = true;
    this.ajouterScore(10);
    this.hud.boss(null); this.hud.objectif('');
    for (const b of this.balles) if (b.objet.visible) { this.fx.jet(b.objet.position, { n: 8, couleurs: [0xffb52e, 0xffffff] }); b.objet.visible = false; }
    this.scene.attach(this.pistolet); this.vPistolet = 5;
    this.audio.sfx('soleil');
    this.apres(1.1, () => this.gagner());
  }

  tirer(k) {
    const b = this.balles.find((q) => !q.objet.visible);
    if (!b) return;
    b.v = THREE.MathUtils.lerp(...VITESSE, k);
    b.objet.visible = true; b.objet.position.set(this.giga.objet.position.x - 1.2, HAUTEUR, 0);
    this.audio.sfx('pop');
    this.fx.jet(b.objet.position, { n: 8, couleurs: [0xffb52e, 0xffffff], vitesse: 2 });
  }

  update(dt) {
    const p = this.hero.pos, g = this.giga.objet, k = this.touches / CLICS;
    this.torches(dt);
    this.recul = Math.max(0, this.recul - dt * 7);
    g.scale.set(1.5 + this.recul * 0.12, 1.5 - this.recul * 0.14, 1.5 + this.recul * 0.12);
    if (this.battue) {
      this.giga.touchee(); g.rotation.z += (0.25 * Math.sin(this.temps * 6) - g.rotation.z) * Math.min(1, dt * 6);
      const q = this.pistolet; this.vPistolet -= 20 * dt; q.position.y = Math.max(0.15, q.position.y + this.vPistolet * dt);
      if (q.position.y > 0.15) { q.position.x += dt * 2; q.rotation.x += dt * 9; }
    } else if (this.enJeu) {
      g.position.x = 7 + Math.sin(this.temps * 0.9) * 1.6;
      this.attente -= dt;
      // elle lève un peu son pistolet juste avant de tirer
      this.pistolet.rotation.x = -Math.max(0, 1 - this.attente / 0.35) * 0.5;
      if (this.attente <= 0) { this.attente = THREE.MathUtils.lerp(...ENTRE, k) + Math.random() * 0.4; this.tirer(k); }
    }
    this.giga.anim(dt, { vitesse: this.enJeu && !this.battue ? 3 : 0 });
    for (const b of this.balles) {
      const o = b.objet;
      if (!o.visible || this.game.etat === 'decompte') continue;
      o.position.x -= b.v * dt; o.rotation.x += dt * 6;
      if (o.position.x < -16) o.visible = false;
      else if (this.enJeu && !this.battue && Math.abs(o.position.x - p.x) < 0.55 && p.y < HAUTEUR + 0.12) {
        o.visible = false;
        this.fx.jet(o.position, { n: 20, couleurs: [0xffb52e, 0xffffff] });
        this.perdre('Une balle a touché Gobo');
      }
    }
  }
}
