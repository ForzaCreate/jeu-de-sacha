import * as THREE from 'three';
import { creerGobo } from './models/personnages.js';
import { CONFIG } from './config.js';

// Gobo, le héros. Le même d'un niveau à l'autre : chaque niveau le place et règle ses limites.
export class Hero {
  constructor(game) {
    this.game = game;
    this.modele = creerGobo();
    this.objet = this.modele.objet;
    this.pos = this.objet.position;
    this.vel = new THREE.Vector3();
    this.direction = 0;          // angle vers lequel il regarde
    this.auSol = true;
    this.coyote = 0;
    this.tampon = 0;
    this.controle = true;        // false pendant les petites scènes
    this.reglages({});
  }

  // Chaque niveau appelle ça pour dire où Gobo peut aller.
  reglages({
    limites = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
    profondeur = true,          // peut-il aller vers le fond / vers nous (Z et S) ?
    sol = () => 0,              // hauteur du sol à un endroit
    plateformes = [],           // boîtes sur lesquelles on peut monter
    saut = true,
    vitesse = CONFIG.vitesseGobo,
    poussieres = [0xffffff, 0xe8e0d0], // couleur de la poussière sous ses pieds
  }) {
    Object.assign(this, { limites, profondeur, sol, plateformes, peutSauter: saut, vitesseMax: vitesse, poussieres });
  }

  placer(x, y, z, direction = Math.PI / 2) {
    this.pos.set(x, y, z);
    this.objet.scale.setScalar(1);
    this.tournoie = 0;
    this.vel.set(0, 0, 0);
    this.direction = direction;
    this.objet.rotation.y = direction;
    this.auSol = true;
    this.modele.etonne(false);
    this.controle = true;
  }

  // Gobo est touché : il saute en arrière en tournoyant
  aie() {
    this.vel.set(-4, 8, 0);
    this.auSol = false;
    this.tournoie = 1.2;
  }

  hauteurSol(x, z, yActuel) {
    let h = this.sol(x, z);
    for (const p of this.plateformes) {
      if (Math.abs(x - p.x) < p.l / 2 + 0.2 && Math.abs(z - p.z) < p.p / 2 + 0.2 && yActuel >= p.h - 0.35) h = Math.max(h, p.h);
    }
    return h;
  }

  update(dt) {
    const inp = this.game.input;
    let ax = 0, az = 0;
    const actif = this.controle && this.game.etat === 'jeu';
    if (actif) {
      if (inp.gauche) ax -= 1;
      if (inp.droite) ax += 1;
      if (this.profondeur) { if (inp.haut) az -= 1; if (inp.bas) az += 1; }
    }
    const len = Math.hypot(ax, az) || 1;
    const vx = (ax / len) * this.vitesseMax, vz = (az / len) * this.vitesseMax;
    const k = 1 - Math.exp(-dt * (this.auSol ? 14 : 6));
    this.vel.x += (vx - this.vel.x) * k;
    this.vel.z += (vz - this.vel.z) * k;

    // Saut (avec un peu de tolérance pour que ce soit agréable)
    this.coyote = this.auSol ? 0.1 : this.coyote - dt;
    this.tampon = actif && this.peutSauter && inp.sautAppuye ? 0.12 : this.tampon - dt;
    if (this.tampon > 0 && this.coyote > 0) {
      this.vel.y = CONFIG.forceSaut;
      this.auSol = false; this.coyote = 0; this.tampon = 0;
      this.game.audio.sfx('saut');
    }
    if (!inp.saut && this.vel.y > 4) this.vel.y -= CONFIG.gravite * 1.4 * dt; // saut plus court si on lâche
    this.vel.y -= CONFIG.gravite * dt;

    this.pos.x = THREE.MathUtils.clamp(this.pos.x + this.vel.x * dt, this.limites.minX, this.limites.maxX);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z + this.vel.z * dt, this.limites.minZ, this.limites.maxZ);
    this.pos.y += this.vel.y * dt;

    const h = this.hauteurSol(this.pos.x, this.pos.z, this.pos.y);
    if (this.pos.y <= h) {
      if (!this.auSol && this.vel.y < -8) {
        this.game.fx.jet(this.pos, { n: 10, forme: 'poussiere', couleurs: this.poussieres, vitesse: 2.4, haut: 0.5, gravite: 1, vie: 0.5, taille: 1.3 });
        this.game.audio.sfx('atterrit');
      }
      this.pos.y = h; this.vel.y = 0; this.auSol = true;
    } else if (this.pos.y > h + 0.05) {
      this.auSol = false;
    }

    // Tourner vers là où il marche
    const vitesse = Math.hypot(this.vel.x, this.vel.z);
    // petits nuages de poussière quand il court
    this.poussiere = (this.poussiere || 0) - dt * vitesse;
    if (this.auSol && this.poussiere <= 0 && vitesse > 3) {
      this.poussiere = 1.6;
      this.game.fx.jet(this.pos, { n: 2, forme: 'poussiere', couleurs: this.poussieres, vitesse: 0.7, gravite: 0, haut: 0.4, vie: 0.5, taille: 1 });
    }
    if (!(this.tournoie > 0)) {
      if (vitesse > 0.5) this.direction = Math.atan2(this.vel.x, this.vel.z);
      let d = this.direction - this.objet.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.objet.rotation.y += d * Math.min(1, dt * 12);
    }

    // Ombre au sol
    this.modele.ombre.position.y = h - this.pos.y + 0.02;
    const s = Math.max(0.3, 1 - (this.pos.y - h) * 0.12);
    this.modele.ombre.scale.setScalar(0.55 * this.modele.taille * s);

    if (this.tournoie > 0) { this.tournoie -= dt; this.objet.rotation.y += dt * 14; if (this.auSol) this.vel.x *= 0.9; }
    this.modele.anim(dt, { vitesse, enLair: !this.auSol, vy: this.vel.y });
  }

  // Petit test de contact avec un autre objet (cylindre simple).
  touche(pos, rayon, hauteur = 1.5) {
    const dx = pos.x - this.pos.x, dz = pos.z - this.pos.z;
    const r = rayon + this.modele.rayon;
    if (dx * dx + dz * dz > r * r) return false;
    return this.pos.y < pos.y + hauteur && this.pos.y + this.modele.hauteur > pos.y;
  }
}
