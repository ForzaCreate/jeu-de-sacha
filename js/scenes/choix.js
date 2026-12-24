import * as THREE from 'three';
import { MondeArcade } from '../levels/arcade.js';
import { mat, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { creerFeu, creerMonstre, neon } from '../models/arcade.js';

// Les deux jeux au choix (idée de Sacha). cle = l'info « cle » du niveau.
const JEUX = [
  { cle: 'monstres', titre: 'Buster monstre', couleur: 0xd0342f },
  { cle: 'feu', titre: 'Pas bouger', couleur: 0x1f9a56 },
];

// L'écran où on choisit son jeu. Gobo est redevenu Gobo. Un jeu déjà réussi disparaît : il ne reste que l'autre.
export class Choix extends MondeArcade {
  static musique = 'calme';

  creer() {
    const s = this.scene, reste = JEUX.filter((j) => !this.game.jeuxFaits.has(j.cle));
    this.creerMonde();
    this.cases = reste.map((j, i) => {
      const objet = new THREE.Group(), a = new Assemblage(), x = reste.length > 1 ? (i ? 4.9 : -4.9) : 3.4;
      a.ajouter(bloc(6.4, 5.4, 0.4, 0.15), mat(j.couleur, { roughness: 0.5 }), 0, 2.9, 0);
      a.ajouter(bloc(6.8, 5.8, 0.3, 0.15), neon(0xffffff), 0, 2.9, -0.12);
      a.ajouter(bloc(5.7, 3.6, 0.2, 0.1), mat(0x20124e), 0, 3.35, 0.18);
      objet.add(a.finir());
      const t = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2), new THREE.MeshBasicMaterial({ transparent: true, map: texCanvas(1024, 205, (g) => {
        g.font = '700 130px Fredoka, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#17103a'; g.fillStyle = '#fff'; g.strokeText(j.titre, 512, 148); g.fillText(j.titre, 512, 148);
      }) })); t.position.set(0, 0.95, 0.26); objet.add(t);
      let deco;
      if (j.cle === 'monstres') { deco = creerMonstre(); deco.objet.scale.setScalar(1.15); deco.objet.position.set(0, 1.75, 0.9); deco.objet.rotation.y = 0.25; }
      else { deco = creerFeu(); deco.objet.scale.setScalar(0.62); deco.objet.position.set(0, 1.35, 0.8); deco.allumer(0); }
      objet.add(deco.objet); objet.position.set(x, 0, -2); s.add(objet);
      return { ...j, objet, deco, boite: new THREE.Box3(new THREE.Vector3(x - 3.4, 0, -2.4), new THREE.Vector3(x + 3.4, 5.9, -1)) };
    });
    s.add(this.hero.objet);
    this.hero.placer(reste.length > 1 ? 0 : -3.2, 0, 1.6, 0);
    this.hero.objet.rotation.set(0, reste.length > 1 ? 0 : 0.5, 0);
    this.placerCamera(new THREE.Vector3(0, 3.6, 11.2), new THREE.Vector3(0, 2.75, 0));
    this.t = 0; this.rayon = new THREE.Raycaster();
  }

  // Quelle case est sous la souris ?
  viser() { this.rayon.setFromCamera(this.game.input.mouse, this.camera); return this.cases.find((c) => this.rayon.ray.intersectsBox(c.boite)); }

  update(dt) {
    this.t += dt;
    this.hero.modele.anim(dt, {});
    const sous = this.game.etat === 'choix' ? this.viser() : null;
    document.getElementById('jeu').style.cursor = sous ? 'pointer' : '';
    for (const c of this.cases) {
      c.objet.scale.setScalar(c.objet.scale.x + ((c === sous ? 1.06 : 1) - c.objet.scale.x) * Math.min(1, dt * 12));
      if (c.cle === 'monstres') c.deco.anim(dt); else { const q = this.t % 6; c.deco.allumer(q < 3 ? 2 : q < 4 ? 1 : 0); }
    }
  }

  detruire() { document.getElementById('jeu').style.cursor = ''; super.detruire(); }
}
