import * as THREE from 'three';
import { Salle } from './salle.js';
import { mat } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { lave, T } from '../models/decor.js';
import { flottants, lierre } from '../models/details.js';
import { creerArcher } from '../models/ennemis.js';
import { creerArc, creerFleche, creerPanneauFleche } from '../models/objets.js';

const TOUR = 11, HAUT = 4.95;             // la tourelle de l'archer
const ARC = 2;                            // là où l'arc est posé
const MUR = { x0: -12.4, x1: -11.2, y0: 0, y1: 4.4 }; // le mur qui protège Gobo de la lave
const ENTRE_TIRS = 1.9, VITESSE = 10;     // l'archer tire toutes les 1,9 s, des flèches assez lentes pour les esquiver
const VITESSE_GOBO = 34;
const SORTIE = 6.8, ABRI = -10.1;         // le panneau ; à gauche de ABRI, Gobo est collé au mur

// Niveau 9 — la tourelle de l'archer (idée de Sacha, 22/12/2026) : éviter les flèches, prendre l'arc,
// clic droit pour viser (rond et traits au milieu de l'écran), clic gauche pour tirer. Puis dépasser le panneau.
// Collé au mur de gauche, Gobo est à l'abri.
export class Tourelle extends Salle {
  static titre = 'La tourelle de l’archer';
  static icone = '🏹';
  static consigne = '<b>Un archer te tire dessus !</b> Évite ses flèches et va chercher l’arc.<br>Collé au mur de gauche, tu es à l’abri.<br><b>Clic droit</b> : viser &nbsp;·&nbsp; <b>Clic gauche</b> : tirer';
  static musique = 'ville';

  creer() {
    const s = this.scene;
    this.creerSalle({ tissu: 0x5a3a96, vide: [[-40, -9.6], [8, 14]] });
    const a = new Assemblage(), brique = mat(0xb9b2c6, { tex: 'brique', relief: 1.5 }), bois = mat(0x8a5a30, { tex: 'bois', relief: 1.3 });
    // la tourelle
    a.ajouter(new THREE.CylinderGeometry(1.6, 1.8, 4.6, 40), brique, TOUR, 2.3, -1);
    a.ajouter(new THREE.CylinderGeometry(2, 1.6, 0.5, 40), brique, TOUR, 4.7, -1);
    for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 + 0.31; a.ajouter(bloc(0.55, 0.45, 0.35, 0.05), brique, TOUR + Math.cos(q) * 1.78, 5.1, -1 + Math.sin(q) * 1.78, { ry: Math.PI / 2 - q }); }
    a.ajouter(bloc(0.9, 1.6, 0.3, 0.06, T.bois), bois, TOUR, 0.8, 0.72);
    // le mur, et la lave derrière
    a.ajouter(bloc(MUR.x1 - MUR.x0, MUR.y1, 10, 0.15, T.brique), mat(0x7d6f86, { tex: 'brique', relief: 1.6 }), (MUR.x0 + MUR.x1) / 2, MUR.y1 / 2, -1);
    a.ajouter(new THREE.CylinderGeometry(0.6, 0.66, 0.5, 32), mat(0x7a7590, { tex: 'roche' }), ARC, 0.25, 0);
    s.add(a.finir());
    const g = new THREE.PlaneGeometry(16, 14, 60, 40).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i), p.getZ(i));
    this.lave = lave(g, { echelle: 0.08, croute: 0.36, brouillard: false, houle: 0.15 }); this.lave.position.set(MUR.x0 - 8, 0.5, 1); s.add(this.lave);
    const feu = new THREE.PointLight(0xff6a1a, 40, 11, 1.7); feu.position.set(MUR.x0 - 1.5, 2.4, 2.5); s.add(feu);

    s.add(flottants(80, { zone: [12, 8, 8], centre: [MUR.x0 - 5, 4, 0], taille: 0.07, couleurs: [0xffb040, 0xff4a14], vitesse: [0.3, 1.2, 0], scintille: 0.7, force: 1.6, graine: 46 }));
    s.add(lierre([[TOUR - 1.1, 4.4, 0.55, 2.6], [TOUR + 0.9, 4.4, 0.65, 3.2], [MUR.x1 + 0.05, 4.4, 3.6, 2]]));

    // l'arc à ramasser
    this.arc = creerArc(); this.arc.position.set(ARC, 1.5, 0); s.add(this.arc);
    this.halo = new THREE.PointLight(0xffe070, 16, 6, 1.5); this.halo.position.set(ARC, 1.7, 1.3); s.add(this.halo);

    this.archer = creerArcher(); this.archer.objet.position.set(TOUR, HAUT, -0.7); this.archer.objet.rotation.y = -0.9; s.add(this.archer.objet);
    // des flèches prêtes d'avance : on les réutilise, rien n'est fabriqué pendant le jeu
    this.fleches = Array.from({ length: 8 }, () => { const objet = creerFleche(); objet.visible = false; s.add(objet); return { objet, v: new THREE.Vector3(), etat: 'libre', t: 0 }; });
    this.bouton = creerPanneauFleche(1.3, 1.3, 1.7); this.bouton.position.set(SORTIE, 2.2, -1); this.bouton.visible = false; s.add(this.bouton);

    s.add(this.hero.objet);
    this.hero.placer(-8.5, 7, 0, Math.PI / 2); // il arrive du trou, par le haut
    this.hero.auSol = false;
    this.limites = { minX: -10.6, maxX: 5.4, minZ: 0, maxZ: 0 };
    this.hero.reglages({ limites: this.limites, profondeur: false, poussieres: [0xcfc6d6, 0xa8a0b0] });
    this.phase = 'chercher'; this.attente = 1; this.vise = false; this.lacet = 0; this.tangage = 0; this.recharge = 0;
    this.regarder(null);
  }

  detruire() { this.hud.mire(false); this.arc.removeFromParent(); super.detruire(); }

  regarder(dt) {
    const x = THREE.MathUtils.clamp(this.hero.pos.x + 4, -4, 5);
    this.suivreCamera(new THREE.Vector3(x, 0, 0), new THREE.Vector3(0, 4.4, 17), dt, 4, new THREE.Vector3(0, 3.5, 0));
    this.ombresSur(x, 0, 0);
  }

  demarrer() { this.hud.etiquette('Va chercher l’arc !', 'Évite les flèches de l’archer'); }

  prendreArc() {
    this.phase = 'arc';
    this.audio.sfx('etoile');
    this.fx.jet(this.arc.position, { n: 24, couleurs: [0xffe14d, 0xffffff], vitesse: 4 });
    this.arc.removeFromParent();
    this.arc.scale.setScalar(0.8); this.arc.position.set(-0.72, 0.8, 0.3); this.arc.rotation.set(0, -1.2, 0);
    this.hero.objet.add(this.arc);
    this.halo.intensity = 0;
    this.hud.etiquette('Tu as l’arc !', 'Clic droit : viser  ·  Clic gauche : tirer');
  }

  // Clic droit : la caméra se met dans les yeux de Gobo. L'archer arrête de tirer et se met à courir de gauche à droite.
  viser(oui) {
    this.vise = oui;
    this.hero.controle = !oui; this.hero.objet.visible = !oui;
    this.hud.mire(oui);
    this.audio.sfx('clic');
    if (oui) {
      this.hero.vel.x = 0;
      this.scene.add(this.arc); this.arc.scale.setScalar(0.5);
      for (const f of this.fleches) if (f.etat === 'vole' && !f.aGobo) this.ranger(f);
      this.tournerX = this.tournerY = 0;
      this.hud.etiquette('Vise bien l’archer !', 'Souris : tourner  ·  Clic gauche : tirer  ·  Clic droit : arrêter');
    } else {
      this.hero.objet.add(this.arc); this.arc.scale.setScalar(0.8); this.arc.position.set(-0.72, 0.8, 0.3); this.arc.rotation.set(0, -1.2, 0);
      this.attente = 1.2;
      if (this.phase === 'arc') this.hud.etiquette('Tu as l’arc !', 'Clic droit : viser  ·  Clic gauche : tirer');
    }
  }

  cameraVisee(dt) {
    const c = this.camera, i = this.game.input, h = this.hero.pos;
    // on tourne avec la souris, ou avec les flèches du clavier
    this.tournerX = THREE.MathUtils.clamp(this.tournerX + ((i.droite ? 1 : 0) - (i.gauche ? 1 : 0)) * dt * 0.5, -0.5, 0.5);
    this.tournerY = THREE.MathUtils.clamp(this.tournerY + ((i.haut ? 1 : 0) - (i.bas ? 1 : 0)) * dt * 0.4, -0.35, 0.35);
    c.position.set(h.x, h.y + 1.7, h.z + 2.6);
    const vers = new THREE.Vector3(TOUR, 4.6, -1).sub(c.position), k = 1 - Math.exp(-dt * 14);
    const lacet = Math.atan2(vers.x, -vers.z) + i.mouse.x * 0.5 + this.tournerX, tangage = Math.atan2(vers.y, Math.hypot(vers.x, vers.z)) + i.mouse.y * 0.4 + this.tournerY;
    if (this.dernierVise !== true) { this.lacet = lacet; this.tangage = tangage; }
    this.lacet += (lacet - this.lacet) * k; this.tangage += (tangage - this.tangage) * k;
    const d = this.direction = new THREE.Vector3(Math.sin(this.lacet) * Math.cos(this.tangage), Math.sin(this.tangage), -Math.cos(this.lacet) * Math.cos(this.tangage));
    this.camCible.copy(c.position).addScaledVector(d, 10); c.lookAt(this.camCible);
    const cote = new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion);
    this.arc.position.copy(c.position).addScaledVector(d, 1.5 - this.recharge * 0.3).addScaledVector(cote, 0.62); this.arc.position.y -= 0.45;
    this.arc.quaternion.copy(c.quaternion); this.arc.rotateY(0.8);
  }

  get aLAbri() { return this.hero.pos.x < ABRI; }

  ranger(f) { f.etat = 'libre'; f.objet.visible = false; }

  // Fait partir une flèche. aGobo = c'est Gobo qui tire.
  lancer(depuis, vers, vitesse, aGobo) {
    const f = this.fleches.find((q) => q.etat === 'libre') || this.fleches.find((q) => q.etat === 'plantee');
    if (!f) return;
    f.etat = 'vole'; f.t = 0; f.aGobo = aGobo;
    f.v.subVectors(vers, depuis).normalize().multiplyScalar(vitesse);
    f.objet.visible = true; f.objet.position.copy(depuis); f.objet.lookAt(vers);
    this.audio.bruit({ duree: 0.12, volume: 0.25, filtre: 2600 });
  }

  avancerFleche(f, dt) {
    if (f.etat === 'libre') return;
    f.t += dt;
    const p = f.objet.position;
    if (f.etat === 'plantee') { if (f.t > 1.2) this.ranger(f); return; }
    // petits pas : une flèche rapide ne peut pas traverser l'archer
    const n = Math.ceil(f.v.length() * dt / 0.25);
    for (let i = 0; i < n; i++) {
      p.addScaledVector(f.v, dt / n);
      if (f.aGobo) { if (this.phase === 'arc' && this.toucheArcher(p)) { this.ranger(f); this.archerBattu(); return; } }
      else if (this.enJeu && this.phase !== 'battu' && this.toucheGobo(p, f.v)) {
        this.ranger(f); this.fx.jet(p, { n: 16, couleurs: [0xffffff, 0xff4a5a] });
        this.perdre('Gobo a reçu une flèche'); return;
      }
      if (p.y < 0.25 || p.z < -5.6 || Math.abs(p.x) > 40) { f.etat = 'plantee'; f.t = 0; this.audio.sfx('atterrit'); return; }
    }
  }

  toucheGobo(p, v) { // la pointe est un peu devant le milieu de la flèche
    if (this.aLAbri) return false;
    const h = this.hero.pos, L = v.length(), x = p.x + v.x / L * 0.6, y = p.y + v.y / L * 0.6;
    return Math.abs(x - h.x) < 0.5 && y > h.y + 0.05 && y < h.y + 1.75;
  }
  toucheArcher(p) {
    const q = this.archer.objet.position;
    return Math.hypot(p.x - q.x, p.z - q.z) < 0.75 && p.y > q.y - 0.1 && p.y < q.y + 2.2;
  }

  archerBattu() {
    this.phase = 'battu';
    const A = this.archer, o = A.objet;
    A.ko(true); A.ombre.visible = false;
    this.audio.sfx('coup'); this.audio.sfx('soleil'); this.ajouterScore(5, o.position.clone().setY(o.position.y + 2));
    this.fx.jet(o.position.clone().setY(o.position.y + 1.2), { n: 30, couleurs: [0xffe14d, 0xffffff, 0x5dd6ff], vitesse: 5 });
    this.chute = { t: 0, x: o.position.x, y: o.position.y, z: o.position.z };
    this.hud.objectif('');
    this.apres(0.9, () => this.viser(false));
    this.apres(2.1, () => {
      this.bouton.visible = true; this.phase = 'sortie';
      this.limites.maxX = TOUR - 2.5;
      this.audio.sfx('point');
      this.hud.etiquette('Archer battu !', 'Dépasse le panneau pour continuer');
    });
  }

  // Clic gauche : tirer
  clic() {
    if (this.phase !== 'arc') return;
    const p = this.hero.pos;
    if (!this.vise) { this.hud.flottant(p.clone().setY(p.y + 2.6), 'Clic droit pour viser !'); return; }
    if (this.recharge || !this.direction) return;
    this.recharge = 0.6;
    const c = this.camera.position;
    this.lancer(c.clone().addScaledVector(this.direction, 1.2), c.clone().addScaledVector(this.direction, 60), VITESSE_GOBO, true);
  }

  // Clic droit : un petit clic commence ou arrête la visée ; si on garde le bouton appuyé, elle s'arrête quand on le lâche.
  clicDroit(dt) {
    const d = this.game.input.droit;
    this.tenu = (this.tenu || 0) + dt;
    if (d.appuye) {
      if (this.vise) this.viser(false);
      else if (this.hero.auSol) { this.viser(true); this.tenu = 0; }
    } else if (d.relache && this.vise && this.tenu > 0.4) this.viser(false);
  }

  update(dt) {
    const h = this.hero, A = this.archer, o = A.objet;
    this.lave.userData.avancer(dt); this.torches(dt);
    this.recharge = Math.max(0, this.recharge - dt);
    if (this.phase === 'chercher') { this.arc.rotation.y += dt * 1.6; this.arc.position.y = 1.5 + Math.sin(this.temps * 3) * 0.08; }

    // L'archer
    let tend = 0;
    if (this.chute) {
      const c = this.chute, k = Math.min(1, c.t += dt / 0.95);
      o.position.set(c.x + (8.9 - c.x) * k, c.y * (1 - k * k) + 2.2 * k * (1 - k) + 0.42 * k, c.z + (2 - c.z) * k);
      o.rotation.set(0, -0.9 * (1 - k), 1.45 * k + (1 - k) * k * 9);
      if (k === 1 && !c.fini) { c.fini = true; this.audio.sfx('atterrit'); this.fx.jet(o.position, { n: 16, forme: 'poussiere', couleurs: [0xcfc6d6, 0xa8a0b0], vitesse: 3, haut: 0.5, gravite: 2, vie: 0.6, taille: 1.5 }); }
    } else if (this.enJeu) {
      if (this.vise) o.position.x = TOUR + Math.sin((this.tVise = (this.tVise || 0) + dt) * 1.3) * 0.95;
      else {
        o.position.x += (TOUR - o.position.x) * Math.min(1, dt * 5);
        this.attente -= dt; tend = THREE.MathUtils.clamp(1 - this.attente / 0.6, 0, 1);
        if (this.attente <= 0) {
          this.attente = ENTRE_TIRS;
          this.lancer(new THREE.Vector3(o.position.x - 0.7, o.position.y + 1, 0), new THREE.Vector3(this.aLAbri ? h.pos.x + 2.6 : h.pos.x + h.vel.x * 0.25, this.aLAbri ? 0.2 : 0.9, 0), VITESSE, false);
        }
      }
      o.rotation.y = Math.atan2(h.pos.x - o.position.x, 7) * 0.9;
    }
    if (!this.chute) A.anim(dt, { tend, marche: this.vise });

    // Gobo
    if (this.enJeu) {
      if (this.phase === 'chercher' && Math.abs(h.pos.x - ARC) < 0.9) this.prendreArc();
      else if (this.phase === 'arc') {
        this.clicDroit(dt);
      } else if (this.phase === 'sortie' && h.pos.x > SORTIE) { this.audio.sfx('etoile'); this.gagner(); }
    }
    for (const f of this.fleches) this.avancerFleche(f, dt);
    if (this.bouton.visible) this.bouton.scale.setScalar(1 + Math.sin(this.temps * 5) * 0.05);
    if (this.vise) this.cameraVisee(dt); else this.regarder(dt);
    this.dernierVise = this.vise;
  }
}
