import * as THREE from 'three';
import { Immeuble } from './immeuble.js';
import { basic, mat } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { halo, T } from '../models/decor.js';
import { creerPoste, creerVitre } from '../models/bureau.js';
import { creerCanards, creerNinja } from '../models/ennemis.js';
import { creerPanneauFleche, entre, melange } from '../models/objets.js';

const MUR = -22;                                       // le mur du fond
const ASC = { x: 3, l: 3.5, h: 4.8 };                  // la porte de l'ascenseur
const FENETRE = { x: 12, l: 7.5, y0: 1.3, y1: 6.4 };   // celle que le ninja casse
const DEDANS = MUR - 3;                                // la place de Gobo dans l'ascenseur
const DEVANT = -17.5;                                  // la place de Gobo pendant le petit film
const MONTEE = 4.6, ETAGES = 10;
const POSTES = [
  { x: -7.5, z: -8, ry: 0.2, lignes: [['Bonjour !', '#fff'], ['Mission : ???', '#ffe14d'], ['▮▮▮▯▯ 60 %', '#7ae06a']] },
  { x: -1.8, z: -8.6, ry: 0.08, lignes: [['Message :', '#fff'], ['trouve le', '#9fe6ff'], ['voleur !', '#ff9bd2']] },
  { x: 8.6, z: -8, ry: -0.18, lignes: [['Étage 10 :', '#fff'], ['attention', '#ffe14d'], ['ninja !', '#ff6a6a']] },
];

// Niveau 12 — le bureau et l'ascenseur (idée de Sacha, 24/12/2026). Au fond, l'ascenseur : Start pour monter, Annuler pour
// ressortir. En haut, un ninja casse la fenêtre et lance son poignard (le manche touche Gobo : il est juste assommé).
export class Bureau extends Immeuble {
  static titre = 'Le bureau';
  static icone = '🏢';
  static consigne = '<b>Va jusqu’à l’ascenseur</b>, tout au fond de la pièce.<br><b>Z</b> ou <b>↑</b> : aller vers le fond';
  static musique = 'calme';

  creer() {
    const s = this.scene;
    this.sansStore = FENETRE;                          // le ninja passe par là : pas de store
    this.creerPiece({ z: MUR, meubles: [['plante', -17.5], ['etagere', -20.5], ['affiche', -9], ['classeur', -9.6], ['horloge', 3], ['eau', -1.1], ['plante', 17.1], ['tableau', 22.4], ['classeur', 25.4], ['etagere', 19.4]], trous: [{ x: -13, l: 6, y0: 2, y1: 6.2 }, { x: -5, l: 6, y0: 2, y1: 6.2 }, { ...ASC, y0: 0, y1: ASC.h, porte: true }, FENETRE] });
    // en bas : le bureau
    this.bas = new THREE.Group(); s.add(this.bas);
    for (const p of POSTES) { const o = creerPoste(p.lignes); o.position.set(p.x, 0, p.z); o.rotation.y = p.ry; this.bas.add(o); }
    const f = creerPanneauFleche(2.4, 1.6, 2); f.position.set(ASC.x + 3.7, 2.7, MUR + 1); f.children[1].rotation.z = Math.PI; f.children[1].position.z = 0.19; this.bas.add(f);
    this.lueur = halo(0xfff0b0, 8, ASC.x, 2.5, MUR + 0.6, 0.35); s.add(this.lueur);
    // en haut : le couloir au tapis rouge
    this.haut = new THREE.Group(); this.haut.visible = false; s.add(this.haut);
    const a = new Assemblage(), pot = mat(0xe8eaf4), feuille = mat(0x3f9a56, { roughness: 0.8 });
    a.ajouter(bloc(4, 0.06, 26, 0.02, T.enduit), mat(0xb8323f, { tex: 'enduit', relief: 0.5, roughness: 0.95 }), ASC.x, 0.03, MUR + 13.4);
    for (const k of [-1, 1]) {
      a.ajouter(new THREE.CylinderGeometry(0.5, 0.36, 0.9, 24), pot, ASC.x + k * 3, 0.45, MUR + 1.6);
      for (let i = 0; i < 7; i++) a.ajouter(new THREE.SphereGeometry(0.42, 14, 10), feuille, ASC.x + k * 3 + Math.cos(i * 0.9) * 0.35, 1.3 + i * 0.2, MUR + 1.6 + Math.sin(i * 0.9) * 0.35);
    }
    this.haut.add(a.finir());
    this.vitre = creerVitre(FENETRE.x, FENETRE.y0, FENETRE.y1, FENETRE.l, MUR); s.add(this.vitre.objet);
    this.creerAscenseur();

    this.ninja = creerNinja(); this.ninja.objet.visible = false; s.add(this.ninja.objet);
    this.canards = creerCanards(); this.canards.visible = false; s.add(this.canards);

    s.add(this.hero.objet);
    this.hero.placer(1, 0, 4, Math.PI);
    this.limites = { minX: -11, maxX: 14, minZ: MUR + 1, maxZ: 5 };
    this.hero.reglages({ limites: this.limites, sol: () => this.couche * 0.62, poussieres: [0xcfd6ee, 0xaab4d8] });
    this.couche = 0;                                     // 1 = Gobo est allongé
    this.phase = 'bureau'; this.t = 0; this.ouvert = 1;
    this.suivre(null);
  }

  creerAscenseur() {
    const s = this.scene, a = new Assemblage(), X = ASC.x, L = 11;       // L = profondeur de la cabine
    const acier = mat(0xaab2c8, { metalness: 0.7, roughness: 0.3 }), bois = mat(0xb98650, { tex: 'bois' }), or = mat(0xf0c050, { metalness: 0.7, roughness: 0.3 });
    const zi = MUR - 0.4, zm = zi - L / 2;
    // le cadre de la porte, côté bureau
    for (const k of [-1, 1]) a.ajouter(bloc(0.35, 5, 0.9, 0.05), acier, X + k * 1.9, 2.5, MUR + 0.1);
    a.ajouter(bloc(4.15, 0.5, 0.9, 0.05), acier, X, 5, MUR + 0.1);
    // la cabine
    for (const k of [-1, 1]) {
      a.ajouter(bloc(2.75, 7, 0.2, 0.03), acier, X + k * 3.13, 3.5, zi);
      a.ajouter(bloc(0.3, 7, L, 0.05), acier, X + k * 4.5, 3.5, zm);
      a.ajouter(bloc(0.4, 2.2, L, 0.05, T.bois), bois, X + k * 4.4, 1.1, zm);
      a.ajouter(new THREE.CylinderGeometry(0.07, 0.07, 6, 16), or, X + k * 4.05, 2.6, zi - 2.8, { rx: Math.PI / 2 });
    }
    a.ajouter(bloc(3.6, 2.2, 0.2, 0.03), acier, X, 5.9, zi);
    a.ajouter(bloc(9, 0.5, L + 0.6, 0.05, T.bois), bois, X, -0.23, zm);
    a.ajouter(bloc(9, 0.2, L, 0.05), basic(0xfff4d0, { lueur: 1.2 }), X, 6.95, zm);
    s.add(a.finir());
    const fond = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), mat(0xe4d8c0, { emissive: 0xfff0d0, emissiveIntensity: 0.45 })); fond.position.set(X, 3.5, zi - L); s.add(fond);   // il ne se voit que du bureau
    // les deux portes qui coulissent dans le mur
    this.portes = [-1, 1].map((k) => { const m = new THREE.Mesh(bloc(1.9, 4.85, 0.14, 0.03), mat(0xc4cbdd, { metalness: 0.65, roughness: 0.3 })); m.position.set(X + k * 0.95, 2.42, MUR); m.castShadow = m.receiveShadow = true; s.add(m); return m; });
    // le numéro de l'étage
    const c = document.createElement('canvas'); c.width = 256; c.height = 112;
    this.afficheur = new THREE.CanvasTexture(c); this.afficheur.colorSpace = THREE.SRGBColorSpace;
    const e = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.8), new THREE.MeshBasicMaterial({ map: this.afficheur })); e.position.set(X, 5.75, zi - 0.13); e.rotation.y = Math.PI; s.add(e);
    this.etage('0');
    // les étages qui défilent : des traits de lumière sur les côtés
    this.raies = [];
    for (let i = 0; i < 3; i++) for (const k of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.5), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, depthWrite: false }));
      m.position.set(X + k * 4.33, 0, zm); m.rotation.y = -k * Math.PI / 2; m.userData.i = i; m.visible = false; s.add(m); this.raies.push(m);
    }
  }

  etage(texte) {
    if (this.dernierEtage === texte) return;
    this.dernierEtage = texte;
    const x = this.afficheur.image.getContext('2d');
    x.fillStyle = '#140c10'; x.fillRect(0, 0, 256, 112); x.fillStyle = '#ff9a2a'; x.font = '700 84px Fredoka, sans-serif'; x.textAlign = 'center'; x.fillText(texte, 128, 86);
    this.afficheur.needsUpdate = true;
  }

  detruire() { this.hero.objet.rotation.set(0, this.hero.objet.rotation.y, 0); super.detruire(); }

  demarrer() { this.hud.etiquette('Va jusqu’à l’ascenseur !', 'Z ou ↑ : aller vers le fond'); }

  passer(phase) { this.phase = phase; this.t = 0; }

  // ------------------------------------------------------------ caméras
  suivre(dt) { // elle marche derrière Gobo
    const p = this.hero.pos;
    this.suivreCamera(new THREE.Vector3(p.x * 0.6 + 0.8, 0, p.z), new THREE.Vector3(0, 5.2, 9.4), dt, 5, new THREE.Vector3(0, 1.9, -7));
    this.ombresSur(p.x, 0, p.z - 5);
  }
  dansCabine(tremble = 0) {
    const y = Math.sin(this.t * 38) * 0.018 * tremble;
    this.placerCamera(new THREE.Vector3(ASC.x, 3 + y, MUR - 11.9), new THREE.Vector3(ASC.x, 2.6 + y, DEDANS));
    this.ombresSur(ASC.x, 0, DEDANS);
  }
  devantFenetre() {
    this.placerCamera(new THREE.Vector3(7.4, 3.7, MUR + 16.4), new THREE.Vector3(7.4, 2.9, MUR + 4));
    this.ombresSur(8, 0, MUR + 4);
  }

  // Fait marcher Gobo tout seul jusqu'à z. Rend true quand il est arrivé.
  marcher(z) {
    const h = this.hero, d = z - h.pos.z;
    h.vel.x = (ASC.x - h.pos.x) * 4;
    if (Math.abs(d) < 0.15) { h.vel.z = 0; return true; }
    h.vel.z = Math.sign(d) * Math.min(7, 1.5 + Math.abs(d) * 4);
    return false;
  }

  // Gobo ne traverse pas les tables ni les chaises.
  contourner() {
    const p = this.hero.pos;
    for (const q of POSTES) for (const [x, z, l, pr] of [[q.x, q.z, 2.15, 1.25], [q.x + 0.3 * q.ry, q.z + 2, 1, 0.95]]) {
      const dx = p.x - x, dz = p.z - z, ex = l - Math.abs(dx), ez = pr - Math.abs(dz);
      if (ex <= 0 || ez <= 0) continue;
      if (ex < ez) p.x += Math.sign(dx) * ex; else p.z += Math.sign(dz) * ez;
    }
  }

  // ------------------------------------------------------------ l'ascenseur
  entrer() {
    this.passer('entre');
    this.hero.controle = false;
    this.limites.minZ = DEDANS - 1;
    this.lueur.visible = false;
    this.hud.objectif('');
    this.audio.sfx('point');
  }

  demander() {
    this.passer('choix');
    this.hud.choix([
      { texte: 'Start', vert: true, fn: () => { this.passer('monte'); this.audio.bip({ type: 'sine', f1: 90, f2: 150, duree: MONTEE, volume: 0.25 }); } },
      { texte: 'Annuler', fn: () => { this.passer('annule'); this.audio.sfx('clic'); } },
    ]);
  }

  ressortir() {
    const h = this.hero;
    h.placer(ASC.x, 0, MUR + 3.5, 0);
    this.limites.minZ = MUR + 1; this.lueur.visible = true;
    this.passer('bureau');
    this.suivre(null);
    this.demarrer();
  }

  // ------------------------------------------------------------ le petit film
  casserFenetre() {
    this.casse = true;
    this.vitre.casser();
    this.game.secouer(0.5, 0.4);
    this.audio.bruit({ duree: 0.5, volume: 0.6, filtre: 7000 });
    for (let i = 0; i < 6; i++) this.audio.bip({ type: 'triangle', f1: 2200 + i * 310, f2: 1500, duree: 0.12, volume: 0.12, retard: 0.05 + i * 0.06 });
    this.audio.sfx('surprise');
    this.hero.modele.etonne(true);
    this.hud.message('Un ninja !', 1.3);
  }

  assommer() {
    this.audio.sfx('coup'); this.audio.bip({ type: 'sine', f1: 700, f2: 180, duree: 0.4, volume: 0.4 });
    const p = this.hero.pos.clone(); p.y = 1.7;
    this.fx.jet(p, { n: 22, couleurs: [0xffe14d, 0xffffff], vitesse: 4 });
    this.game.secouer(0.3, 0.3);
    this.hero.modele.ombre.visible = false;
  }

  film(dt) {
    const N = this.ninja, o = N.objet, h = this.hero, t = this.t, avant = t - dt, moment = (x) => avant < x && t >= x;
    let vol = 0, lance = 0;
    if (this.phase === 'fenetre') {
      const k = Math.min(1, Math.max(0, (t - 0.7) / 0.9));
      o.visible = k > 0; o.position.set(melange(13, 10.2, k), melange(3.4, 0, k * k) + Math.sin(k * Math.PI) * 0.5, melange(MUR - 11, DEVANT, k)); o.rotation.y = melange(-0.75, -1.2, k);
      N.ombre.visible = k === 1;
      vol = k < 1 ? 1 - entre(0.8, 1, k) : 0;
      if (!this.casse && o.visible && o.position.z > MUR - 1) this.casserFenetre();
      if (moment(1.6)) { this.audio.sfx('atterrit'); this.fx.jet(o.position, { n: 12, forme: 'poussiere', couleurs: [0xcfd6ee, 0xffffff], vitesse: 2.5, haut: 0.4, gravite: 1, vie: 0.5, taille: 1.4 }); }
      if (moment(2.4)) this.hud.choix([{ texte: 'Continuer', coin: true, fn: () => { this.passer('poignard'); this.audio.sfx('clic'); } }]);
    } else if (this.phase === 'poignard') {
      const P = N.poignard; lance = Math.min(1, t / 0.75);
      if (moment(0.5)) { this.scene.attach(P); this.depart = P.position.clone(); this.audio.bruit({ duree: 0.25, volume: 0.3, filtre: 2600 }); }
      if (t >= 0.5) {
        const k = Math.min(1, (t - 0.5) / 0.5), r = Math.max(0, t - 1);
        // il tourne deux fois et demie, et c'est le manche qui touche Gobo ; puis il rebondit par terre
        if (k < 1) { P.position.set(melange(this.depart.x, h.pos.x + 0.55, k), melange(this.depart.y, 1.75, k) + Math.sin(k * Math.PI) * 0.5, melange(this.depart.z, h.pos.z, k)); P.rotation.set(0, 0, -Math.PI / 2 + k * Math.PI * 4); }
        else { const q = Math.min(1, r / 0.6); P.position.set(h.pos.x + 0.55 + q * 1.5, Math.max(0.08, 1.75 + 2.4 * q - 4.2 * q * q), h.pos.z + q * 1.3); P.rotation.set(Math.PI / 2 * q, 0, -Math.PI / 2 - q * Math.PI * 2); }
      }
      if (moment(1)) this.assommer();
      if (t > 1) {
        this.couche = entre(1.1, 1.65, t); h.direction = melange(1.35, 0.25, this.couche);
        h.objet.rotation.z = this.couche * Math.PI / 2;
        if (moment(1.65)) this.audio.sfx('atterrit');
      }
      if (moment(1.9)) { this.canards.visible = true; this.hud.etiquette('Gobo est assommé !', 'Il va se relever'); for (let i = 0; i < 3; i++) this.audio.bip({ type: 'square', f1: 700, f2: 420, duree: 0.12, volume: 0.12, retard: i * 0.22 }); }
      if (moment(3)) this.hud.choix([{ texte: 'Continuer', coin: true, fn: () => { this.passer('releve'); this.audio.sfx('clic'); } }]);
    } else if (this.phase === 'releve') {
      if (moment(0.3)) { this.canards.visible = false; this.hud.objectif(''); this.audio.sfx('pop'); this.fx.jet(this.canards.position, { n: 18, couleurs: [0xffd93d, 0xffffff], vitesse: 3 }); }
      this.couche = 1 - entre(0.4, 1, t); h.direction = melange(1.35, 0.25, this.couche); h.objet.rotation.z = this.couche * Math.PI / 2;
      if (moment(1)) { h.modele.ombre.visible = true; h.modele.etonne(false); this.audio.sfx('saut'); h.vel.y = 6; h.auSol = false; }
      if (moment(1.8)) { this.ajouterScore(5, h.pos.clone().setY(2.6)); this.gagner({ message: '', saut: false, delai: 0.5 }); }
    }
    N.anim(dt, { vol, lance });
    this.canards.position.set(h.pos.x - 1.3, 2.4, h.pos.z + 0.1); this.canards.rotation.set(0.25, -this.temps * 2.2, 0);
    this.devantFenetre();
  }

  // ------------------------------------------------------------ à chaque image
  update(dt) {
    const h = this.hero;
    this.t += dt;
    this.vitre.anim(dt);
    let porte = 1;                                       // 1 = ouverte
    switch (this.phase) {
      case 'bureau':
        if (this.enJeu) { this.contourner(); if (h.pos.z < MUR + 1.4 && Math.abs(h.pos.x - ASC.x) < 1.5) { this.entrer(); break; } }
        this.suivre(dt);
        break;
      case 'entre':
        if (this.marcher(DEDANS)) { this.passer('ferme'); h.direction = Math.PI + 0.25; this.audio.sfx('clic'); }
        if (h.pos.z < MUR + 0.6) this.dansCabine(); else this.suivre(dt);
        break;
      case 'ferme':
        porte = 1 - entre(0.2, 0.9, this.t);
        if (this.t > 1.1) this.demander();
        break;
      case 'choix': porte = 0; break;
      case 'annule':
        porte = entre(0, 0.6, this.t);
        if (this.t > 0.6 && this.marcher(MUR + 0.5)) this.ressortir();
        break;
      case 'monte': {
        porte = 0;
        const k = Math.min(1, this.t / MONTEE), bord = Math.min(1, k * 8, (1 - k) * 8);
        this.bas.visible = false; this.haut.visible = k > 0.99; this.ville.position.y = -k * 14;
        this.etage(k < 1 ? '↑ ' + Math.min(ETAGES, 1 + Math.floor(k * ETAGES)) : String(ETAGES));
        for (const m of this.raies) { m.visible = k < 1; m.position.y = 7.2 - ((k * 9 + m.userData.i / 3) % 1) * 7; m.material.opacity = 0.5 * bord; }
        this.dansCabine(bord);
        if (k === 1) { this.passer('sort'); this.audio.bip({ type: 'sine', f1: 1046, duree: 0.5, volume: 0.3 }); this.audio.bip({ type: 'sine', f1: 784, duree: 0.7, volume: 0.3, retard: 0.25 }); }
        break;
      }
      case 'sort':
        porte = entre(0.3, 1, this.t);
        if (this.t > 1) { const la = this.marcher(DEVANT); if (h.pos.z > MUR + 0.4) this.devantFenetre(); if (la) { this.passer('fenetre'); h.direction = 1.35; } }
        break;
      default:                                           // le film : l'ascenseur s'est refermé derrière lui
        porte = this.phase === 'fenetre' ? 1 - entre(0, 0.6, this.t) : 0;
        this.film(dt);
    }
    this.portes.forEach((m, i) => { m.position.x = ASC.x + (i ? 1 : -1) * (0.95 + 1.8 * porte); });
  }
}
