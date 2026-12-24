import * as THREE from 'three';
import { MondeArcade } from './arcade.js';
import { mat, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { creerFeu, neon } from '../models/arcade.js';

const VERT = 3, ORANGE = 1, ROUGE = [2, 5];   // en secondes ; le rouge dure au hasard entre les deux
const REFLEXE = 0.4;                      // le temps de s'arrêter, juste après le rouge
const PAS = 0.25;                         // avancer plus que ça au rouge = perdu
const DEPART = -36, FEU = 32, ARRIVEE = FEU + 2.2;
const INFOS = [['Rouge : ne bouge plus !', 'Attends que le feu redevienne vert'], ['Orange : arrête-toi !', 'Il va passer au rouge'], ['Vert : avance !', 'Va jusque derrière le feu']];

// Niveau 17 — « Pas bouger » (idée de Sacha, 24/12/2026) : on avance quand le feu est vert. Si Gobo avance au rouge,
// c'est perdu. Sauter sur place ou reculer n'est pas avancer. Il faut arriver derrière le feu.
export class Feu extends MondeArcade {
  static cle = 'feu';                     // un des deux jeux de l'écran de choix
  static titre = 'Pas bouger';
  static icone = '🚦';
  static consigne = '<b>Avance quand le feu est vert</b> avec <b>D</b> ou <b>→</b>, et arrête-toi quand il est orange.<br><b>Au rouge, surtout, n’avance pas !</b> Va jusque derrière le feu.';
  static musique = 'ville';

  creer() {
    const s = this.scene, a = new Assemblage(), L = 96;
    this.creerMonde();
    a.ajouter(bloc(L, 0.12, 3.4, 0.04), mat(0x3a3f66, { tex: 'enduit', relief: 0.6 }), 0, 0.04, 0);
    for (let x = -46; x < 47; x += 2) a.ajouter(bloc(1, 0.02, 0.16, 0.005), neon(0xffffff), x, 0.12, 0);
    for (const k of [-1, 1]) a.ajouter(bloc(L, 0.2, 0.16, 0.03), neon(0x3ad8ff), 0, 0.1, k * 1.75);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 8; k++) a.ajouter(bloc(0.42, 0.03, 0.42, 0.005), mat((i + k) % 2 ? 0x17121c : 0xffffff), ARRIVEE - 0.6 + i * 0.42, 0.125, -1.47 + k * 0.42);
    a.ajouter(new THREE.CylinderGeometry(0.07, 0.07, 4, 14), mat(0xe8eaf4), ARRIVEE + 1.2, 2, -2.1);
    s.add(a.finir());
    const drapeau = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: texCanvas(256, 160, (x) => {
      for (let i = 0; i < 8; i++) for (let k = 0; k < 5; k++) { x.fillStyle = (i + k) % 2 ? '#17121c' : '#fff'; x.fillRect(i * 32, k * 32, 32, 32); }
    }) })); drapeau.position.set(ARRIVEE + 2.1, 3.4, -2.1); s.add(drapeau);
    this.feu = creerFeu(); this.feu.objet.position.set(FEU, 0, -2.4); this.feu.objet.rotation.y = -0.25; s.add(this.feu.objet);

    s.add(this.hero.objet);
    this.hero.placer(DEPART, 0.1, 0, Math.PI / 2);
    this.hero.reglages({ limites: { minX: DEPART - 2, maxX: ARRIVEE + 3, minZ: 0, maxZ: 0 }, profondeur: false, sol: () => 0.1, vitesse: 5.2, poussieres: [0x8a5aff, 0x3ad8ff] });
    this.changer(2);
    this.regarder();
  }

  regarder(dt) {
    this.suivreCamera(new THREE.Vector3(Math.min(this.hero.pos.x, FEU - 1), 0, 0), new THREE.Vector3(3, 3.8, 12), dt, 6, new THREE.Vector3(3, 2.9, 0));
    this.ombresSur(this.hero.pos.x + 2, 0, 0);
  }

  // 2 = vert, 1 = orange, 0 = rouge
  changer(n) {
    this.couleur = n;
    this.reste = n === 2 ? VERT : n === 1 ? ORANGE : THREE.MathUtils.lerp(...ROUGE, Math.random());
    this.depuis = 0; this.arret = null;
    this.feu.allumer(n);
    if (!this.enJeu) return;
    this.montrerFeu();
    this.audio.bip({ type: n ? 'sine' : 'square', f1: [196, 440, 784][n], duree: n ? 0.2 : 0.35, volume: 0.25 });
  }

  montrerFeu() { this.hud.feu(this.couleur); this.hud.etiquette(...INFOS[this.couleur]); }

  demarrer() { this.montrerFeu(); this.barre(); }
  barre() { this.hud.boss(Math.max(0, this.hero.pos.x - DEPART), ARRIVEE - DEPART, 'CHEMIN'); }

  update(dt) {
    const x = this.hero.pos.x;
    if (this.enJeu) {
      this.depuis += dt; this.reste -= dt;
      if (this.reste <= 0) this.changer((this.couleur + 2) % 3);           // vert, orange, rouge, puis vert…
      this.barre();
      if (x > ARRIVEE) {
        this.hud.boss(null); this.hud.feu(null);
        this.ajouterScore(10, this.hero.pos.clone().setY(2.8));
        this.gagner();
      } else if (this.couleur === 0 && this.depuis > REFLEXE) {
        this.arret = Math.min(this.arret ?? x, x);
        if (x > this.arret + PAS) { this.game.secouer(0.3, 0.3); this.perdre('Gobo a avancé au rouge'); }
      }
    }
    this.regarder(dt);
  }
}
