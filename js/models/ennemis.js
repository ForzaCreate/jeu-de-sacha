import * as THREE from 'three';
import { basic, mat, ombre, perso, texCanvas } from '../engine/materials.js';
import { bloc, compacter } from '../engine/formes.js';
import { GEOS as G, groupe, piece } from './personnages.js';
import { creerArc, creerPoignard, creerShuriken } from './objets.js';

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

// Le gros ogre vert de Sacha : deux dents qui sortent, de grandes oreilles et une batte à épines.
export function creerOgre() {
  const objet = new THREE.Group(), corps = groupe(objet), T = [NOIR, 0.04], noir = basic(NOIR);
  const v = perso(0x5fae3a, { roughness: 0.55 }), v2 = perso(0x4a8f2c, { roughness: 0.55 }), bois = mat(0x8a5a30, { tex: 'bois', relief: 1.3 }), acier = mat(0xd5dbea, { metalness: 0.8, roughness: 0.22 });
  piece(corps, G.sphere, v, [0, 2.35, 0], [1.35, 1.45, 1.15], droit, T);
  piece(corps, G.sphere, perso(0x86cc5c), [0, 2.2, 0.42], [0.95, 1.05, 0.85]);
  piece(corps, G.cyl, perso(0x6b4427), [0, 1.2, 0], [1.16, 0.75, 1.0], droit, T);
  for (const k of [-1, 1]) {
    piece(objet, G.capsule, v2, [k * 0.6, 0.6, 0], [0.38, 0.4, 0.4], droit, T);
    piece(objet, G.sphere, v2, [k * 0.62, 0.18, 0.22], [0.46, 0.24, 0.62], droit, T);
  }
  const tete = groupe(corps, 0, 4.15, 0.25);
  piece(tete, G.sphere, v, [0, 0, 0], [0.98, 0.86, 0.86], droit, T);
  piece(tete, G.sphere, v, [0, -0.42, 0.32], [0.86, 0.42, 0.62], droit, T);
  const ouverts = groupe(tete), croix = groupe(tete); croix.visible = false;
  for (const k of [-1, 1]) {
    piece(tete, G.cone, v, [k * 1.35, 0.22, -0.1], [0.36, 1.15, 0.18], [0, 0, k * -1.25], T);
    piece(tete, G.cone, perso(0xd98a8a), [k * 1.27, 0.2, 0.02], [0.2, 0.8, 0.14], [0, 0, k * -1.25]);
    piece(ouverts, G.sphere, basic(0xffffff), [k * 0.34, 0.18, 0.74], [0.2, 0.2, 0.12]);
    piece(ouverts, G.sphere, noir, [k * 0.31, 0.15, 0.86], [0.085, 0.1, 0.05]);
    piece(ouverts, G.capsule, perso(0x2c5a18), [k * 0.36, 0.42, 0.76], [0.055, 0.2, 0.06], [0, 0, Math.PI / 2 + k * 0.4]);
    for (const q of [-1, 1]) piece(croix, G.boite, noir, [k * 0.34, 0.2, 0.86], [0.44, 0.1, 0.06], [0, k * 0.3, q * 0.8]);
    piece(tete, G.cone, perso(0xfff6dc), [k * 0.4, -0.18, 0.9], [0.13, 0.52, 0.13], [-0.1, 0, k * -0.08], [NOIR, 0.02]);
  }
  piece(tete, G.sphere, v2, [0, -0.04, 0.9], [0.2, 0.15, 0.16], droit, [NOIR, 0.02]);
  piece(tete, G.capsule, basic(0x3a1010), [0, -0.42, 0.9], [0.05, 0.6, 0.05], [0, 0, Math.PI / 2]);
  piece(corps, G.capsule, v, [-1.5, 2.4, 0.3], [0.34, 0.62, 0.36], [-0.4, 0, -0.45], T);
  piece(corps, G.sphere, v, [-1.85, 1.6, 0.7], 0.4, droit, T);
  // Le bras à la batte tourne autour de l'épaule
  const bras = groupe(corps, 1.35, 3.0, 0.15);
  piece(bras, G.capsule, v, [0, 0.55, 0], [0.33, 0.6, 0.35], droit, T);
  piece(bras, G.sphere, v, [0, 1.3, 0], 0.42, droit, T);
  piece(bras, new THREE.CylinderGeometry(0.42, 0.16, 2.4, 24), bois, [0, 2.5, 0], 1, droit, [NOIR, 0.03]);
  piece(bras, G.sphere, bois, [0, 3.7, 0], [0.42, 0.22, 0.42]);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, y = 2.45 + (i % 4) * 0.38, q = 0.26 + (y - 2.4) * 0.1; piece(bras, G.cone, acier, [Math.cos(a) * (q + 0.12), y, Math.sin(a) * (q + 0.12)], [0.08, 0.34, 0.08], [Math.sin(a) * Math.PI / 2, 0, -Math.cos(a) * Math.PI / 2]); }
  compacter(objet);
  const sh = ombre(1.7); objet.add(sh);
  let t = 0, choc = 0;
  return {
    objet, ombre: sh,
    ko(oui) { ouverts.visible = !oui; croix.visible = oui; sh.visible = !oui; },
    touche() { choc = 1; },
    // batte : 0 = au repos, -1 = levée en arrière (attention !), 1 = tapée par terre
    anim(dt, { batte = 0, accroupi = 0 } = {}) {
      t += dt; choc = Math.max(0, choc - dt * 6);
      bras.rotation.set(batte > 0 ? 0.15 + batte * 2.15 : 0.15 + batte * 0.75, 0, -0.3 * (1 - Math.max(0, batte)));
      corps.rotation.x = Math.max(0, batte) * 0.28 + Math.min(0, batte) * 0.12 - choc * 0.1;
      const s = 1 + Math.sin(t * 2.2) * 0.012 - accroupi * 0.18 - choc * 0.05;
      corps.scale.set(2 - s, s, 2 - s);
      tete.rotation.z = Math.sin(t * 1.4) * 0.04 + Math.sin(choc * 20) * 0.08 * choc;
    },
  };
}

// Le ninja rouge de Sacha : un bandeau sur la tête, un poignard, et un sac pour l'argent.
export function creerNinja() {
  const objet = new THREE.Group(), corps = groupe(objet);
  const rouge = perso(0xd3202f, { roughness: 0.6 }), sombre = perso(0x9c1220), nuit = perso(0x1c1830), peau = perso(0xf3c9a0), noir = basic(NOIR), acier = mat(0xd5dbea, { metalness: 0.8, roughness: 0.22 });
  piece(corps, G.capsule, rouge, [0, 0.95, 0], [0.36, 0.36, 0.28], droit, trait);
  piece(corps, G.cyl, nuit, [0, 0.72, 0], [0.38, 0.13, 0.31], droit, trait);
  piece(corps, bloc(0.16, 0.46, 0.05, 0.02), nuit, [0.1, 0.86, 0.29], 1, [0, 0, 0.5]);
  piece(corps, bloc(0.16, 0.7, 0.05, 0.02), sombre, [-0.05, 1.08, 0.26], 1, [-0.12, 0, 0.55]);
  const tete = groupe(corps, 0, 1.78, 0.02);
  piece(tete, G.sphere, rouge, [0, 0, 0], [0.5, 0.47, 0.47], droit, trait);
  piece(tete, G.sphere, peau, [0, 0.03, 0.09], [0.4, 0.15, 0.4]);
  piece(tete, G.cyl, nuit, [0, 0.21, 0], [0.475, 0.13, 0.45], droit, trait);
  piece(tete, bloc(0.26, 0.13, 0.04, 0.02), acier, [0, 0.22, 0.44], 1, [-0.1, 0, 0]);
  for (const [a, l] of [[0.5, 0.55], [0.95, 0.45]]) piece(tete, bloc(l, 0.12, 0.03, 0.01), nuit, [-0.42 - l * 0.4 * Math.cos(a), 0.2 - l * 0.45 * Math.sin(a), -0.3], 1, [0, 0.5, a], trait);
  const ouverts = groupe(tete), croix = groupe(tete); croix.visible = false;
  for (const k of [-1, 1]) {
    piece(ouverts, G.sphereBas, basic(0xffffff), [k * 0.16, 0.03, 0.44], [0.1, 0.085, 0.06]);
    piece(ouverts, G.sphereBas, noir, [k * 0.14, 0.03, 0.49], [0.045, 0.06, 0.03]);
    piece(ouverts, G.capsule, noir, [k * 0.17, 0.115, 0.47], [0.022, 0.09, 0.03], [0, 0, Math.PI / 2 + k * 0.35]);
    for (const q of [-1, 1]) piece(croix, G.boite, noir, [k * 0.16, 0.03, 0.49], [0.2, 0.045, 0.03], [0, k * 0.25, q * 0.8]);
  }
  const bras = [-1, 1].map((k) => {
    const b = groupe(corps, k * 0.36, 1.25, 0);
    piece(b, G.capsule, rouge, [0, -0.27, 0], [0.12, 0.3, 0.12], droit, trait);
    piece(b, G.cyl, nuit, [0, -0.42, 0], [0.125, 0.12, 0.125]);
    piece(b, G.sphere, peau, [0, -0.6, 0], 0.13, droit, trait);
    return b;
  });
  const jambes = [-1, 1].map((k) => {
    const j = groupe(corps, k * 0.17, 0.62, 0);
    piece(j, G.capsule, rouge, [0, -0.28, 0], [0.15, 0.24, 0.15], droit, trait);
    piece(j, G.sphere, nuit, [0, -0.54, 0.07], [0.16, 0.1, 0.24], droit, trait);
    return j;
  });
  const sac = groupe(corps, 0.42, 0.98, -0.42), toile = perso(0xb98a55, { roughness: 0.9 });
  piece(sac, G.sphere, toile, [0, 0, 0], [0.5, 0.56, 0.46], droit, trait);
  piece(sac, G.cone, toile, [0, 0.6, 0], [0.3, 0.42, 0.28], [Math.PI, 0, 0], trait);
  piece(sac, G.toreO, perso(0x6b4427), [0, 0.5, 0], 0.17, [Math.PI / 2, 0, 0]);
  compacter(objet);
  const euro = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ transparent: true, map: texCanvas(128, 128, (x) => { x.fillStyle = '#5a3416'; x.font = '900 110px sans-serif'; x.textAlign = 'center'; x.fillText('€', 64, 104); }) }));
  euro.position.set(0.2, 0, 0.47); euro.rotation.y = 0.35; sac.add(euro);
  const poignard = creerPoignard(); poignard.position.set(0, -0.62, 0.06); poignard.rotation.x = 1.5; bras[0].add(poignard);
  const shuriken = creerShuriken(0.8); shuriken.position.set(0, -0.78, 0.12); shuriken.visible = false; bras[0].add(shuriken);
  const sh = ombre(0.55); objet.add(sh);
  objet.scale.setScalar(1.15);
  let t = 0, choc = 0;
  return {
    objet, ombre: sh, sac, poignard, shuriken, hauteur: 2.6,
    ko(oui) { ouverts.visible = !oui; croix.visible = oui; },
    touche() { choc = 1; },
    // vol : 0 à 1, les pieds en avant (il casse la fenêtre). lance : 0 à 1, le bras part en arrière puis en avant. saute : 0 à 1.
    anim(dt, { vol = 0, lance = 0, saute = 0 } = {}) {
      t += dt; choc = Math.max(0, choc - dt * 4);
      const arme = lance < 0.6 ? lance / 0.6 : 1 - (lance - 0.6) / 0.4;           // le bras se lève…
      bras[0].rotation.set(-2.7 * arme * (1 - vol), 0, -0.45 - vol * 2 - saute * 0.7);
      bras[1].rotation.set(0, 0, 0.45 + vol + saute * 0.7);
      jambes[0].rotation.x = -1.2 * vol + saute * 0.5; jambes[1].rotation.x = -1.65 * vol - saute * 0.6;
      corps.rotation.x = -0.5 * vol - (lance > 0 && lance < 0.6 ? 0.12 * arme : 0) - choc * 0.3;
      corps.position.y = Math.sin(t * 3) * 0.015;
      corps.scale.y = 1 + Math.sin(t * 3) * 0.012 - choc * 0.12;
      tete.rotation.z = Math.sin(choc * 18) * 0.15 * choc;
    },
  };
}

// Les 3 canards qui tournent au-dessus de la tête quand on est assommé.
export function creerCanards() {
  const objet = new THREE.Group(), jaune = perso(0xffd93d), noir = basic(NOIR), fin = [NOIR, 0.012];
  const rond = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.035, 10, 60).rotateX(Math.PI / 2), basic(0xffffff)); objet.add(rond);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, c = groupe(objet, Math.cos(a) * 1.15, 0.1, Math.sin(a) * 1.15);
    c.rotation.y = -a; c.scale.setScalar(1.35);                                   // il regarde là où il va
    piece(c, G.sphere, jaune, [0, 0, 0], [0.2, 0.16, 0.26], droit, fin);
    piece(c, G.sphere, jaune, [0, 0.2, 0.14], 0.14, droit, fin);
    piece(c, G.sphere, perso(0xff8a2a), [0, 0.18, 0.3], [0.08, 0.035, 0.09]);
    piece(c, G.cone, jaune, [0, 0.07, -0.26], [0.08, 0.2, 0.05], [-1.1, 0, 0]);
    for (const k of [-1, 1]) piece(c, G.sphereBas, noir, [k * 0.07, 0.24, 0.25], 0.025);
  }
  compacter(objet);
  return objet;
}
