import * as THREE from 'three';
import { MondeArcade } from './arcade.js';
import { creerMonstre } from '../models/arcade.js';
import { creerBalle, creerPistolet } from '../models/objets.js';

const MONSTRES = 30;                      // tous à toucher, une balle chacun
const ENSEMBLE = 5;                       // jamais plus que ça en même temps
const ENTRE = [2, 1.15];                  // secondes entre deux arrivées, au début et à la fin
const VITESSE = [2.8, 4.3];               // vitesse des monstres, au début et à la fin
const SAUT = 3, HAUTEUR = 1.9, DUREE = 0.8;   // ils sautent toutes les 3 secondes
const BALLE = 26, RECHARGE = 0.22;
const TAILLE = 0.72;                      // assez petits pour que Gobo puisse sauter par-dessus
const COULEURS = [0x5a3a86, 0x2f7a5a, 0x8a2f4a, 0x3a4a96, 0x8a5a2a];

// Niveau 16 — les monstres aux bras de pierre (idée de Sacha, 24/12/2026) : clic droit pour tirer, Espace pour sauter.
// Si un monstre touche Gobo, c'est perdu. Un monstre touché disparaît en fumée.
export class Monstres extends MondeArcade {
  static cle = 'monstres';                // un des deux jeux de l'écran de choix
  static titre = 'Buster monstre';
  static icone = '👹';
  static consigne = '<b>Touche les 30 monstres</b> avec ton pistolet, et ne les laisse pas te toucher !<br>Vise avec la souris &nbsp;·&nbsp; <b>Clic droit</b> : tirer &nbsp;·&nbsp; <b>Espace</b> : sauter';
  static musique = 'volcan';
  static clics = true;

  creer() {
    const s = this.scene;
    this.creerMonde();
    this.monstres = Array.from({ length: ENSEMBLE }, (_, i) => {
      const m = creerMonstre(COULEURS[i]); m.objet.scale.setScalar(TAILLE); m.objet.visible = false; s.add(m.objet);
      return { ...m, vivant: false };
    });
    this.balles = Array.from({ length: 6 }, () => { const objet = creerBalle(); objet.visible = false; s.add(objet); return { objet, v: new THREE.Vector3(), t: 0 }; });
    s.add(this.hero.objet);
    this.pistolet = creerPistolet(); this.pistolet.scale.setScalar(1.7); this.pistolet.position.set(0, 0.75, 0.95); this.hero.objet.add(this.pistolet);
    this.hero.placer(-5, 0, 0, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -9, maxX: 4, minZ: 0, maxZ: 0 }, profondeur: false, poussieres: [0x8a5aff, 0x3ad8ff] });
    this.venus = 0; this.touches = 0; this.attente = 0.6; this.recharge = 0;
    this.plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); this.rayon = new THREE.Raycaster();
    this.placerCamera(new THREE.Vector3(0.5, 3.9, 14), new THREE.Vector3(0.5, 3, 0));
    this.ombresSur(0, 0, 0);
  }

  detruire() { this.scene.add(this.pistolet); super.detruire(); }

  demarrer() {
    this.hud.etiquette('Touche tous les monstres avec ton pistolet', 'Clic droit : tirer  ·  Espace : sauter');
    this.barre();
  }

  barre() { this.hud.boss(MONSTRES - this.touches, MONSTRES, `MONSTRES · touchés : ${this.touches} / ${MONSTRES}`); }

  clic() { const p = this.hero.pos; this.hud.flottant(p.clone().setY(p.y + 2.7), 'Clic droit pour tirer !'); }

  arriver() {
    const m = this.monstres.find((q) => !q.vivant), k = this.venus / MONSTRES;
    if (!m) return;
    this.venus++;
    m.vivant = m.objet.visible = true; m.objet.position.set(12.5, 0, 0);
    m.v = THREE.MathUtils.lerp(...VITESSE, k) * (0.9 + Math.random() * 0.2); m.sens = -1; m.t = Math.random() * 1.5;
  }

  tirer() {
    if (this.recharge > 0) return;
    const b = this.balles.find((q) => !q.objet.visible);
    if (!b) return;
    this.rayon.setFromCamera(this.game.input.mouse, this.camera);
    const but = this.rayon.ray.intersectPlane(this.plan, new THREE.Vector3()), p = this.hero.pos, o = b.objet;
    if (!but) return;
    this.recharge = RECHARGE;
    const cote = but.x < p.x ? -1 : 1;
    if (Math.abs(this.hero.vel.x) < 1) this.hero.direction = cote * Math.PI / 2;
    o.position.set(p.x + cote * 0.9, p.y + 0.95, 0);
    b.v.subVectors(but, o.position).setZ(0);
    if (b.v.x * cote < 0.3) b.v.x = cote * 0.3;                           // la souris est tout près de Gobo
    b.v.normalize().multiplyScalar(BALLE);
    o.rotation.z = Math.atan2(b.v.y, b.v.x) + Math.PI; o.visible = true; b.t = 0;
    this.audio.sfx('pop');
    this.fx.jet(o.position, { n: 6, couleurs: [0xffb52e, 0xffffff], vitesse: 2 });
  }

  toucher(m, b) {
    const p = m.objet.position.clone(); p.y += 0.9;
    m.vivant = m.objet.visible = b.objet.visible = false;
    this.touches++;
    this.audio.sfx('soleil');
    this.fx.jet(p, { n: 26, forme: 'poussiere', couleurs: [0xb8a8e8, 0xffffff, 0x8a7ac8], vitesse: 3, haut: 1.5, gravite: -1, vie: 0.8, taille: 2 });
    this.fx.jet(p, { n: 10, couleurs: [0xffe14d, 0xffffff], vitesse: 5 });
    this.ajouterScore(1, p.setY(p.y + 1.2));
    this.barre();
    if (this.touches < MONSTRES) return;
    this.hud.boss(null); this.hud.objectif('');
    this.gagner();
  }

  avancerBalle(b, dt) {
    const o = b.objet;
    if (!o.visible) return;
    b.t += dt;
    const n = Math.ceil(BALLE * dt / 0.3);                                // petits pas : elle ne traverse pas un monstre
    for (let i = 0; i < n; i++) {
      o.position.addScaledVector(b.v, dt / n);
      const m = this.enJeu && this.monstres.find((q) => q.vivant && Math.abs(q.objet.position.x - o.position.x) < 0.85 && o.position.y > q.objet.position.y - 0.2 && o.position.y < q.objet.position.y + 2);
      if (m) { this.toucher(m, b); return; }
      if (o.position.y < 0.1) { o.visible = false; this.fx.jet(o.position, { n: 6, couleurs: [0xffb52e, 0xffffff], vitesse: 2 }); return; }
    }
    if (b.t > 0.9) o.visible = false;
  }

  update(dt) {
    const p = this.hero.pos;
    this.recharge -= dt;
    if (this.enJeu) {
      if (this.game.input.droit.appuye) this.tirer();
      this.attente -= dt;
      if (this.attente <= 0 && this.venus < MONSTRES) { this.attente = THREE.MathUtils.lerp(...ENTRE, this.venus / MONSTRES); this.arriver(); }
    }
    for (const b of this.balles) this.avancerBalle(b, dt);
    for (const m of this.monstres) {
      if (!m.vivant) continue;
      const q = m.objet.position; let u = 0;
      if (this.enJeu) {
        m.t += dt;
        u = m.t % SAUT > SAUT - DUREE ? (m.t % SAUT - SAUT + DUREE) / DUREE : 0;
        if (Math.abs(p.x - q.x) > 1.6) m.sens = p.x < q.x ? -1 : 1;      // Gobo a sauté par-dessus : il fait demi-tour
        q.x += m.sens * m.v * dt; q.y = 4 * HAUTEUR * u * (1 - u);
        if (Math.abs(q.x - p.x) < 0.8 && p.y < q.y + 1.1 && p.y + 1.6 > q.y) this.perdre('Un monstre a touché Gobo');
      }
      m.objet.rotation.y += (m.sens * 1.15 - m.objet.rotation.y) * Math.min(1, dt * 8);
      m.anim(dt, { leve: Math.sin(u * Math.PI) });
    }
  }
}
