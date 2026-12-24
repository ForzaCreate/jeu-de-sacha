import * as THREE from 'three';
import { mat, perso, basic, mesh, ombre, texCanvas } from '../engine/materials.js';
import { bloc, tour, tube, sculpter, peindre, compacter } from '../engine/formes.js';

// Formes partagées par tous les personnages (créées une seule fois).
const G = {
  sphere: new THREE.SphereGeometry(1, 32, 22),
  sphereBas: new THREE.SphereGeometry(1, 14, 10),
  cone: new THREE.ConeGeometry(1, 1, 20),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 28),
  boite: new THREE.BoxGeometry(1, 1, 1),
  capsule: new THREE.CapsuleGeometry(1, 1, 8, 18),
  tore: new THREE.TorusGeometry(1, 0.2, 10, 22, Math.PI),
  toreO: new THREE.TorusGeometry(1, 0.3, 10, 26),
};
for (const g of Object.values(G)) g.userData.partage = true;

const formes = new Map();
// Une forme longue à calculer n'est fabriquée qu'une fois, puis réutilisée.
function forme(nom, fabrique) {
  if (!formes.has(nom)) { const g = fabrique(); g.userData.partage = true; formes.set(nom, g); }
  return formes.get(nom);
}

// Place une pièce : taille (nombre ou [x,y,z]), rotation, trait de contour.
export function piece(parent, geo, materiau, [x, y, z], s = 1, [rx, ry, rz] = [0, 0, 0], trait = null) {
  const m = mesh(geo, materiau, x, y, z, parent);
  if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s);
  m.rotation.set(rx, ry, rz);
  if (trait) m.userData.trait = trait;
  return m;
}
export function groupe(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

// ---------------------------------------------------------------- OUTILS DESSIN ANIMÉ
// Forme de goutte / flamme (ronde en bas, pointue en haut), comme Gobo et les cheveux de Giga.
// courbe = de combien la pointe penche sur le côté.
function goutte(rayon, hauteur, pointu = 1.5, courbe = 0, segments = 40, n = 40) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI;
    pts.push(new THREE.Vector2(Math.sin(t) * Math.pow(Math.sin(t / 2), pointu) * rayon, hauteur - (Math.cos(t) * -0.5 + 0.5) * hauteur));
  }
  const g = new THREE.LatheGeometry(pts.reverse(), segments);
  return sculpter(g, (v) => { const k = v.y / hauteur; v.x += courbe * k * k * k; });
}

// ---------------------------------------------------------------- GOBO
// Le héros : une petite flamme jaune avec de grands pics, comme le Gobo du jeu de Sacha.
const TAILLE_GOBO = 1.35;
const JAUNE = new THREE.Color(0xffd24a), OR = new THREE.Color(0xffb422), ORANGE = new THREE.Color(0xff7a14);
export function creerGobo() {
  // dégradé de flamme : doré en bas, jaune vif au milieu, orange à la pointe
  const flamme = (h) => (v, c) => {
    const k = THREE.MathUtils.clamp(v.y / h, 0, 1);
    c.copy(OR).lerp(JAUNE, THREE.MathUtils.smoothstep(k, 0, 0.35)).lerp(ORANGE, THREE.MathUtils.smoothstep(k, 0.5, 1) * 0.85);
  };
  const geoCorps = forme('gobo', () => peindre(goutte(0.58, 1.75, 1.6, -0.32), flamme(1.75)));
  const geoPic = forme('gobo-pic', () => peindre(goutte(0.16, 0.6, 1.8, -0.12, 20, 20), flamme(0.6)));
  const racine = new THREE.Group();
  const modele = groupe(racine);        // Gobo un peu plus grand que nature
  modele.scale.setScalar(TAILLE_GOBO);
  const corps = groupe(modele);         // ce groupe rebondit / s'écrase
  const peau = perso(0xffffff, { vertexColors: true, roughness: 0.42, emissive: 0x3a1c00, emissiveIntensity: 0.5 });
  const brun = 0x5a3510, trait = [brun, 0.017];

  // Le corps en forme de flamme, avec la grande pointe qui part en haut
  piece(corps, geoCorps, peau, [0, 0.12, 0], [1, 1, 0.85], [0, 0, 0], trait);
  // Les petits pics sur le côté de la flamme
  for (const [x, y, rz, s] of [[-0.38, 0.95, 0.6, 1], [-0.26, 1.25, 0.35, 0.85], [0.3, 1.05, -0.3, 0.75]]) {
    piece(corps, geoPic, peau, [x, y, -0.05], s, [0, 0, rz], trait);
  }

  // Yeux plats, collés sur le corps (comme sur le dessin), légèrement tournés vers les côtés
  const yeux = groupe(corps, 0, 0.62, 0);
  const blanc = perso(0xffffff, { roughness: 0.18 }), iris = perso(0x6b3a14, { roughness: 0.15 }), noir = basic(0x1c0d04), eclat = basic(0xffffff);
  for (const sx of [-1, 1]) {
    const o = groupe(yeux, sx * 0.18, 0, 0.3); o.rotation.y = sx * 0.5;
    piece(o, G.sphere, blanc, [0, 0, 0], [0.13, 0.13, 0.045], [0, 0, 0], [brun, 0.009]);
    piece(o, G.sphere, iris, [0, 0, 0.03], [0.082, 0.082, 0.025]);
    piece(o, G.sphere, noir, [0, 0, 0.041], [0.05, 0.05, 0.018]);
    piece(o, G.sphereBas, eclat, [0.028, 0.034, 0.055], [0.021, 0.021, 0.008]);
    piece(o, G.sphereBas, eclat, [-0.025, -0.03, 0.054], [0.01, 0.01, 0.005]);
  }

  // Bouche : petit sourire en coin (a/b) ou « O » étonné (costume c de Sacha)
  // (posée juste sur la surface du corps, et aplatie pour ne pas dépasser)
  const sourire = groupe(corps), boucheO = groupe(corps); boucheO.visible = false;
  piece(sourire, G.tore, basic(brun), [0.06, 0.45, 0.325], [0.07, 0.07, 0.03], [0, 0.15, Math.PI + 0.3]);
  piece(boucheO, G.sphere, basic(0x3a1206), [0, 0.44, 0.322], [0.052, 0.06, 0.02]);
  piece(boucheO, G.toreO, basic(brun), [0, 0.44, 0.33], [0.05, 0.058, 0.03]);

  // Bras en forme de feuille
  const geoBras = forme('gobo-bras', () => peindre(sculpter(new THREE.SphereGeometry(1, 24, 16), (v) => { v.y *= 1 - 0.35 * v.x * v.x; }), (v, c) => c.copy(OR).lerp(JAUNE, 0.6)));
  const brasG = groupe(corps, -0.5, 0.48, 0.05), brasD = groupe(corps, 0.5, 0.48, 0.05);
  for (const [b, sens] of [[brasG, -1], [brasD, 1]]) piece(b, geoBras, peau, [sens * 0.12, -0.04, 0], [0.17, 0.08, 0.08], [0, 0, sens * -0.5], trait);

  // Petites jambes, avec des pieds bien ronds
  const geoPied = forme('gobo-pied', () => peindre(new THREE.SphereGeometry(1, 20, 14), (v, c) => c.copy(OR).lerp(ORANGE, 0.25)));
  const pieds = groupe(modele);         // les deux pieds, qui s'inclinent ensemble dans les pentes
  const piedG = groupe(pieds, -0.16, 0.1, 0.02), piedD = groupe(pieds, 0.16, 0.1, 0.02);
  for (const p of [piedG, piedD]) {
    piece(p, geoPied, peau, [0, 0.06, 0], [0.075, 0.12, 0.075], [0, 0, 0], trait);
    piece(p, geoPied, peau, [0, -0.03, 0.045], [0.095, 0.068, 0.135], [0, 0, 0], trait);
  }
  compacter(racine);
  const sh = ombre(0.55 * TAILLE_GOBO); racine.add(sh);

  let t = 0, clin = 2;
  return {
    objet: racine, ombre: sh, taille: TAILLE_GOBO,
    rayon: 0.5 * TAILLE_GOBO, hauteur: 1.5 * TAILLE_GOBO,
    etonne(oui) { sourire.visible = !oui; boucheO.visible = oui; yeux.scale.setScalar(oui ? 1.12 : 1); },
    // pente devant lui et sur le côté : ses pieds se posent à plat sur la colline, au lieu de rentrer dedans
    anim(dt, { vitesse = 0, enLair = false, vy = 0, pente = 0, devers = 0 } = {}) {
      t += dt * (6 + vitesse * 1.6);
      const doux = Math.min(1, dt * 14);
      pieds.rotation.x += (-Math.atan(pente) - pieds.rotation.x) * doux; pieds.rotation.z += (Math.atan(devers) - pieds.rotation.z) * doux;
      // Gobo cligne des yeux de temps en temps
      clin -= dt; if (clin < -0.13) clin = 1.8 + Math.random() * 3;
      yeux.scale.y = clin < 0 ? 0.12 : yeux.scale.x;
      const marche = Math.min(1, vitesse / 4);
      if (enLair) {
        const s = THREE.MathUtils.clamp(vy * 0.02, -0.15, 0.15);
        corps.scale.set(1 - s, 1 + s, 1 - s);
        corps.position.y = 0;
        piedG.rotation.x = -0.6; piedD.rotation.x = 0.4;
        brasG.rotation.z = -1.1; brasD.rotation.z = 1.1;
      } else {
        const rebond = Math.abs(Math.sin(t)) * 0.1 * marche;
        corps.position.y = rebond;
        corps.scale.set(1, 1 + Math.sin(t * 2) * 0.025, 1);
        corps.rotation.z = Math.sin(t * 0.5) * 0.04;
        corps.rotation.x = marche * 0.12;
        piedG.rotation.x = Math.sin(t) * 0.8 * marche;
        piedD.rotation.x = -Math.sin(t) * 0.8 * marche;
        piedG.position.y = 0.1 + Math.max(0, Math.sin(t)) * 0.08 * marche;
        piedD.position.y = 0.1 + Math.max(0, -Math.sin(t)) * 0.08 * marche;
        brasG.rotation.z = -0.2 + Math.sin(t) * 0.5 * marche;
        brasD.rotation.z = 0.2 + Math.sin(t) * 0.5 * marche;
      }
    },
  };
}

// ---------------------------------------------------------------- GIGA
// Giga : grands cheveux rouges en forme de flamme, visage clair qui sourit les yeux fermés,
// grandes oreilles pointues grises, et un tout petit corps rouge.
export function creerGiga() {
  // Des cheveux en mèches : des sillons qui s'enroulent vers la pointe
  const geoCheveux = forme('giga-cheveux', () => {
    const g = goutte(0.62, 1.55, 1.3, 0.12, 72, 44);
    sculpter(g, (v) => {
      const k = v.y / 1.55, a = Math.atan2(v.z, v.x);
      const s = 1 + Math.sin(a * 9 + k * 5) * 0.045 * Math.sin(Math.PI * Math.min(1, k * 1.15));
      v.x *= s; v.z *= s;
    });
    return peindre(g, (v, c) => {
      const k = v.y / 1.55, a = Math.atan2(v.z, v.x);
      c.set(0x9c1220).lerp(new THREE.Color(0xf0323c), THREE.MathUtils.smoothstep(k, 0.05, 0.75) * (0.72 + 0.28 * Math.sin(a * 9 + k * 5)));
    });
  });
  const geoOreille = forme('giga-oreille', () => sculpter(new THREE.ConeGeometry(1, 1, 24, 10), (v) => { const k = v.y + 0.5; v.x += k * k * 0.35; v.z += Math.cos(v.x * 1.4) * 0.35 - 0.3; }));
  const racine = new THREE.Group();
  const corps = groupe(racine);
  const rouge = perso(0xc81f2e, { roughness: 0.55 });
  const cheveu = perso(0xffffff, { vertexColors: true, roughness: 0.38 });
  const blanc = perso(0xf0eef2, { roughness: 0.5 });
  const gris = perso(0x9a9aa8), interieur = perso(0xc9a3ae);
  const noir = 0x1a1a1a, trait = [noir, 0.012];

  // Tout petit corps rouge avec un ventre blanc
  piece(corps, G.capsule, rouge, [0, 0.38, 0], [0.16, 0.12, 0.14], [0, 0, 0], trait);
  piece(corps, G.sphere, blanc, [0, 0.36, 0.11], [0.09, 0.1, 0.05]);
  const petitsBras = groupe(corps); // à part : on les cache quand elle attrape les barreaux de sa cage
  for (const sx of [-1, 1]) {
    piece(petitsBras, G.capsule, rouge, [sx * 0.2, 0.42, 0.02], [0.042, 0.07, 0.042], [0, 0, sx * 0.7], trait);
    piece(petitsBras, G.sphereBas, blanc, [sx * 0.28, 0.35, 0.03], 0.052, [0, 0, 0], trait);
  }
  const jambeG = groupe(corps, -0.07, 0.2, 0), jambeD = groupe(corps, 0.07, 0.2, 0);
  for (const j of [jambeG, jambeD]) {
    piece(j, G.capsule, rouge, [0, -0.07, 0], [0.052, 0.07, 0.052], [0, 0, 0], trait);
    piece(j, G.sphereBas, rouge, [0, -0.16, 0.025], [0.062, 0.042, 0.09], [0, 0, 0], trait);
  }

  // Tête
  const tete = groupe(corps, 0, 0.95, 0);
  piece(tete, G.sphere, blanc, [0, -0.04, 0.14], [0.44, 0.36, 0.36], [0, 0, 0], trait);
  // Cheveux : grande goutte rouge pointue vers le haut
  const cheveux = groupe(tete);
  piece(cheveux, geoCheveux, cheveu, [0, -0.3, -0.06], [1, 1, 0.92], [0, 0, 0], trait);
  // Frange et mèches sur les côtés
  const geoMeche = forme('giga-meche', () => peindre(goutte(0.3, 1, 1.2, 0.25, 20, 18), (v, c) => c.set(0xe02a36).lerp(new THREE.Color(0xb01624), v.y)));
  for (const [x, y, z, s, rz] of [[-0.3, 0.33, 0.3, 0.44, 1.95], [-0.08, 0.38, 0.38, 0.5, 2.35], [0.14, 0.4, 0.37, 0.4, 2.9]]) {
    piece(tete, geoMeche, cheveu, [x, y, z], [s * 0.8, s, s * 0.5], [0.25, 0, -rz], trait);
  }
  for (const sx of [-1, 1]) piece(tete, geoMeche, cheveu, [sx * 0.38, 0.12, 0.12], [0.36, 0.56, 0.36], [0, 0, Math.PI + sx * 0.12], trait);
  // Grandes oreilles pointues
  const oreilles = [];
  for (const sx of [-1, 1]) {
    const o = groupe(tete, sx * 0.62, 0.12, 0);
    piece(o, geoOreille, gris, [0, 0, 0], [sx * -0.15, 0.55, 0.06], [0, 0, 0], null);
    piece(o, geoOreille, interieur, [0, -0.03, 0.028], [sx * -0.09, 0.4, 0.04]);
    o.rotation.z = sx * -1.05;
    oreilles.push(o);
  }
  // Yeux fermés qui sourient + bouche
  const n = basic(noir);
  for (const sx of [-1, 1]) piece(tete, G.tore, n, [sx * 0.15, -0.01, 0.485], 0.062, [0, sx * 0.3, 0]);
  piece(tete, G.tore, n, [0, -0.15, 0.485], 0.08, [0.15, 0, Math.PI]);
  // Étoiles qui tournent quand elle est touchée
  const etourdie = groupe(tete); etourdie.visible = false;
  const geoEtoile = forme('etoile', etoile);
  for (let i = 0; i < 4; i++) piece(etourdie, geoEtoile, basic(0xffe14d, { lueur: 1.5 }), [Math.cos(i * 1.57) * 0.6, 0.45, Math.sin(i * 1.57) * 0.6], 0.12, [0, -i * 1.57 + 1.57, 0]);

  compacter(racine);
  const sh = ombre(0.45); racine.add(sh);
  let t = Math.random() * 10;
  let tEtourdie = 0;
  return {
    objet: racine, petitsBras, ombre: sh, rayon: 0.55, hauteur: 1.9, tete,
    touchee() { tEtourdie = 0.7; },
    anim(dt, { vitesse = 0, vole = false } = {}) {
      t += dt * 8;
      tEtourdie -= dt;
      etourdie.visible = tEtourdie > 0;
      etourdie.rotation.y += dt * 8;
      const k = Math.min(1, vitesse / 5);
      jambeG.rotation.x = Math.sin(t) * 0.8 * k;
      jambeD.rotation.x = -Math.sin(t) * 0.8 * k;
      corps.position.y = vole ? Math.sin(t * 0.5) * 0.1 : Math.abs(Math.sin(t)) * 0.08 * k;
      tete.rotation.z = Math.sin(t * 0.3) * 0.08;
      cheveux.rotation.z = Math.sin(t * 0.7) * 0.05;
      oreilles[0].rotation.z = 1.05 + Math.sin(t * 0.9) * 0.08;
      oreilles[1].rotation.z = -1.05 - Math.sin(t * 0.9) * 0.08;
    },
  };
}

// Petite étoile à cinq branches en relief
function etoile() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2 });
  g.translate(0, 0, -0.1);
  return g;
}

// ---------------------------------------------------------------- ZOMBIE
// Zombie dessiné d'après celui de Sacha : peau verte, gros yeux rouges,
// chemise grise déchirée, pantalon bleu, bras tendus en avant.
const matsZombie = (unique) => ({
  peau: perso(0x93c93c, { tex: 'peau', relief: 0.7, roughness: 0.6, unique }),
  peauFonce: perso(0x5f8f28, { tex: 'peau', relief: 0.7 }),
  chemise: perso(0xc4ccd4, { tex: 'tissu', relief: 0.8, roughness: 0.9 }),
  ourlet: perso(0x99a3ae, { tex: 'tissu', roughness: 0.9 }),
  pantalon: perso(0x3f74b8, { tex: 'tissu', relief: 1.2, roughness: 0.9 }),
  blanc: perso(0xfffdf0, { roughness: 0.2 }),
  dent: perso(0xf6ecc4, { roughness: 0.4 }),
  gueule: basic(0x3d0a14),
  oeil: perso(0xff2a1a, { roughness: 0.2, emissive: 0xff1500, emissiveIntensity: 0.55 }),
});

// Ourlet déchiré : une couronne de pointes de tissu
function dechirure(rayon, haut, n, graine) {
  const g = new THREE.CylinderGeometry(rayon, rayon * 1.04, haut, n * 2, 1, true), p = g.attributes.position;
  for (let i = 0; i <= n * 2; i++) { const b = n * 2 + 1 + i; p.setY(b, p.getY(b) + (i % 2 ? haut * (0.55 + 0.35 * Math.abs(Math.sin(i * graine))) : 0)); }
  g.computeVertexNormals();
  return g;
}

function oeilZombie(parent, m, x, y, z, r, taillePupille, ry) {
  const o = groupe(parent, x, y, z); o.rotation.y = ry;
  piece(o, G.sphere, m.peauFonce, [0, 0, -0.03], [r * 1.2, r * 1.2, r * 0.9]);
  piece(o, G.sphere, m.blanc, [0, 0, 0], r);
  const zp = 1.06 - taillePupille * 0.9; // la pupille dépasse juste un peu du blanc de l'œil
  piece(o, G.sphere, m.oeil, [0, 0, r * zp], r * taillePupille);
  piece(o, G.sphereBas, basic(0x140000), [0, 0, r * (zp + taillePupille * 0.75)], r * taillePupille * 0.42);
  piece(o, G.sphereBas, basic(0xffffff), [r * taillePupille * 0.35, r * taillePupille * 0.4, r * (zp + taillePupille * 0.82)], r * 0.1);
}

function mainZombie(parent, m, [x, y, z], s, sens) {
  const g = groupe(parent, x, y, z); g.scale.setScalar(s);
  piece(g, G.sphere, m.peau, [0, 0, 0], [0.105, 0.065, 0.115]);
  for (let i = -1; i <= 1; i++) {
    piece(g, G.capsule, m.peau, [i * 0.065, -0.012, 0.13], [0.028, 0.042, 0.028], [1.75, 0, -i * 0.2]);
    piece(g, G.sphereBas, m.peauFonce, [i * 0.078, -0.022, 0.195], [0.02, 0.014, 0.028]);
  }
  piece(g, G.capsule, m.peau, [sens * 0.1, -0.01, 0.03], [0.028, 0.035, 0.028], [1.4, 0, -sens * 0.8]);
}

export function creerZombie(echelle = 1) {
  const m = matsZombie();
  const racine = new THREE.Group();
  const corps = groupe(racine);
  corps.scale.setScalar(echelle);

  const geoTorse = forme('zombie-torse', () => sculpter(tour([[0.0001, -0.38], [0.24, -0.38], [0.285, -0.33], [0.27, -0.12], [0.3, 0.1], [0.325, 0.24], [0.28, 0.33], [0.13, 0.385], [0.0001, 0.39]], 32), (v) => {
    v.z *= 0.68; v.x *= 1.05; const a = Math.atan2(v.z, v.x); v.z += Math.sin(v.y * 22 + a * 3) * 0.008; v.x += Math.sin(v.y * 17 + a * 5) * 0.007;
  }));
  const geoJambe = forme('zombie-jambe', () => sculpter(tour([[0.0001, -0.32], [0.14, -0.32], [0.145, -0.26], [0.118, -0.05], [0.135, 0.12], [0.15, 0.26], [0.0001, 0.33]], 22), (v) => { v.z += Math.sin(v.y * 26) * 0.009; }));
  const geoTete = forme('zombie-tete', () => sculpter(new THREE.SphereGeometry(1, 40, 28), (v) => {
    const devant = Math.max(0, v.z);
    v.y += v.y < 0 ? -0.05 : 0.02;
    v.x *= 1 - 0.14 * Math.exp(-((v.y + 0.25) ** 2) * 14);                    // joues creuses
    v.z += 0.1 * devant * Math.exp(-((v.y - 0.42) ** 2) * 30);                // arcade
    v.x *= 1 + 0.07 * Math.max(0, v.y);
  }));

  const jambeG = groupe(corps, -0.155, 0.78, 0), jambeD = groupe(corps, 0.155, 0.78, 0);
  [jambeG, jambeD].forEach((j, i) => {
    piece(j, geoJambe, m.pantalon, [0, -0.3, 0]);
    piece(j, forme('zombie-ourlet' + i, () => dechirure(0.147, 0.14, 8, 3.3 + i)), m.pantalon, [0, -0.62, 0]);
    piece(j, G.capsule, m.peau, [0, -0.62, 0], [0.062, 0.09, 0.062]);
    piece(j, G.sphere, m.peau, [0, -0.71, 0.08], [0.105, 0.065, 0.18]);
    for (let k = -1; k <= 1; k++) piece(j, G.sphereBas, m.peau, [k * 0.055, -0.725, 0.235], [0.036, 0.034, 0.045]);
  });
  // genou rapiécé
  piece(jambeG, forme('piece', () => bloc(0.13, 0.13, 0.03, 0.012)), m.ourlet, [0.0, -0.3, 0.118], 1, [0, 0, 0.2]);

  const torse = groupe(corps, 0, 1.13, 0); torse.rotation.x = 0.12;
  piece(torse, geoTorse, m.chemise, [0, 0, 0]);
  piece(torse, forme('zombie-bas', () => dechirure(0.3, 0.22, 13, 2.1)), m.chemise, [0, -0.36, 0], [1, 1, 0.68]);
  piece(torse, forme('zombie-ceinture', () => tour([[0.262, -0.06], [0.272, 0], [0.262, 0.06]], 28)), m.pantalon, [0, -0.42, 0], [1, 1, 0.68]);
  // col, boutons, poche
  for (const sx of [-1, 1]) piece(torse, forme('zombie-col', () => bloc(0.15, 0.085, 0.025, 0.012)), m.ourlet, [sx * 0.085, 0.31, 0.155], 1, [-0.75, sx * 0.3, sx * -0.55]);
  for (const y of [0.16, 0.0, -0.16]) piece(torse, G.cyl, m.ourlet, [-0.01, y, 0.203 - Math.abs(y) * 0.05], [0.018, 0.012, 0.018], [Math.PI / 2, 0, 0]);
  piece(torse, forme('zombie-poche', () => bloc(0.15, 0.14, 0.02, 0.01)), m.ourlet, [-0.15, 0.11, 0.187], 1, [0, -0.32, 0.12]);
  // trous dans la chemise : on voit la peau verte
  for (const [x, y, z, a, b, ry] of [[0.14, -0.09, 0.166, 0.09, 0.06, 0.45], [-0.11, -0.2, 0.172, 0.05, 0.075, -0.35], [0.2, 0.15, 0.15, 0.045, 0.05, 0.7]]) {
    piece(torse, G.sphere, m.peauFonce, [x, y, z], [a, b, 0.026], [0, ry, 0.4]);
  }
  piece(corps, G.capsule, m.peau, [0, 1.55, 0.05], [0.095, 0.1, 0.095]);

  const tete = groupe(corps, 0, 1.85, 0.08);
  piece(tete, geoTete, m.peau, [0, 0, 0], [0.36, 0.4, 0.36]);
  piece(tete, G.sphere, m.gueule, [0, -0.2, 0.235], [0.17, 0.085, 0.1]);
  piece(tete, G.sphere, m.peau, [0, -0.29, 0.15], [0.21, 0.095, 0.2]);           // mâchoire
  for (const [x, y, h] of [[-0.09, -0.15, 0.055], [-0.02, -0.142, 0.04], [0.07, -0.147, 0.06]]) piece(tete, forme('dent', () => bloc(0.05, 1, 0.03, 0.01)), m.dent, [x, y, 0.328 - Math.abs(x) * 0.25], [1, h, 1], [0, 0, x]);
  for (const [x, h] of [[-0.05, 0.05], [0.05, 0.045]]) piece(tete, forme('dent', () => bloc(0.05, 1, 0.03, 0.01)), m.dent, [x, -0.225, 0.325], [1, h, 1]);
  for (const sx of [-1, 1]) { // oreilles et narines
    piece(tete, G.sphere, m.peau, [sx * 0.37, 0.0, 0], [0.045, 0.1, 0.07], [0, 0, sx * -0.3]);
    piece(tete, G.sphereBas, m.peauFonce, [sx * 0.026, -0.055, 0.35], [0.015, 0.024, 0.02]);
  }
  oeilZombie(tete, m, -0.15, 0.07, 0.25, 0.142, 0.62, -0.2);
  oeilZombie(tete, m, 0.15, 0.06, 0.255, 0.128, 0.62, 0.2);
  // paupières tombantes, cicatrice et trois cheveux
  piece(tete, G.sphere, m.peauFonce, [-0.155, 0.155, 0.255], [0.15, 0.07, 0.135], [0.35, 0, 0.22]);
  piece(tete, G.sphere, m.peauFonce, [0.155, 0.155, 0.255], [0.14, 0.055, 0.13], [0.35, 0, -0.3]);
  piece(tete, G.capsule, m.gueule, [0.12, 0.29, 0.245], [0.009, 0.06, 0.009], [-0.8, 0, 0.9]);
  for (const k of [-1, 0, 1]) piece(tete, G.capsule, m.gueule, [0.12 + k * 0.045, 0.295 - k * 0.03, 0.247], [0.007, 0.02, 0.007], [-0.8, 0, -0.5]);
  for (const [a, b, c] of [[-0.1, 0.12, 0.05], [0.02, 0.02, -0.04], [0.12, -0.12, 0.0]]) piece(tete, forme('cheveu' + a, () => tube([[0, 0, 0], [b * 0.5, 0.12, 0], [b * 1.6, 0.2, 0.03]], 0.013, 8, 5)), basic(0x27330f), [a, 0.38, c]);

  // Bras tendus en avant
  const brasG = groupe(corps, -0.36, 1.38, 0), brasD = groupe(corps, 0.36, 1.38, 0);
  [brasG, brasD].forEach((b, i) => {
    const l = i ? 0.3 : 0.22;
    piece(b, G.sphere, m.chemise, [0, 0, 0.02], [0.125, 0.12, 0.13]);
    piece(b, G.cyl, m.chemise, [0, 0, 0.03 + l / 2], [0.105, l, 0.105], [Math.PI / 2, 0, 0]);
    piece(b, forme('zombie-manche' + i, () => dechirure(0.107, 0.1, 7, 1.7 + i)), m.chemise, [0, 0, 0.07 + l], 1, [-Math.PI / 2, 0, 0]);
    piece(b, G.capsule, m.peau, [0, 0, 0.42], [0.068, 0.2, 0.068], [Math.PI / 2, 0, 0]);
    piece(b, G.sphereBas, m.peau, [0, -0.01, 0.43], [0.075, 0.075, 0.08]);
    mainZombie(b, m, [0, 0, 0.7], 1.05, i ? -1 : 1);
  });

  compacter(racine);
  const sh = ombre(0.55 * echelle); racine.add(sh);
  let t = Math.random() * 10;
  return {
    objet: racine, ombre: sh, tete, corps,
    rayon: 0.45 * echelle, hauteur: 2.1 * echelle,
    anim(dt, vitesse = 1) {
      t += dt * 4 * vitesse;
      jambeG.rotation.x = Math.sin(t) * 0.5;
      jambeD.rotation.x = -Math.sin(t) * 0.5;
      brasG.rotation.x = -0.15 + Math.sin(t * 0.5) * 0.15;
      brasD.rotation.x = -0.15 - Math.sin(t * 0.5) * 0.15;
      corps.rotation.z = Math.sin(t) * 0.06;
      tete.rotation.z = Math.sin(t * 0.5) * 0.15;
      corps.position.y = Math.abs(Math.sin(t)) * 0.05 * echelle;
    },
  };
}

// ---------------------------------------------------------------- BOSS ZOMBIE
// Un zombie géant (15 points de vie dans le jeu de Sacha) avec une grosse massue en bois.
export function creerBoss() {
  const m = matsZombie(true); // sa peau devient blanche un instant quand on le touche
  const racine = new THREE.Group();
  const corps = groupe(racine);
  const gilet = perso(0x6b4128, { tex: 'tissu', relief: 1.4, roughness: 0.8 });
  const pantalon = perso(0x45415a, { tex: 'tissu', relief: 1.4, roughness: 0.9 });
  const cuir = perso(0x33200f, { roughness: 0.5 });
  const metal = perso(0xb8b4aa, { roughness: 0.3, metalness: 0.75 });
  const bois = perso(0xa8703c, { tex: 'bois', relief: 1.6, roughness: 0.75 });

  const jambeG = groupe(corps, -0.5, 1.4, 0), jambeD = groupe(corps, 0.5, 1.4, 0);
  for (const j of [jambeG, jambeD]) {
    piece(j, forme('boss-jambe', () => sculpter(tour([[0.0001, -0.75], [0.36, -0.75], [0.37, -0.66], [0.31, -0.3], [0.38, 0.1], [0.42, 0.3], [0.0001, 0.45]], 28), (v) => { v.z += Math.sin(v.y * 14) * 0.02; })), pantalon, [0, -0.42, 0]);
    piece(j, forme('boss-chaussure', () => sculpter(new THREE.SphereGeometry(1, 28, 18), (v) => { if (v.y < -0.45) v.y = -0.45; v.y *= 1 - 0.25 * Math.max(0, v.z); })), cuir, [0, -1.2, 0.16], [0.4, 0.4, 0.56]);
    piece(j, forme('boss-semelle', () => bloc(0.6, 0.12, 0.96, 0.05)), perso(0x1c130b), [0, -1.36, 0.16]);
    for (const y of [-1.06, -1.13]) piece(j, G.capsule, m.dent, [0, y, 0.42 + (-1.06 - y) * 1.6], [0.022, 0.16, 0.022], [0, 0, Math.PI / 2]);
  }
  // Gros ventre vert
  const geoVentre = forme('boss-ventre', () => sculpter(new THREE.SphereGeometry(1, 48, 32), (v) => {
    v.x *= 1 + 0.1 * Math.max(0, -v.y); v.z += 0.12 * Math.max(0, v.z) * Math.exp(-((v.y + 0.25) ** 2) * 5);
    const d = v.x * v.x + (v.y + 0.3) ** 2; if (v.z > 0) v.z -= 0.09 * Math.exp(-d * 130);   // nombril
  }));
  piece(corps, geoVentre, m.peau, [0, 2.5, 0.1], [1.3, 1.2, 1.0]);
  // Gilet ouvert : une coque autour du torse, avec une fente devant
  piece(corps, forme('boss-gilet', () => {
    const pts = [[1.16, -0.95], [1.33, -0.6], [1.41, -0.1], [1.36, 0.4], [1.16, 0.85], [0.7, 1.16]].map(([x, y]) => new THREE.Vector2(x, y));
    return sculpter(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(20), 48, 0.62, Math.PI * 2 - 1.24), (v) => { v.z *= 0.8; const a = Math.atan2(v.x, v.z); v.y += Math.sin(a * 13) * 0.035 * (v.y < -0.8 ? 2 : 0); });
  }), giletDouble(gilet), [0, 2.55, 0.02]);
  piece(corps, forme('boss-ceinture', () => tour([[1.18, -0.13], [1.24, -0.1], [1.24, 0.1], [1.18, 0.13]], 40)), cuir, [0, 1.62, 0.08], [1, 1, 0.8]);
  piece(corps, forme('boss-boucle', () => new THREE.TorusGeometry(0.17, 0.045, 8, 4)), metal, [0, 1.62, 1.09], [1.2, 1, 1], [0, 0, Math.PI / 4]);
  // bretelle en cuir avec ses clous
  piece(corps, forme('boss-bretelle', () => sculpter(new THREE.TorusGeometry(1.39, 0.09, 6, 60), (v) => { v.z *= 1.6; })), cuir, [0, 2.6, 0.08], [0.97, 0.92, 1], [Math.PI / 2 - 0.0, 0.85, 0]);
  // pièces cousues sur le gilet
  for (const [x, y, z, ry, c] of [[-1.02, 2.75, 0.68, -0.95, 0x8f8a5a], [1.1, 2.35, 0.6, 1.05, 0x7a4a5a]]) piece(corps, forme('boss-piece', () => bloc(0.4, 0.38, 0.06, 0.03)), perso(c, { tex: 'tissu', roughness: 0.9 }), [x, y, z], 1, [0, ry, 0.15]);

  // Tête
  const tete = groupe(corps, 0, 3.95, 0.35);
  piece(tete, forme('boss-tete', () => sculpter(new THREE.SphereGeometry(1, 44, 30), (v) => {
    const f = Math.max(0, v.z);
    v.x *= 1 + 0.16 * Math.max(0, -v.y) - 0.08 * Math.max(0, v.y);           // grosses joues
    v.z += 0.13 * f * Math.exp(-((v.y - 0.4) ** 2) * 26) + 0.12 * f * Math.exp(-((v.y + 0.6) ** 2) * 14);
  })), m.peau, [0, 0, 0], [0.65, 0.6, 0.6]);
  for (const sx of [-1, 1]) {
    piece(tete, G.sphere, m.peau, [sx * 0.68, 0.0, -0.02], [0.1, 0.2, 0.14], [0, 0, sx * -0.35]);
    piece(tete, G.capsule, m.peauFonce, [sx * 0.25, 0.23, 0.55], [0.085, 0.22, 0.09], [0, 0, Math.PI / 2 + sx * 0.28]); // gros sourcils froncés
    piece(tete, G.sphereBas, m.peauFonce, [sx * 0.05, -0.1, 0.63], [0.028, 0.04, 0.03]);
  }
  oeilZombie(tete, m, -0.25, 0.04, 0.46, 0.18, 0.4, -0.2);
  oeilZombie(tete, m, 0.27, 0.03, 0.45, 0.225, 0.35, 0.2);
  piece(tete, G.sphere, m.gueule, [0, -0.31, 0.5], [0.32, 0.11, 0.18]);
  const croc = forme('croc', () => bloc(0.095, 1, 0.06, 0.022));
  [-0.21, -0.105, 0.0, 0.105, 0.21].forEach((x, i) => piece(tete, croc, m.dent, [x, -0.255, 0.665 - x * x * 1.6], [1, 0.1 + (i % 2) * 0.03, 1], [0, x, 0]));
  for (const sx of [-1, 1]) piece(tete, G.cone, m.dent, [sx * 0.22, -0.32, 0.62], [0.055, 0.21, 0.05], [0, 0, 0]);
  for (let k = 0; k < 5; k++) piece(tete, forme('boss-cheveu' + k, () => tube([[0, 0, 0], [(k - 2) * 0.05, 0.16, 0], [(k - 2) * 0.13, 0.24, 0.05]], 0.022, 8, 6)), basic(0x27330f), [(k - 2) * 0.1, 0.56, 0]);

  // Bras
  const brasG = groupe(corps, -1.35, 3.0, 0), brasD = groupe(corps, 1.35, 3.0, 0);
  [brasG, brasD].forEach((b, i) => {
    piece(b, forme('boss-bras', () => sculpter(tour([[0.0001, -1.4], [0.17, -1.38], [0.21, -1.15], [0.31, -0.85], [0.26, -0.6], [0.36, -0.2], [0.34, 0.1], [0.0001, 0.34]], 28), () => {})), m.peau, [0, 0, 0]);
    piece(b, G.sphere, gilet, [0, 0.1, 0], [0.44, 0.36, 0.43]);
    piece(b, forme('boss-bracelet', () => tour([[0.23, -0.12], [0.29, -0.09], [0.29, 0.09], [0.24, 0.12]], 24)), cuir, [0, -1.14, 0]);
    for (let k = 0; k < 6; k++) { const a = k * 1.047; piece(b, G.cone, metal, [Math.cos(a) * 0.31, -1.14, Math.sin(a) * 0.31], [0.045, 0.1, 0.045], [Math.sin(a) * Math.PI / 2, 0, -Math.cos(a) * Math.PI / 2]); }
    piece(b, G.sphere, m.peau, [0, -1.45, 0.08], [0.29, 0.27, 0.27]);
    for (let k = -1; k <= 1; k++) piece(b, G.capsule, m.peau, [k * 0.15, -1.6, 0.2], [0.085, 0.1, 0.085], [i ? 1.2 : 0.7, 0, 0]);
    piece(b, G.capsule, m.peau, [(i ? -1 : 1) * 0.25, -1.45, 0.22], [0.08, 0.09, 0.08], [1.2, 0, 0]);
  });
  // Massue en bois tenue dans la main droite, bien visible devant lui
  const massue = groupe(brasD, 0.02, -1.5, 0.16);
  piece(massue, forme('massue', () => sculpter(tour([[0.0001, -0.55], [0.15, -0.52], [0.12, -0.3], [0.13, 0.5], [0.2, 1.1], [0.38, 1.7], [0.45, 2.2], [0.38, 2.6], [0.0001, 2.75]], 32), (v) => {
    const a = Math.atan2(v.z, v.x), k = 1 + Math.max(0, v.y) * 0.03 * Math.sin(a * 4 + v.y * 3) + 0.02 * Math.sin(a * 9 + v.y * 6); v.x *= k; v.z *= k;
  })), bois, [0, 0, 0]);
  piece(massue, forme('cercle-massue', () => tour([[0.36, -0.08], [0.41, -0.07], [0.44, 0.07], [0.4, 0.09]], 30)), metal, [0, 1.62, 0]);
  for (let k = 0; k < 10; k++) { const a = k * 2.4, y = 1.95 + (k % 3) * 0.22, r = 0.47; piece(massue, G.cone, metal, [Math.cos(a) * r, y, Math.sin(a) * r], [0.055, 0.2, 0.055], [Math.sin(a) * Math.PI / 2, 0, -Math.cos(a) * Math.PI / 2]); }
  massue.rotation.x = 1.9;

  compacter(racine);
  const sh = ombre(1.6); racine.add(sh);
  let t = 0, tCoup = 0;
  return {
    objet: racine, ombre: sh, tete, rayon: 1.3, hauteur: 4.6,
    touche() { tCoup = 0.12; },
    anim(dt) {
      t += dt * 2.2;
      tCoup -= dt;
      m.peau.emissive.setHex(tCoup > 0 ? 0xffffff : 0x000000);
      jambeG.rotation.x = Math.sin(t) * 0.35;
      jambeD.rotation.x = -Math.sin(t) * 0.35;
      brasG.rotation.x = -0.3 + Math.sin(t) * 0.2;
      brasG.rotation.z = -0.22; brasD.rotation.z = 0.2;
      brasD.rotation.x = -0.6 - Math.max(0, Math.sin(t * 0.7)) * 0.8;
      corps.rotation.z = Math.sin(t) * 0.05;
      corps.position.y = Math.abs(Math.sin(t)) * 0.12;
    },
  };
}
// Le gilet se voit des deux côtés (dehors et doublure)
function giletDouble(m) { m.side = THREE.DoubleSide; return m; }

// ---------------------------------------------------------------- TAMBOUR (conga)
const texTambour = () => texCanvas(1024, 512, (g, w, h) => {
  g.fillStyle = '#fff3e2'; g.fillRect(0, 0, w, h);
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * w, b = ((i + 1) / n) * w, c = (a + b) / 2;
    const d = g.createLinearGradient(0, h, 0, h * 0.15); d.addColorStop(0, '#d3200f'); d.addColorStop(1, '#ff4a2c');
    g.fillStyle = d; g.beginPath(); g.moveTo(a, h); g.lineTo(c, h * 0.15); g.lineTo(b, h); g.fill();
    g.strokeStyle = '#f7b52c'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(a, h); g.lineTo(c, h * 0.15); g.lineTo(b, h); g.stroke();
    g.fillStyle = '#f7b52c'; g.beginPath(); g.arc(a, h * 0.3, 15, 0, 7); g.fill();
    if (!i) { g.beginPath(); g.arc(w, h * 0.3, 15, 0, 7); g.fill(); }
  }
  // lattes de bois
  g.fillStyle = 'rgba(70,25,0,.22)'; for (let i = 0; i < 16; i++) g.fillRect((i / 16) * w, 0, 4, h);
  g.fillStyle = '#a8501a'; g.fillRect(0, 0, w, 36); g.fillRect(0, h - 36, w, 36);
});
let matTambour = null;
export function creerTambour() {
  if (!matTambour) { matTambour = new THREE.MeshStandardMaterial({ map: texTambour(), roughness: 0.35 }); matTambour.userData.partage = true; }
  // Le tambour est couché : son axe va de l'avant vers l'arrière, pour pouvoir rouler vers Gobo.
  const racine = new THREE.Group();
  const roule = groupe(racine, 0, 0.55, 0);
  const chrome = mat(0xd8d8e0, { roughness: 0.22, metalness: 0.85 });
  const c = [Math.PI / 2, 0, 0];
  piece(roule, forme('tambour', () => tour([[0.42, -0.65], [0.47, -0.4], [0.535, 0], [0.555, 0.35], [0.54, 0.65]], 40)), matTambour, [0, 0, 0], 1, c);
  piece(roule, forme('tambour-peau', () => tour([[0.555, 0], [0.55, 0.035], [0.3, 0.055], [0.0001, 0.06]], 36)), mat(0xf3dfb0, { tex: 'enduit', roughness: 0.6 }), [0, 0, 0.66], 1, c);
  piece(roule, G.cyl, mat(0x4a220a), [0, 0, -0.62], [0.41, 0.04, 0.41], c);
  for (const [z, r] of [[0.64, 0.56], [0.5, 0.565], [-0.62, 0.435]]) piece(roule, forme('cercle' + z, () => new THREE.TorusGeometry(r, 0.032, 10, 44)), chrome, [0, 0, z]);
  for (let i = 0; i < 8; i++) { // tendeurs en métal
    const a = i * Math.PI / 4 + 0.2;
    piece(roule, G.capsule, chrome, [Math.cos(a) * 0.59, Math.sin(a) * 0.59, 0.42], [0.02, 0.24, 0.02], c);
    piece(roule, G.sphereBas, chrome, [Math.cos(a) * 0.575, Math.sin(a) * 0.575, 0.2], [0.045, 0.045, 0.07]);
  }
  compacter(racine);
  const sh = ombre(0.7); racine.add(sh);
  return { objet: racine, roule, ombre: sh, rayon: 0.55 };
}

// ---------------------------------------------------------------- BOUTEILLE DE JUS D'ORANGE
let matEtiquette = null;
export function creerBouteille() {
  if (!matEtiquette) {
    const tex = texCanvas(1024, 512, (g, w, h) => {
      const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#ffd84a'); d.addColorStop(1, '#ffa51e');
      g.fillStyle = d; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, 46); g.fillRect(0, h - 46, w, 46);
      g.fillStyle = '#3f9b2f'; g.fillRect(0, 46, w, 10); g.fillRect(0, h - 56, w, 10);
      for (const x of [w * 0.25, w * 0.75]) {
        const y = h * 0.63;
        g.fillStyle = '#f56a00'; g.beginPath(); g.arc(x, y, 104, 0, 7); g.fill();
        g.fillStyle = '#fff0cf'; g.beginPath(); g.arc(x, y, 90, 0, 7); g.fill();
        for (let a = 0; a < 8; a++) { // quartiers
          const t = a * Math.PI / 4; g.fillStyle = '#ff9416'; g.beginPath(); g.moveTo(x + Math.cos(t + 0.39) * 14, y + Math.sin(t + 0.39) * 14); g.arc(x, y, 80, t + 0.07, t + 0.72); g.fill();
        }
        g.fillStyle = '#3f9b2f'; g.beginPath(); g.ellipse(x + 108, y - 84, 46, 20, -0.6, 0, 7); g.fill();
        g.fillStyle = '#c2185b'; g.strokeStyle = '#fff'; g.lineWidth = 16; g.lineJoin = 'round'; g.font = '900 108px "Trebuchet MS", sans-serif'; g.textAlign = 'center';
        g.strokeText('ORANGE', x, h * 0.37); g.fillText('ORANGE', x, h * 0.37);
      }
    });
    matEtiquette = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 });
    matEtiquette.userData.partage = true;
  }
  const racine = new THREE.Group();
  const jus = perso(0xff9a14, { roughness: 0.12, emissive: 0xff6a00, emissiveIntensity: 0.22 });
  piece(racine, forme('bouteille', () => tour([[0.0001, 0.06], [0.2, 0.05], [0.27, 0.07], [0.3, 0.13], [0.3, 0.2], [0.285, 0.24], [0.285, 0.76], [0.3, 0.8], [0.3, 0.9], [0.27, 1.0], [0.19, 1.1], [0.145, 1.18], [0.14, 1.3], [0.0001, 1.3]], 40)), jus, [0, 0, 0]);
  piece(racine, forme('etiquette', () => new THREE.CylinderGeometry(0.295, 0.295, 0.5, 40, 1, true)), matEtiquette, [0, 0.5, 0]);
  const plast = perso(0xff6a00, { roughness: 0.35 });
  piece(racine, forme('bouchon', () => sculpter(tour([[0.165, 0], [0.17, 0.02], [0.17, 0.15], [0.15, 0.18], [0.0001, 0.18]], 48), (v) => { if (v.y > 0.01 && v.y < 0.16) { const a = Math.atan2(v.z, v.x), k = 1 + 0.03 * Math.sin(a * 24); v.x *= k; v.z *= k; } })), plast, [0, 1.29, 0]);
  piece(racine, forme('bague', () => new THREE.TorusGeometry(0.155, 0.02, 8, 30)), plast, [0, 1.25, 0], 1, [Math.PI / 2, 0, 0]);
  compacter(racine);
  return { objet: racine, rayon: 0.4 };
}

// Le soleil de Sacha : quand on clique sur un zombie, il se transforme en soleil.
export function creerSoleil() {
  const g = new THREE.Group();
  piece(g, G.sphere, basic(0xffd21f, { lueur: 1.7 }), [0, 0, 0], 0.55);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, l = i % 2 ? 0.26 : 0.42;
    piece(g, G.cone, basic(0xff9a1a, { lueur: 1.5 }), [Math.cos(a) * (0.58 + l / 2), Math.sin(a) * (0.58 + l / 2), 0], [0.12, l, 0.1], [0, 0, a - Math.PI / 2]);
  }
  compacter(g);
  return g;
}

export const GEOS = G;
