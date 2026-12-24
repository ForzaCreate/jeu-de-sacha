import * as THREE from 'three';
import { Immeuble } from './immeuble.js';
import { basic } from '../engine/materials.js';
import { creerNinja } from '../models/ennemis.js';
import { creerPanneauFleche, creerShuriken } from '../models/objets.js';

const LANCERS = 3;                        // 3 lancers de 5 shurikens : 15 en tout (Sacha : « à peu près 10 à 15 »)
const ENTRE = 5;                          // toutes les 5 secondes
const VITESSE = 6.2, ECART = 6.8;         // les 3 qui filent au ras du sol, avec la place de se poser entre deux
const RETARD = 0.8;                       // ils partent juste après les 2 autres : on a le temps de regarder en l'air
const HAUTEUR = 0.6;                      // il faut sauter par-dessus
const NINJA = 3, SORTIE = 5.5;
const HAUT = 7.5, CHUTE = 7;              // les 2 qui montent puis redescendent

// Niveau 13 — esquive les shurikens (idée de Sacha, 24/12/2026) : 3 shurikens au ras du sol, pas collés, et en même temps
// 2 qui montent et qui redescendent (un rond rouge montre où). Quand tout est esquivé, un panneau apparaît.
export class Shurikens extends Immeuble {
  static titre = 'Les shurikens du ninja';
  static icone = '🥷';
  static consigne = '<b>Esquive les shurikens du ninja en sautant !</b><br><b>Espace</b> : sauter. Attention, il en tombe aussi d’en haut : sors du rond rouge !';
  static musique = 'ville';
  static entracte = true;                 // l'écran « Retourner au salon / flèche » quand c'est réussi

  creer() {
    const s = this.scene;
    this.creerPiece({ meubles: [['etagere', -5.9], ['tableau', -1.4], ['affiche', 4], ['plante', 1.9], ['classeur', 5.4], ['horloge', 5.9], ['plante', -15.4], ['paysage', -17.5], ['eau', 15.4]], trous: [{ x: -11, l: 6, y0: 2, y1: 6.2 }, { x: 11, l: 6, y0: 2, y1: 6.2 }] });
    this.ville.position.y = -14;
    this.ninja = creerNinja(); this.ninja.sac.visible = this.ninja.poignard.visible = false; this.ninja.shuriken.visible = true;
    this.ninja.objet.position.set(NINJA, 0, 0); this.ninja.objet.rotation.y = -1; s.add(this.ninja.objet);
    // tout est prêt d'avance : rien n'est fabriqué pendant le jeu
    const faire = () => { const objet = creerShuriken(1.25); objet.visible = false; s.add(objet); return objet; };
    this.droits = Array.from({ length: 3 }, () => ({ objet: faire(), attente: 0 }));
    this.tombants = Array.from({ length: 2 }, () => {
      const rond = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 40).rotateX(-Math.PI / 2), basic(0xff2f3d, { lueur: 1.3 })); rond.position.y = 0.04; rond.visible = false; s.add(rond);
      return { objet: faire(), rond, etat: 'libre', t: 0, x0: 0, x: 0 };
    });
    this.bouton = creerPanneauFleche(1.6, 1.4, 1.7); this.bouton.position.set(SORTIE, 2.3, -1.2); this.bouton.visible = false; s.add(this.bouton);

    s.add(this.hero.objet);
    this.hero.placer(-5, 0, 0, Math.PI / 2);
    this.limites = { minX: -10.5, maxX: -0.8, minZ: 0, maxZ: 0 };
    this.hero.reglages({ limites: this.limites, profondeur: false, poussieres: [0xcfd6ee, 0xaab4d8] });
    this.lances = 0; this.attente = 1.6; this.geste = 0; this.phase = 'esquive';
    this.placerCamera(new THREE.Vector3(-1.6, 3.9, 14.6), new THREE.Vector3(-1.6, 3.1, 0));
    this.ombresSur(-2, 0, 0);
  }

  demarrer() { this.hud.etiquette('Esquive les shurikens du ninja en sautant !', 'Espace : sauter  ·  Sors des ronds rouges'); }

  lancer() {
    this.lances++;
    const N = this.ninja.objet.position, g = this.hero.pos.x, a = this.limites.minX + 0.5, b = this.limites.maxX - 0.5;
    this.droits.forEach((d, i) => { d.attente = RETARD + i * ECART / VITESSE; });
    // un shuriken retombe là où est Gobo, l'autre plus loin
    const x1 = THREE.MathUtils.clamp(g, a, b), x2 = x1 + (x1 - a > b - x1 ? -1 : 1) * (3 + Math.random() * 1.5);
    this.tombants.forEach((q, i) => { q.etat = 'monte'; q.t = 0; q.x0 = N.x - 0.5; q.x = i ? x2 : x1; q.objet.visible = true; });
    this.audio.bruit({ duree: 0.2, volume: 0.3, filtre: 3200 });
  }

  touche(raison, p) {
    this.fx.jet(p, { n: 16, couleurs: [0xffffff, 0x9fb0e0] });
    this.perdre(raison);
  }

  avancerDroit(d, dt) {
    const o = d.objet, h = this.hero.pos;
    if (d.attente > 0) {
      d.attente -= dt;
      if (d.attente > 0) return;
      o.visible = true; o.position.set(NINJA - 0.9, HAUTEUR, 0);
      this.audio.bruit({ duree: 0.12, volume: 0.22, filtre: 2600 });
    }
    if (!o.visible) return;
    o.position.x -= VITESSE * dt; o.rotation.z += dt * 14;
    if (o.position.x < -19) o.visible = false;
    else if (this.enJeu && Math.abs(o.position.x - h.x) < 0.72 && h.y < HAUTEUR + 0.2) this.touche('Un shuriken a touché Gobo', o.position);
  }

  avancerTombant(q, dt) {
    if (q.etat === 'libre') return;
    const o = q.objet, h = this.hero.pos;
    q.t += dt;
    if (q.etat === 'monte') {
      const k = Math.min(1, q.t / 1.15);
      o.position.set(THREE.MathUtils.lerp(q.x0, q.x, k), 1.6 + (HAUT - 1.6) * (1 - (1 - k) * (1 - k)), 0); o.rotation.z += dt * 12;
      q.rond.visible = true; q.rond.position.x = q.x; q.rond.scale.setScalar(0.4 + 0.6 * k + Math.sin(q.t * 14) * 0.05);
      if (k === 1) { q.etat = 'tombe'; q.t = 0; }
    } else if (q.etat === 'tombe') {
      o.position.y -= CHUTE * Math.min(1, q.t * 3) * dt; o.rotation.z += dt * 12;
      if (this.enJeu && Math.abs(o.position.x - h.x) < 0.8 && o.position.y < h.y + 1.9 && o.position.y > h.y - 0.2) { this.touche('Un shuriken est tombé sur Gobo', o.position); return; }
      if (o.position.y < 0.3) { q.etat = 'plante'; q.t = 0; q.rond.visible = false; o.position.y = 0.3; this.audio.sfx('atterrit'); }
    } else if (q.t > 0.8) { q.etat = 'libre'; o.visible = false; }
  }

  get resteDesShurikens() { return this.droits.some((d) => d.attente > 0 || (d.objet.visible && d.objet.position.x > this.hero.pos.x - 1.5)) || this.tombants.some((q) => q.etat === 'monte' || q.etat === 'tombe'); }

  ninjaFuit() {
    this.phase = 'sortie';
    const p = this.ninja.objet.position.clone(); p.y = 1.2;
    this.ninja.objet.visible = false;
    this.fx.jet(p, { n: 26, forme: 'poussiere', couleurs: [0xffffff, 0xcfd6ee, 0x9aa4c4], vitesse: 2.4, haut: 0.8, gravite: 0, vie: 0.9, taille: 2.6 });
    this.audio.sfx('pop');
    this.ajouterScore(5, p.setY(2.8));
    this.bouton.visible = true; this.limites.maxX = 8;
    this.audio.sfx('point');
    this.hud.etiquette('Tout est esquivé, bravo !', 'Dépasse le panneau pour continuer');
  }

  update(dt) {
    if (this.enJeu && this.phase === 'esquive') {
      if (this.lances < LANCERS) {
        this.attente -= dt;
        if (this.attente < 0.45 && !this.geste) this.geste = 0.001;
        if (this.attente <= 0) { this.attente = ENTRE; this.lancer(); }
      } else if (!this.resteDesShurikens) this.ninjaFuit();
    } else if (this.enJeu && this.phase === 'sortie' && this.hero.pos.x > SORTIE + 0.4) { this.phase = 'gagne'; this.audio.sfx('etoile'); this.gagner(); }
    if (this.geste) { this.geste += dt / 0.75; if (this.geste >= 1) this.geste = 0; }
    this.ninja.shuriken.visible = !(this.geste > 0.6);
    if (this.ninja.objet.visible) this.ninja.anim(dt, { lance: this.geste });
    if (this.game.etat !== 'perdu') { for (const d of this.droits) this.avancerDroit(d, dt); for (const q of this.tombants) this.avancerTombant(q, dt); }
    if (this.bouton.visible) this.bouton.scale.setScalar(1 + Math.sin(this.temps * 5) * 0.05);
  }
}
