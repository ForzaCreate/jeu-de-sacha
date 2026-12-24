import * as THREE from 'three';
import { creerGobo } from './models/personnages.js';
import { CONFIG } from './config.js';

const LARGEUR = 0.55; // la moitié de la largeur de Gobo, contre les murs
const large = (b) => b.marge ?? LARGEUR; // un bloc aux bords arrondis peut avoir une marge plus petite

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
    solides = [],               // blocs qu'on ne peut pas traverser : { x0, x1, y0, y1, marge }
    murs = null,                // deux murs face à face : N = sauter de l'un à l'autre
  }) {
    Object.assign(this, { limites, profondeur, sol, plateformes, peutSauter: saut, vitesseMax: vitesse, poussieres, solides, murs });
    this.accroche = 0; this.bond = null;
  }

  placer(x, y, z, direction = Math.PI / 2) {
    this.pos.set(x, y, z);
    this.objet.scale.setScalar(1);
    this.objet.visible = true;
    this.tournoie = 0;
    this.vel.set(0, 0, 0);
    this.direction = direction;
    this.objet.rotation.y = direction;
    this.auSol = true;
    this.modele.etonne(false);
    this.controle = true;
    this.accroche = 0; this.bond = null;
  }

  // Gobo est touché : il saute en arrière en tournoyant
  aie() {
    this.vel.set(-4, 8, 0);
    this.auSol = false;
    this.tournoie = 1.2;
    this.accroche = 0; this.bond = null;
  }

  hauteurSol(x, z, yActuel) {
    let h = this.sol(x, z);
    for (const p of this.plateformes) {
      if (Math.abs(x - p.x) < p.l / 2 + 0.2 && Math.abs(z - p.z) < p.p / 2 + 0.2 && yActuel >= p.h - 0.35) h = Math.max(h, p.h);
    }
    for (const b of this.solides) {
      if (x + large(b) > b.x0 && x - large(b) < b.x1 && yActuel >= b.y1 - 0.2) h = Math.max(h, b.y1);
    }
    return h;
  }

  // Avancer sans traverser les blocs solides : d'abord sur le côté, puis en hauteur.
  deplacer(dt) {
    const p = this.pos, v = this.vel, haut = this.modele.hauteur;
    p.x = THREE.MathUtils.clamp(p.x + v.x * dt, this.limites.minX, this.limites.maxX);
    p.z = THREE.MathUtils.clamp(p.z + v.z * dt, this.limites.minZ, this.limites.maxZ);
    for (const b of this.solides) {
      if (p.x + large(b) <= b.x0 || p.x - large(b) >= b.x1 || p.y >= b.y1 - 0.2 || p.y + haut <= b.y0) continue;
      p.x = p.x < (b.x0 + b.x1) / 2 ? b.x0 - large(b) : b.x1 + large(b);
      v.x = 0;
    }
    const avant = p.y;
    p.y += v.y * dt;
    if (v.y > 0) for (const b of this.solides) { // la tête cogne
      if (p.x + large(b) > b.x0 && p.x - large(b) < b.x1 && avant + haut <= b.y0 + 0.1 && p.y + haut > b.y0) { p.y = b.y0 - haut; v.y = 0; }
    }
    return this.hauteurSol(p.x, p.z, Math.max(avant, p.y));
  }

  // Touche N entre deux murs : Gobo bondit sur le mur d'en face, s'y accroche, et monte ainsi de mur en mur.
  sauterDeMurEnMur(dt, actif) {
    const m = this.murs, p = this.pos, bond = this.bond;
    if (bond) {
      bond.t = Math.min(1, bond.t + dt / 0.36);
      p.x = THREE.MathUtils.lerp(bond.x0, bond.x1, bond.t);
      p.y = THREE.MathUtils.lerp(bond.y0, bond.y1, bond.t) + 1.4 * bond.t * (1 - bond.t);
      if (bond.t >= 1) {
        const mur = bond.cote > 0 ? m.droite : m.gauche;
        this.bond = null;
        if (p.y < mur.y1 - 0.1) { this.accroche = bond.cote; this.game.audio.sfx('atterrit'); } // il s'agrippe
        else this.vel.set(bond.cote * 7, 2, 0);                                               // arrivé en haut !
        this.game.fx.jet(new THREE.Vector3(p.x + bond.cote * LARGEUR, p.y + 0.6, p.z), { n: 8, forme: 'poussiere', couleurs: this.poussieres, vitesse: 1.6, haut: 0.4, gravite: 1, vie: 0.5, taille: 1.1 });
      }
      return true;
    }
    const entreLesMurs = this.accroche || (p.x > m.gauche.x && p.x < m.droite.x && p.y < m.droite.y1);
    if (actif && entreLesMurs && this.game.input.murAppuye) {
      const cote = this.accroche ? -this.accroche : 1;
      this.bond = { cote, t: 0, x0: p.x, y0: p.y, x1: cote > 0 ? m.droite.x - LARGEUR : m.gauche.x + LARGEUR,
        y1: Math.max(p.y + m.pas, (cote > 0 ? m.droite : m.gauche).y0 - 1) };
      this.accroche = 0; this.auSol = false; this.vel.set(0, 0, 0);
      this.direction = cote * Math.PI / 2;
      this.game.audio.sfx('saut');
      return true;
    }
    if (this.accroche) {
      p.y -= 0.5 * dt;                                            // il glisse tout doucement
      if (p.y <= 0.02 || (this.accroche < 0 && p.y < m.gauche.y0 - 1.2) || (actif && this.game.input.bas)) { this.accroche = 0; return false; }
      this.vel.set(0, 0, 0);
      return true;
    }
    return false;
  }

  update(dt) {
    const inp = this.game.input;
    const surMur = this.murs && !(this.tournoie > 0) && this.sauterDeMurEnMur(dt, this.controle && this.game.etat === 'jeu');
    let ax = 0, az = 0;
    const actif = this.controle && this.game.etat === 'jeu';
    if (actif) {
      if (inp.gauche) ax -= 1;
      if (inp.droite) ax += 1;
      if (this.profondeur) { if (inp.haut) az -= 1; if (inp.bas) az += 1; }
    }
    const len = Math.hypot(ax, az) || 1;
    let h;
    if (surMur) h = this.hauteurSol(this.pos.x, this.pos.z, this.pos.y);
    else {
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

    h = this.deplacer(dt);
    if (this.pos.y <= h) {
      if (!this.auSol && this.vel.y < -8) {
        this.game.fx.jet(this.pos, { n: 10, forme: 'poussiere', couleurs: this.poussieres, vitesse: 2.4, haut: 0.5, gravite: 1, vie: 0.5, taille: 1.3 });
        this.game.audio.sfx('atterrit');
      }
      this.pos.y = h; this.vel.y = 0; this.auSol = true;
    } else if (this.pos.y > h + 0.05) {
      this.auSol = false;
    }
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
    // La pente sous ses pieds, devant et sur le côté
    let pente = 0, devers = 0;
    if (this.auSol) {
      const a = this.objet.rotation.y, sx = Math.sin(a), cz = Math.cos(a), e = 0.22, H = (x, z) => this.sol(this.pos.x + x, this.pos.z + z);
      if (Math.abs(H(0, 0) - this.pos.y) < 0.05) { pente = (H(sx * e, cz * e) - H(-sx * e, -cz * e)) / (2 * e); devers = (H(cz * e, -sx * e) - H(-cz * e, sx * e)) / (2 * e); }
    }
    this.modele.anim(dt, { vitesse, enLair: !this.auSol, vy: this.vel.y, pente, devers });
  }

  // Petit test de contact avec un autre objet (cylindre simple).
  touche(pos, rayon, hauteur = 1.5) {
    const dx = pos.x - this.pos.x, dz = pos.z - this.pos.z;
    const r = rayon + this.modele.rayon;
    if (dx * dx + dz * dz > r * r) return false;
    return this.pos.y < pos.y + hauteur && this.pos.y + this.modele.hauteur > pos.y;
  }
}
