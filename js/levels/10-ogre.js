import * as THREE from 'three';
import { Salle } from './salle.js';
import { basic, mesh } from '../engine/materials.js';
import { pierre } from '../models/decor.js';
import { creerGiga } from '../models/personnages.js';
import { creerOgre } from '../models/ennemis.js';
import { creerEpee, creerPanneauFleche } from '../models/objets.js';

const COUPS = 25;                 // coups d'épée pour battre l'ogre
const OGRE = 3, EPEE = -5;        // où ils sont
const TOUS_LES = 3;               // il tape avec sa batte toutes les 3 secondes…
const SAUTE_TOUS_LES = 10;        // …et il saute toutes les 10 secondes
const PREVIENT = 0.8;             // il lève sa batte un peu avant de taper
const ZONE = 4.6;                 // jusqu'où la batte peut toucher Gobo
const SORTIE = 10;

// Niveau 10 — le gros ogre (idée de Sacha, 22/12/2026) : foncer dans l'épée pour la prendre, touche 5 pour frapper,
// Espace pour sauter quand la batte tape le sol. 25 coups, l'ogre tombe, puis on clique sur le panneau.
export class Ogre extends Salle {
  static titre = 'Le gros ogre';
  static icone = '👹';
  static consigne = '<b>Prends l’épée et bats l’ogre !</b> Il faut 25 coups.<br><b>5</b> : coup d’épée &nbsp;·&nbsp; <b>Espace</b> : sauter quand il tape avec sa batte';
  static musique = 'ville';
  static clics = true;

  creer() {
    const s = this.scene;
    this.creerSalle({ mur: 0x7f8a78, sol: 0x8f8878, torches: [-14, -7, 0, 7, 14, 21], droite: 27 });
    s.add(pierre({ x0: EPEE - 0.7, x1: EPEE + 0.7, y0: 0, y1: 0.3 }, { profondeur: 1.3, dessous: 0.3 }));
    this.epee = creerEpee(); this.epee.position.set(EPEE, 1.9, 0); this.epee.rotation.z = Math.PI; s.add(this.epee);
    this.halo = new THREE.PointLight(0xffe070, 16, 6, 1.5); this.halo.position.set(EPEE, 1.8, 1.4); s.add(this.halo);

    this.ogre = creerOgre(); this.ogre.objet.position.set(OGRE, 0, -0.5); this.ogre.objet.rotation.y = -1.05; s.add(this.ogre.objet);
    // par terre, la zone où la batte va taper
    this.zone = mesh(new THREE.PlaneGeometry(ZONE - 1.2, 2.6).rotateX(-Math.PI / 2), basic(0xff3030, { transparent: true, opacity: 0.35, depthWrite: false }), OGRE - (ZONE + 1.2) / 2, 0.04, 0, s);
    this.zone.visible = false;

    this.giga = creerGiga(); this.giga.objet.position.set(9.5, 0, 0); this.giga.objet.rotation.y = -0.6; this.giga.objet.scale.setScalar(1.25); s.add(this.giga.objet);
    this.panneau = creerPanneauFleche(2, 1.4, 1.6); this.panneau.position.set(SORTIE, 2.2, -1.2); this.panneau.visible = false; s.add(this.panneau);
    this.cible = { objet: this.panneau, rayonClic: 1.4, centreY: 0.001 };

    s.add(this.hero.objet);
    this.hero.placer(-10, 0, 0, Math.PI / 2);
    this.solides = [{ x0: OGRE - 2.1, x1: OGRE + 3, y0: 0, y1: 12 }];
    this.hero.reglages({ limites: { minX: -13, maxX: SORTIE + 2, minZ: 0, maxZ: 0 }, profondeur: false, poussieres: [0xd0cab8, 0xa8a494], solides: this.solides });
    this.phase = 'epee'; this.coups = 0; this.tCoup = 0; this.tSaut = 0; this.swing = 0; this.saut = null; this.frappe = false;
    this.regarder(null);
  }

  detruire() { this.epee.removeFromParent(); super.detruire(); }

  regarder(dt) {
    const x = THREE.MathUtils.clamp(this.hero.pos.x + 4, -1, 6);
    this.suivreCamera(new THREE.Vector3(x, 0, 0), new THREE.Vector3(0, 4.4, 16.5), dt, 3, new THREE.Vector3(0, 3.6, 0));
    this.ombresSur(x, 0, 0);
  }

  demarrer() {
    this.hud.viseur(false);
    this.hud.etiquette('Va prendre l’épée !', 'Fonce dedans pour l’attraper');
    this.hud.bulle(this.giga.objet, 'Ha, tu ne pourras pas passer avec ce gros ogre !', 4, 2.7);
    this.audio.sfx('rire');
  }

  barre() { this.hud.boss(COUPS - this.coups, COUPS, `OGRE · coups d’épée : ${this.coups} / ${COUPS}`); }

  prendreEpee() {
    this.phase = 'combat';
    this.audio.sfx('etoile');
    this.fx.jet(this.epee.position, { n: 24, couleurs: [0xffe14d, 0xffffff], vitesse: 4 });
    this.epee.removeFromParent();
    this.epee.position.set(-0.6, 0.75, 0.4); this.epee.scale.setScalar(0.85);
    this.hero.objet.add(this.epee);
    this.halo.intensity = 0;
    this.hud.etiquette('Bats le gros ogre !', 'Espace : sauter  ·  5 : coup d’épée');
    this.barre();
  }

  frapper() {
    if (this.swing > 0) return;
    this.swing = 1;
    this.audio.bruit({ duree: 0.1, volume: 0.22, filtre: 3200 });
    const p = this.hero.pos, dire = (t) => this.hud.flottant(p.clone().setY(p.y + 2.6), t);
    if (p.x < OGRE - 3.7) { dire('Plus près !'); return; }
    if (this.ogre.objet.position.y > 0.8) { dire('Trop haut !'); return; }
    this.coups++;
    this.ogre.touche();
    this.audio.sfx('pop');
    const ou = new THREE.Vector3(OGRE - 1.3, p.y + 1.5, 0.6);
    this.fx.jet(ou, { n: 10, couleurs: [0xffe14d, 0xffffff], vitesse: 4 });
    this.hud.flottant(ou, `${this.coups}`);
    this.barre();
    if (this.coups >= COUPS) this.ogreBattu();
  }

  ogreBattu() {
    this.phase = 'tombe'; this.tTombe = 0;
    this.ogre.ko(true); this.zone.visible = false;
    this.ajouterScore(10, new THREE.Vector3(OGRE, 5.5, 0));
    this.audio.sfx('boss'); this.audio.sfx('soleil');
    this.hud.boss(null); this.hud.objectif('');
    this.solides.length = 0;
    this.apres(1.6, () => {
      this.phase = 'sortie'; this.panneau.visible = true;
      this.audio.sfx('point'); this.hud.viseur(true);
      this.hud.etiquette('Ogre battu !', 'Avance, puis clique sur le panneau');
    });
  }

  clic(rayon) {
    if (this.phase !== 'sortie' || !this.cibleTouchee(rayon, [this.cible])) return;
    if (this.hero.pos.x < SORTIE - 5) { this.hud.flottant(this.panneau.position.clone(), 'Avance d’abord !'); return; }
    this.audio.sfx('clic'); this.gagner();
  }

  // La batte : elle se lève (la zone rouge s'allume), puis elle tape le sol.
  batte(dt) {
    this.tCoup += dt;
    const reste = TOUS_LES - this.tCoup, p = this.hero.pos;
    this.zone.visible = reste < PREVIENT && reste > 0;
    if (reste <= 0 && !this.frappe) {
      this.frappe = true;
      this.audio.sfx('coup'); this.game.secouer(0.35, 0.3);
      this.fx.jet(new THREE.Vector3(OGRE - 3, 0.1, 0.3), { n: 22, forme: 'poussiere', couleurs: [0xd0cab8, 0xa8a494], vitesse: 4, haut: 0.7, gravite: 3, vie: 0.6, taille: 1.6 });
    }
    if (reste <= 0 && reste > -0.1 && p.y < 0.6 && p.x > OGRE - ZONE) { this.perdre('La batte de l’ogre a touché Gobo'); return 1; }
    if (reste < -0.75) { this.tCoup = 0.75; this.frappe = false; }
    if (reste > PREVIENT) return 0;
    if (reste > 0.12) return -Math.min(1, (PREVIENT - reste) / 0.35);
    if (reste > 0) return -1 + 2 * (1 - reste / 0.12);
    return reste > -0.35 ? 1 : 1 - (-reste - 0.35) / 0.4;
  }

  update(dt) {
    const h = this.hero, p = h.pos, O = this.ogre, o = O.objet, i = this.game.input;
    this.torches(dt);
    let batte = 0, accroupi = 0;
    if (this.phase === 'epee') this.epee.position.y = 1.9 + Math.sin(this.temps * 3) * 0.04;
    if (this.enJeu && (this.phase === 'epee' || this.phase === 'combat')) {
      if (this.phase === 'epee' && Math.abs(p.x - EPEE) < 0.8) this.prendreEpee();
      if (this.phase === 'combat' && i.epeeAppuyee) this.frapper();
      if (this.phase !== 'tombe') {
        this.tSaut += dt;
        if (this.saut) {                                    // il saute : impossible de l'attaquer
          const t = this.saut.t += dt;
          accroupi = t < 0.35 ? t / 0.35 : 0;
          o.position.y = t < 0.35 ? 0 : Math.max(0, 11 * (t - 0.35) - 7.5 * (t - 0.35) ** 2);
          if (t > 0.4 && o.position.y <= 0) {
            this.saut = null; this.tSaut = 0; this.tCoup = 1;
            this.audio.sfx('coup'); this.game.secouer(0.5, 0.4);
            for (const x of [-1.6, 1.6]) this.fx.jet(new THREE.Vector3(OGRE + x, 0.1, 0.5), { n: 14, forme: 'poussiere', couleurs: [0xd0cab8, 0xa8a494], vitesse: 4, haut: 0.5, gravite: 3, vie: 0.6, taille: 1.7 });
          }
        } else if (this.tSaut >= SAUTE_TOUS_LES && this.tCoup > 0.8 && this.tCoup < TOUS_LES - PREVIENT) { this.saut = { t: 0 }; this.audio.sfx('saut'); }
        else batte = this.batte(dt);
        O.ombre.position.y = 0.03 - o.position.y;
      }
    }
    if (this.phase === 'tombe' || this.phase === 'sortie') {
      const k = Math.min(1, (this.tTombe += dt) / 0.9), c = k * k;
      // il bascule sur le côté, et on voit ses yeux en croix
      o.position.set(OGRE + c * 4.4, Math.max(c * 1.15, o.position.y - dt * 9), -0.5 - c * 2.6); o.rotation.set(0, -1.05 + c * 1.2, c * 1.42);
      if (k === 1 && !this.boum) { this.boum = true; this.audio.sfx('coup'); this.game.secouer(0.7, 0.5); this.fx.jet(new THREE.Vector3(OGRE + 2, 0.2, -1.5), { n: 34, forme: 'poussiere', couleurs: [0xd0cab8, 0xa8a494], vitesse: 5, haut: 1, gravite: 3, vie: 0.9, taille: 2.2 }); }
      // Giga s'enfuit encore
      const g = this.giga.objet;
      if (g.visible) { g.rotation.y = Math.PI / 2; g.position.x += dt * 8; if (g.position.x > 25) g.visible = false; }
    }
    O.anim(dt, { batte, accroupi });
    this.giga.anim(dt, { vitesse: this.phase === 'tombe' || this.phase === 'sortie' ? 6 : 0 });

    // Le coup d'épée : elle part en arrière, s'abat devant, puis revient dans la main
    if (this.phase !== 'epee') {
      this.swing = Math.max(0, this.swing - dt / 0.26);
      const k = 1 - this.swing;
      this.epee.rotation.set(this.swing > 0 ? (k < 0.25 ? 0.5 - k * 4.4 : -0.6 + Math.sin(Math.min(1, (k - 0.25) / 0.4) * Math.PI / 2) * 2.4 - Math.max(0, k - 0.65) * 3.7) : 0.5, 0, 0);
    }
    if (this.panneau.visible) this.panneau.scale.setScalar(1 + Math.sin(this.temps * 5) * 0.05);
    this.regarder(dt);
  }
}
