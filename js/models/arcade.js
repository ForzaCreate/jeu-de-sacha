import * as THREE from 'three';
import { basic, mat, perso, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc, compacter } from '../engine/formes.js';
import { halo } from './decor.js';
import { GEOS as G, groupe, piece } from './personnages.js';

// La salle d'arcade et le monde dans l'écran.
export const neon = (couleur) => basic(couleur, { lueur: 1.5 });
const NOIR = 0x17121c;

// Une borne d'arcade. dessin(x) peint son écran (512 × 400), titre = une ou plusieurs lignes sur l'enseigne.
export function creerBorne(couleur, dessin, ...titre) {
  const objet = new THREE.Group(), a = new Assemblage(), coque = mat(couleur, { roughness: 0.45 }), noir = mat(0x1b1836, { roughness: 0.6 });
  const p = new THREE.Shape();
  [[-0.9, 0], [0.75, 0], [0.75, 1.35], [1.05, 1.55], [1.0, 1.75], [0.35, 1.95], [0.1, 3.3], [0.55, 3.5], [0.55, 4.1], [-0.9, 4.1]].forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x, y));
  p.closePath();
  const cote = new THREE.ExtrudeGeometry(p, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }).rotateY(-Math.PI / 2);
  a.ajouter(cote.clone(), coque, -0.98, 0, 0); a.ajouter(cote, coque, 1.12, 0, 0);
  a.ajouter(bloc(2, 1.45, 1.5, 0.03), noir, 0, 0.72, -0.08);
  a.ajouter(bloc(2, 0.1, 0.75, 0.02), noir, 0, 1.72, 0.66, { rx: 0.28 });
  a.ajouter(bloc(2, 2.3, 0.5, 0.03), noir, 0, 2.9, -0.5);
  a.ajouter(bloc(2, 0.12, 1.4, 0.03), noir, 0, 3.42, -0.15);
  a.ajouter(bloc(2, 0.1, 1.4, 0.03), coque, 0, 4.1, -0.17);
  a.ajouter(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 12), mat(0xd5dbea, { metalness: 0.7, roughness: 0.3 }), -0.5, 1.92, 0.72);
  a.ajouter(new THREE.SphereGeometry(0.12, 20, 14), mat(0xff3b46, { roughness: 0.25 }), -0.5, 2.12, 0.72);
  for (const [x, c] of [[0.15, 0xffd23a], [0.45, 0x3ad86a], [0.75, 0x3ab0ff]]) a.ajouter(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 20), mat(c, { roughness: 0.3, emissive: c, emissiveIntensity: 0.4 }), x, 1.8, 0.72, { rx: 0.28 });
  objet.add(a.finir());
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.42), new THREE.MeshBasicMaterial({ map: texCanvas(512, 400, dessin) }));
  ecran.position.set(0, 2.66, 0.24); ecran.rotation.x = -0.18; objet.add(ecran);
  const enseigne = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.52), new THREE.MeshBasicMaterial({ map: texCanvas(1024, 280, (x) => {
    const n = titre.length; x.scale(2, 2);
    x.fillStyle = '#ffe14d'; x.fillRect(0, 0, 512, 140); x.fillStyle = '#4a1a8a'; x.font = `700 ${[88, 42, 37][n - 1]}px Fredoka, sans-serif`; x.textAlign = 'center';
    titre.forEach((l, i) => x.fillText(l, 256, [102, 58 + i * 52, 42 + i * 43][n - 1]));
  }) }));
  enseigne.position.set(0, 3.8, 0.6); objet.add(enseigne);
  return { objet, ecran };
}

// Un feu tricolore. allumer(0 = rouge, 1 = orange, 2 = vert)
export function creerFeu() {
  const objet = new THREE.Group(), a = new Assemblage(), noir = mat(0x23263a, { roughness: 0.5 }), visiere = mat(0x23263a, { side: THREE.DoubleSide });
  a.ajouter(new THREE.CylinderGeometry(0.13, 0.16, 3.2, 20), noir, 0, 1.6, 0);
  a.ajouter(new THREE.CylinderGeometry(0.5, 0.6, 0.25, 28), noir, 0, 0.12, 0);
  a.ajouter(bloc(1.3, 3.3, 0.7, 0.12), noir, 0, 4.7, 0);
  for (const y of [5.7, 4.7, 3.7]) a.ajouter(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 28, 1, true, Math.PI / 2, Math.PI), visiere, 0, y, 0.5, { rx: Math.PI / 2 });
  objet.add(a.finir());
  const lampes = [[0xff2f3a, 5.7], [0xffa02a, 4.7], [0x37e06a, 3.7]].map(([c, y]) => {
    const eteinte = mat(new THREE.Color(c).multiplyScalar(0.22).getHex(), { roughness: 0.4 }), allumee = basic(c, { lueur: 1.25 });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.41, 28, 18), eteinte); m.position.set(0, y, 0.24); objet.add(m);
    const h = halo(c, 3.4, 0, y, 0.9, 0.75); h.visible = false; objet.add(h);
    return (oui) => { m.material = oui ? allumee : eteinte; h.visible = oui; };
  });
  return { objet, allumer(n) { lampes.forEach((l, i) => l(i === n)); } };
}

// Un monstre aux bras de pierre, avec une tête qui fait peur.
const roc = new THREE.DodecahedronGeometry(1, 0); roc.userData.partage = true;
export function creerMonstre(couleur = 0x5a3a86) {
  const objet = new THREE.Group(), corps = groupe(objet), trait = [NOIR, 0.02], droit = [0, 0, 0], noir = basic(NOIR);
  const peau = perso(couleur, { roughness: 0.75 }), ombre = perso(new THREE.Color(couleur).multiplyScalar(0.6).getHex()), os = perso(0xf4ecd0);
  const pierre = [mat(0x8d8f9c, { roughness: 0.95, flatShading: true }), mat(0x6d6f80, { roughness: 0.95, flatShading: true })];
  piece(corps, G.sphere, peau, [0, 1.35, 0], [0.85, 1.05, 0.72], droit, trait);
  piece(corps, G.sphere, ombre, [0, 1.0, 0.3], [0.55, 0.55, 0.5]);
  piece(corps, G.sphere, noir, [0, 1.42, 0.56], [0.52, 0.3, 0.24]);
  for (let i = 0; i < 6; i++) {
    const x = -0.38 + i * 0.152, c = Math.abs(x);
    piece(corps, G.cone, os, [x, 1.6 - c * 0.15, 0.73 - c * 0.25], [0.075, 0.2, 0.06], [Math.PI, 0, 0]);
    piece(corps, G.cone, os, [x, 1.24 + c * 0.15, 0.75 - c * 0.25], [0.065, 0.16, 0.05]);
  }
  const bras = [-1, 1].map((k) => {
    piece(corps, G.sphereBas, neon(0xffd21f), [k * 0.32, 1.95, 0.5], [0.2, 0.17, 0.13]);
    piece(corps, G.sphereBas, noir, [k * 0.29, 1.94, 0.62], [0.05, 0.13, 0.04]);
    piece(corps, G.capsule, ombre, [k * 0.33, 2.14, 0.54], [0.09, 0.16, 0.1], [0, 0, Math.PI / 2 + k * 0.5], trait);
    piece(corps, G.cone, os, [k * 0.55, 2.4, 0], [0.15, 0.6, 0.15], [0, 0, -k * 0.45], trait);
    piece(corps, G.sphere, ombre, [k * 0.4, 0.2, 0.12], [0.32, 0.24, 0.42], droit, trait);
    const b = groupe(corps, k * 0.85, 1.75, 0.1); b.rotation.set(-0.55, 0, k * 0.4);
    [[0, 0.42, 0], [-0.55, 0.34, 1], [-1.05, 0.55, 0]].forEach(([y, r, m], i) => piece(b, roc, pierre[m], [0, y, 0], r, [i, i * 2, k], trait));
    return b;
  });
  compacter(objet);
  let t = Math.random() * 6;
  return {
    objet,
    // leve : 0 = bras baissés, 1 = bras levés (il saute)
    anim(dt, { leve = 0 } = {}) {
      t += dt;
      bras.forEach((b, i) => { b.rotation.x = -0.55 - leve * 1.3 + Math.sin(t * 5 + i * Math.PI) * 0.3 * (1 - leve); });
      corps.position.y = Math.abs(Math.sin(t * 5)) * 0.1 * (1 - leve); corps.rotation.z = Math.sin(t * 5) * 0.06 * (1 - leve);
    },
  };
}
