import * as THREE from 'three';
import { basic, mat, ombre, perso } from '../engine/materials.js';
import { compacter } from '../engine/formes.js';
import { GEOS as G, groupe, piece } from './personnages.js';
import { creerArc } from './objets.js';

// Les ennemis de la suite de l'aventure.
const NOIR = 0x17121c, trait = [NOIR, 0.02], droit = [0, 0, 0];

// L'archer de la tourelle. ko(true) = ses yeux deviennent des croix.
export function creerArcher() {
  const objet = new THREE.Group(), corps = groupe(objet), vert = perso(0x2f7d3f), manche = perso(0x3f8a4a), peau = perso(0xf3c9a0), noir = basic(NOIR);
  piece(corps, G.capsule, perso(0x6b4a2e), [0, 0.62, 0], [0.26, 0.3, 0.22], droit, trait);
  for (const k of [-1, 1]) {
    piece(corps, G.capsule, perso(0x43301f), [k * 0.13, 0.16, 0], [0.09, 0.13, 0.1], droit, trait);
    piece(corps, G.capsule, manche, [k * 0.34, 0.75, 0.1], [0.08, 0.16, 0.08], [-0.7, 0, k * 0.5], trait);
  }
  piece(corps, G.sphere, peau, [0, 1.35, 0.04], [0.4, 0.37, 0.38], droit, trait);
  piece(corps, G.cone, vert, [0, 1.8, -0.06], [0.46, 0.8, 0.46], [-0.12, 0, 0], trait);
  piece(corps, new THREE.TorusGeometry(0.42, 0.07, 10, 32), vert, [0, 1.46, 0], 1, [Math.PI / 2 - 0.15, 0, 0], trait);
  const ouverts = groupe(corps), croix = groupe(corps); croix.visible = false;
  for (const k of [-1, 1]) {
    piece(ouverts, G.sphereBas, basic(0xffffff), [k * 0.15, 1.33, 0.36], [0.09, 0.11, 0.06]);
    piece(ouverts, G.sphereBas, noir, [k * 0.15, 1.32, 0.42], [0.045, 0.06, 0.03]);
    for (const q of [-1, 1]) piece(croix, G.boite, noir, [k * 0.15, 1.33, 0.43], [0.2, 0.045, 0.03], [0, k * 0.25, q * 0.8]);
  }
  const bouche = (parent, rz) => piece(parent, new THREE.TorusGeometry(0.08, 0.018, 8, 20, Math.PI), noir, [0, 1.14, 0.4], 1, [0.2, 0, rz]);
  bouche(ouverts, Math.PI); bouche(croix, 0);
  compacter(objet);
  const arc = creerArc(0.8); arc.position.set(-0.5, 0.95, 0.5); arc.rotation.y = -Math.PI / 2; corps.add(arc);
  const sh = ombre(0.5); objet.add(sh);
  let t = 0;
  return {
    objet, arc, ombre: sh, hauteur: 2.2,
    ko(oui) { ouverts.visible = !oui; croix.visible = oui; arc.visible = !oui; },
    // tend = 0 à 1 : il se penche en arrière quand il tend son arc
    anim(dt, { tend = 0, marche = false } = {}) {
      t += dt;
      corps.rotation.x = -tend * 0.16;
      corps.position.y = marche ? Math.abs(Math.sin(t * 9)) * 0.08 : Math.sin(t * 2.4) * 0.015;
      corps.rotation.z = marche ? Math.sin(t * 9) * 0.05 : 0;
    },
  };
}
