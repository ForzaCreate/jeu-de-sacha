import * as THREE from 'three';
import { toon, basic, mesh, ombre, texCanvas } from '../engine/materials.js';

// Formes partagées par tous les personnages (créées une seule fois).
const G = {
  sphere: new THREE.SphereGeometry(1, 20, 14),
  sphereBas: new THREE.SphereGeometry(1, 10, 8),
  cone: new THREE.ConeGeometry(1, 1, 12),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  boite: new THREE.BoxGeometry(1, 1, 1),
  capsule: new THREE.CapsuleGeometry(1, 1, 4, 10),
  tore: new THREE.TorusGeometry(1, 0.25, 8, 16, Math.PI),
  toreO: new THREE.TorusGeometry(1, 0.3, 8, 16),
};
for (const g of Object.values(G)) g.userData.partage = true;

function oeil(parent, x, y, z, r, couleurBlanc = 0xffffff, couleurPupille = 0x111111) {
  const o = mesh(G.sphere, toon(couleurBlanc), x, y, z, parent);
  o.scale.setScalar(r);
  const p = mesh(G.sphere, basic(couleurPupille), 0, 0, 0.75, o);
  p.scale.setScalar(0.45);
  return o;
}

// ---------------------------------------------------------------- OUTILS DESSIN ANIMÉ
// Forme de goutte / flamme (ronde en bas, pointue en haut), comme Gobo et les cheveux de Giga.
// courbe = de combien la pointe penche sur le côté.
function goutte(rayon, hauteur, pointu = 1.5, courbe = 0, segments = 22) {
  const pts = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI;
    pts.push(new THREE.Vector2(Math.sin(t) * Math.pow(Math.sin(t / 2), pointu) * rayon, (Math.cos(t) * -0.5 + 0.5) * hauteur));
  }
  const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p.x, hauteur - p.y)).reverse(), segments);
  if (courbe) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = p.getY(i) / hauteur;
      p.setX(i, p.getX(i) + courbe * k * k * k);
    }
    g.computeVertexNormals();
  }
  return g;
}

// Contour foncé autour d'une forme (comme le trait des dessins de Sacha).
const matsContour = new Map();
function contour(m, couleur = 0x5a3510, epaisseur = 1.07) {
  if (!matsContour.has(couleur)) matsContour.set(couleur, new THREE.MeshBasicMaterial({ color: couleur, side: THREE.BackSide }));
  const c = new THREE.Mesh(m.geometry, matsContour.get(couleur));
  c.scale.setScalar(epaisseur); // enfant de la forme : il suit ses mouvements
  m.add(c);
  return c;
}

// ---------------------------------------------------------------- GOBO
// Le héros : une petite flamme jaune avec de grands pics, comme le Gobo du jeu de Sacha.
const TAILLE_GOBO = 1.35;
let geoCorpsGobo = null, geoPicGobo = null;
export function creerGobo() {
  if (!geoCorpsGobo) {
    geoCorpsGobo = goutte(0.58, 1.75, 1.6, -0.32); geoCorpsGobo.userData.partage = true;
    geoPicGobo = goutte(0.16, 0.6, 1.8, -0.12, 10); geoPicGobo.userData.partage = true;
  }
  const racine = new THREE.Group();
  const modele = new THREE.Group();     // Gobo un peu plus grand que nature
  modele.scale.setScalar(TAILLE_GOBO);
  racine.add(modele);
  const corps = new THREE.Group();      // ce groupe rebondit / s'écrase
  modele.add(corps);
  const jaune = toon(0xffc83d);
  const brun = 0x5a3510;

  // Le corps en forme de flamme, avec la grande pointe qui part en haut
  const ventre = mesh(geoCorpsGobo, jaune, 0, 0.12, 0, corps);
  ventre.scale.set(1, 1, 0.85);
  contour(ventre, brun, 1.06);
  // Les petits pics sur le côté de la flamme
  for (const [x, y, rz, s] of [[-0.38, 0.95, 0.6, 1], [-0.26, 1.25, 0.35, 0.85], [0.3, 1.05, -0.3, 0.75]]) {
    const pic = mesh(geoPicGobo, jaune, x, y, -0.05, corps);
    pic.rotation.z = rz; pic.scale.setScalar(s);
    contour(pic, brun, 1.12);
  }

  // Yeux : blancs avec une grosse pupille marron
  const yeux = new THREE.Group(); corps.add(yeux);
  // Yeux plats, collés sur le corps (comme sur le dessin), légèrement tournés vers les côtés
  for (const sx of [-1, 1]) {
    const o = oeil(yeux, sx * 0.18, 0.62, 0.3, 0.13, 0xffffff, 0x5a3212);
    o.scale.set(0.13, 0.13, 0.045);
    o.rotation.y = sx * 0.5;
    o.children[0].scale.set(0.62, 0.62, 0.62);
  }

  // Bouche : petit sourire en coin (a/b) ou « O » étonné (costume c de Sacha)
  // (posée juste sur la surface du corps, et aplatie pour ne pas dépasser)
  const sourire = mesh(G.tore, basic(brun), 0.06, 0.45, 0.325, corps);
  sourire.scale.set(0.07, 0.07, 0.03); sourire.rotation.set(0, 0.15, Math.PI + 0.3);
  const boucheO = mesh(G.toreO, basic(brun), 0, 0.44, 0.33, corps);
  boucheO.scale.set(0.05, 0.05, 0.03); boucheO.visible = false;

  // Bras en forme de feuille
  const brasG = new THREE.Group(); brasG.position.set(-0.5, 0.48, 0.05); corps.add(brasG);
  const brasD = new THREE.Group(); brasD.position.set(0.5, 0.48, 0.05); corps.add(brasD);
  for (const [b, sens] of [[brasG, -1], [brasD, 1]]) {
    const f = mesh(G.sphere, jaune, sens * 0.12, -0.04, 0, b); f.scale.set(0.16, 0.075, 0.075); f.rotation.z = sens * -0.5;
    contour(f, brun, 1.2);
  }

  // Petites jambes
  const jaune2 = toon(0xf5b82e);
  const piedG = mesh(G.capsule, jaune2, -0.16, 0.1, 0.02, modele); piedG.scale.set(0.08, 0.07, 0.08);
  const piedD = mesh(G.capsule, jaune2, 0.16, 0.1, 0.02, modele); piedD.scale.set(0.08, 0.07, 0.08);
  contour(piedG, brun, 1.25); contour(piedD, brun, 1.25);

  const sh = ombre(0.55 * TAILLE_GOBO); racine.add(sh);

  let t = 0;
  return {
    objet: racine, ombre: sh, taille: TAILLE_GOBO,
    rayon: 0.5 * TAILLE_GOBO, hauteur: 1.5 * TAILLE_GOBO,
    etonne(oui) { sourire.visible = !oui; boucheO.visible = oui; },
    anim(dt, { vitesse = 0, enLair = false, vy = 0 } = {}) {
      t += dt * (6 + vitesse * 1.6);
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
let geoCheveuxGiga = null;
export function creerGiga() {
  if (!geoCheveuxGiga) { geoCheveuxGiga = goutte(0.62, 1.55, 1.3, 0.12, 24); geoCheveuxGiga.userData.partage = true; }
  const racine = new THREE.Group();
  const corps = new THREE.Group(); racine.add(corps);
  const rouge = toon(0xc01f2e);
  const blanc = toon(0xe9e9ee);
  const gris = toon(0x9a9aa6);
  const noir = 0x1a1a1a;

  // Tout petit corps rouge avec un ventre blanc
  const buste = mesh(G.capsule, rouge, 0, 0.38, 0, corps);
  buste.scale.set(0.16, 0.12, 0.14);
  contour(buste, noir, 1.15);
  const ventre = mesh(G.sphere, blanc, 0, 0.36, 0.11, corps);
  ventre.scale.set(0.09, 0.1, 0.05);
  const jambeG = mesh(G.capsule, rouge, -0.07, 0.12, 0, corps); jambeG.scale.set(0.055, 0.07, 0.055);
  const jambeD = mesh(G.capsule, rouge, 0.07, 0.12, 0, corps); jambeD.scale.set(0.055, 0.07, 0.055);
  contour(jambeG, noir, 1.2); contour(jambeD, noir, 1.2);

  // Tête
  const tete = new THREE.Group(); tete.position.y = 0.95; corps.add(tete);
  const visage = mesh(G.sphere, blanc, 0, -0.04, 0.14, tete);
  visage.scale.set(0.44, 0.36, 0.36);
  contour(visage, noir, 1.04);
  // Cheveux : grande goutte rouge pointue vers le haut
  const cheveux = mesh(geoCheveuxGiga, rouge, 0, -0.3, -0.06, tete);
  cheveux.scale.set(1, 1, 0.92);
  contour(cheveux, noir, 1.04);
  // Frange et mèches sur les côtés
  const frange = mesh(G.sphere, rouge, -0.1, 0.25, 0.3, tete);
  frange.scale.set(0.34, 0.12, 0.16); frange.rotation.z = 0.25;
  for (const sx of [-1, 1]) {
    const m = mesh(G.capsule, rouge, sx * 0.4, -0.1, 0.12, tete);
    m.scale.set(0.09, 0.18, 0.09); m.rotation.z = sx * -0.15;
  }
  // Grandes oreilles pointues
  const oreilles = [];
  for (const sx of [-1, 1]) {
    const o = mesh(G.cone, gris, sx * 0.62, 0.12, 0, tete);
    o.scale.set(0.15, 0.5, 0.05); o.rotation.z = sx * -1.05;
    contour(o, noir, 1.12);
    oreilles.push(o);
  }
  // Yeux fermés qui sourient + bouche
  const oG = mesh(G.tore, basic(noir), -0.15, -0.01, 0.49, tete); oG.scale.setScalar(0.06);
  const oD = mesh(G.tore, basic(noir), 0.15, -0.01, 0.49, tete); oD.scale.setScalar(0.06);
  const bouche = mesh(G.tore, basic(noir), 0, -0.16, 0.48, tete);
  bouche.scale.setScalar(0.08); bouche.rotation.z = Math.PI;
  // Étoiles qui tournent quand elle est touchée
  const etourdie = new THREE.Group(); tete.add(etourdie); etourdie.visible = false;
  for (let i = 0; i < 4; i++) {
    const e = mesh(G.sphere, basic(0xffe14d), Math.cos(i * 1.57) * 0.55, 0.45, Math.sin(i * 1.57) * 0.55, etourdie);
    e.scale.setScalar(0.07);
  }

  const sh = ombre(0.45); racine.add(sh);
  let t = Math.random() * 10;
  let tEtourdie = 0;
  return {
    objet: racine, ombre: sh, rayon: 0.55, hauteur: 1.9, tete,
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

// ---------------------------------------------------------------- ZOMBIE
// Zombie dessiné d'après celui de Sacha : peau verte, gros yeux rouges,
// chemise grise déchirée, pantalon bleu, bras tendus en avant.
const matsZombie = () => ({
  peau: toon(0x8fc23a), peauFonce: toon(0x6a9a2a), chemise: toon(0xcfd6dc),
  pantalon: toon(0x4f86c6), oeil: toon(0xff2a1a, { emissive: 0x550000 }),
});

export function creerZombie(echelle = 1) {
  const m = matsZombie();
  const racine = new THREE.Group();
  const corps = new THREE.Group(); racine.add(corps);
  corps.scale.setScalar(echelle);

  const jambeG = new THREE.Group(); jambeG.position.set(-0.17, 0.75, 0); corps.add(jambeG);
  const jambeD = new THREE.Group(); jambeD.position.set(0.17, 0.75, 0); corps.add(jambeD);
  for (const j of [jambeG, jambeD]) {
    const p = mesh(G.boite, m.pantalon, 0, -0.33, 0, j); p.scale.set(0.24, 0.62, 0.24);
    const pied = mesh(G.sphere, m.peau, 0, -0.7, 0.08, j); pied.scale.set(0.14, 0.08, 0.22);
  }
  const torse = mesh(G.boite, m.chemise, 0, 1.12, 0, corps); torse.scale.set(0.62, 0.72, 0.36);
  torse.rotation.x = 0.12;
  // trous dans la chemise
  const trou = mesh(G.sphere, m.peauFonce, 0.12, 1.0, 0.19, corps); trou.scale.set(0.1, 0.07, 0.02);
  const cou = mesh(G.cyl, m.peau, 0, 1.52, 0.05, corps); cou.scale.set(0.1, 0.15, 0.1);

  const tete = new THREE.Group(); tete.position.set(0, 1.85, 0.08); corps.add(tete);
  const crane = mesh(G.sphere, m.peau, 0, 0, 0, tete); crane.scale.set(0.36, 0.4, 0.36);
  const machoire = mesh(G.sphere, m.peauFonce, 0, -0.22, 0.12, tete); machoire.scale.set(0.26, 0.14, 0.22);
  const bouche = mesh(G.sphere, basic(0x5b1020), 0, -0.2, 0.29, tete); bouche.scale.set(0.15, 0.07, 0.05);
  const dent = mesh(G.boite, basic(0xfff7d0), 0.04, -0.15, 0.32, tete); dent.scale.set(0.05, 0.05, 0.02);
  const oG = oeil(tete, -0.15, 0.06, 0.26, 0.14, 0xffffff, 0x110000);
  oG.children[0].material = m.oeil; oG.children[0].scale.setScalar(0.62);
  const oD = oeil(tete, 0.15, 0.06, 0.26, 0.14, 0xffffff, 0x110000);
  oD.children[0].material = m.oeil; oD.children[0].scale.setScalar(0.62);
  const cheveu = mesh(G.cone, m.peauFonce, 0.05, 0.4, 0, tete); cheveu.scale.set(0.05, 0.15, 0.05);

  // Bras tendus en avant
  const brasG = new THREE.Group(); brasG.position.set(-0.38, 1.38, 0); corps.add(brasG);
  const brasD = new THREE.Group(); brasD.position.set(0.38, 1.38, 0); corps.add(brasD);
  for (const b of [brasG, brasD]) {
    const manche = mesh(G.boite, m.chemise, 0, 0, 0.12, b); manche.scale.set(0.18, 0.18, 0.28);
    const bras = mesh(G.capsule, m.peau, 0, 0, 0.42, b); bras.scale.set(0.08, 0.2, 0.08); bras.rotation.x = Math.PI / 2;
    const main = mesh(G.sphere, m.peau, 0, 0, 0.72, b); main.scale.set(0.11, 0.07, 0.12);
  }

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
  const m = matsZombie();
  const racine = new THREE.Group();
  const corps = new THREE.Group(); racine.add(corps);
  const gilet = toon(0x5b3a24);
  const pantalon = toon(0x3d3a4a);
  const bois = toon(0x9a6532);

  const jambeG = new THREE.Group(); jambeG.position.set(-0.5, 1.4, 0); corps.add(jambeG);
  const jambeD = new THREE.Group(); jambeD.position.set(0.5, 1.4, 0); corps.add(jambeD);
  for (const j of [jambeG, jambeD]) {
    const p = mesh(G.boite, pantalon, 0, -0.65, 0, j); p.scale.set(0.6, 1.3, 0.6);
    const pied = mesh(G.boite, toon(0x3a2a20), 0, -1.3, 0.15, j); pied.scale.set(0.7, 0.3, 0.9);
  }
  // Gros ventre vert
  const ventre = mesh(G.sphere, m.peau, 0, 2.5, 0.1, corps); ventre.scale.set(1.3, 1.2, 1.0);
  const veste = mesh(G.sphere, gilet, 0, 2.7, -0.08, corps); veste.scale.set(1.36, 1.1, 1.0);
  const bretelle = mesh(G.boite, toon(0x2a1a10), 0.45, 2.8, 0.75, corps); bretelle.scale.set(0.18, 1.6, 0.1); bretelle.rotation.z = 0.4;
  // Tête
  const tete = new THREE.Group(); tete.position.set(0, 3.95, 0.35); corps.add(tete);
  const crane = mesh(G.sphere, m.peau, 0, 0, 0, tete); crane.scale.set(0.65, 0.6, 0.6);
  const front = mesh(G.boite, m.peauFonce, 0, 0.22, 0.42, tete); front.scale.set(0.9, 0.16, 0.2);
  const oG = oeil(tete, -0.25, 0.02, 0.48, 0.2, 0xfff6c8); oG.children[0].scale.setScalar(0.3);
  const oD = oeil(tete, 0.27, 0.0, 0.48, 0.26, 0xfff6c8); oD.children[0].scale.setScalar(0.3);
  const bouche = mesh(G.boite, basic(0x3a0a10), 0, -0.3, 0.5, tete); bouche.scale.set(0.5, 0.12, 0.1);
  for (let i = 0; i < 4; i++) {
    const d = mesh(G.boite, basic(0xfff7d0), -0.18 + i * 0.12, -0.25, 0.56, tete); d.scale.set(0.07, 0.08, 0.03);
  }
  // Bras
  const brasG = new THREE.Group(); brasG.position.set(-1.35, 3.0, 0); corps.add(brasG);
  const brasD = new THREE.Group(); brasD.position.set(1.35, 3.0, 0); corps.add(brasD);
  for (const b of [brasG, brasD]) {
    const bras = mesh(G.capsule, m.peau, 0, -0.65, 0, b); bras.scale.set(0.3, 0.6, 0.3);
    const main = mesh(G.sphere, m.peau, 0, -1.35, 0.1, b); main.scale.setScalar(0.35);
  }
  // Massue en bois tenue dans la main droite
  const massue = new THREE.Group(); massue.position.set(0, -1.35, 0.1); brasD.add(massue);
  const manche = mesh(G.cyl, bois, 0, 0.9, 0, massue); manche.scale.set(0.16, 2.2, 0.16);
  const bout = mesh(G.cyl, bois, 0, 2.0, 0, massue); bout.scale.set(0.36, 0.9, 0.36);
  massue.rotation.x = -0.4;

  const sh = ombre(1.6); racine.add(sh);
  let t = 0, tCoup = 0;
  const flash = toon(0xffffff);
  const peauNormale = m.peau;
  return {
    objet: racine, ombre: sh, tete, rayon: 1.3, hauteur: 4.6,
    touche() { tCoup = 0.12; },
    anim(dt) {
      t += dt * 2.2;
      tCoup -= dt;
      const blanc = tCoup > 0;
      ventre.material = blanc ? flash : peauNormale;
      crane.material = blanc ? flash : peauNormale;
      jambeG.rotation.x = Math.sin(t) * 0.35;
      jambeD.rotation.x = -Math.sin(t) * 0.35;
      brasG.rotation.x = -0.3 + Math.sin(t) * 0.2;
      brasD.rotation.x = -0.6 - Math.max(0, Math.sin(t * 0.7)) * 0.8;
      corps.rotation.z = Math.sin(t) * 0.05;
      corps.position.y = Math.abs(Math.sin(t)) * 0.12;
    },
  };
}

// ---------------------------------------------------------------- TAMBOUR (conga)
const texTambour = () => texCanvas(256, 128, (g, w, h) => {
  g.fillStyle = '#fff6ea'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e8321e';
  const n = 8;
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.moveTo((i / n) * w, h); g.lineTo(((i + 0.5) / n) * w, h * 0.15); g.lineTo(((i + 1) / n) * w, h);
    g.fill();
  }
  g.fillStyle = '#c0601f'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
});
let matTambour = null;
export function creerTambour() {
  if (!matTambour) { matTambour = new THREE.MeshToonMaterial({ map: texTambour(), gradientMap: toon(0).gradientMap }); matTambour.userData.partage = true; }
  // Le tambour est couché : son axe va de l'avant vers l'arrière, pour pouvoir rouler vers Gobo.
  const racine = new THREE.Group();
  const roule = new THREE.Group(); racine.add(roule);
  roule.position.y = 0.55;
  const fut = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 1.3, 20, 1, true), matTambour);
  fut.rotation.x = Math.PI / 2;
  roule.add(fut);
  const peau = mesh(G.cyl, toon(0xf3dfb0), 0, 0, 0.66, roule); peau.scale.set(0.56, 0.04, 0.56); peau.rotation.x = Math.PI / 2;
  const fond = mesh(G.cyl, toon(0x7a3b12), 0, 0, -0.66, roule); fond.scale.set(0.43, 0.04, 0.43); fond.rotation.x = Math.PI / 2;
  const cercle = mesh(G.toreO, toon(0xb0b0b8), 0, 0, 0.62, roule); cercle.scale.setScalar(0.55);
  const sh = ombre(0.7); racine.add(sh);
  return { objet: racine, roule, ombre: sh, rayon: 0.55 };
}

// ---------------------------------------------------------------- BOUTEILLE DE JUS D'ORANGE
let matEtiquette = null;
export function creerBouteille() {
  if (!matEtiquette) {
    const tex = texCanvas(256, 128, (g, w, h) => {
      g.fillStyle = '#ffb21e'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14);
      for (const x of [w * 0.25, w * 0.75]) {
        g.fillStyle = '#ff7a00'; g.beginPath(); g.arc(x, h * 0.62, 26, 0, 7); g.fill();
        g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(x, h * 0.62, 18, 0, 7); g.fill();
        g.strokeStyle = '#ff7a00'; g.lineWidth = 3;
        for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(x, h * 0.62); g.lineTo(x + Math.cos(a) * 18, h * 0.62 + Math.sin(a) * 18); g.stroke(); }
        g.fillStyle = '#c2185b'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center';
        g.fillText('ORANGE', x, h * 0.36);
      }
    });
    matEtiquette = new THREE.MeshToonMaterial({ map: tex, gradientMap: toon(0).gradientMap });
    matEtiquette.userData.partage = true;
  }
  const racine = new THREE.Group();
  const jus = toon(0xffa51e, { emissive: 0x442200 });
  const b = mesh(G.cyl, jus, 0, 0.55, 0, racine); b.scale.set(0.3, 0.9, 0.3);
  const etiquette = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.5, 20, 1, true), matEtiquette);
  etiquette.position.y = 0.5; racine.add(etiquette);
  const epaule = mesh(G.sphere, jus, 0, 1.0, 0, racine); epaule.scale.set(0.3, 0.2, 0.3);
  const goulot = mesh(G.cyl, jus, 0, 1.2, 0, racine); goulot.scale.set(0.14, 0.25, 0.14);
  const bouchon = mesh(G.cyl, toon(0xff6a00), 0, 1.38, 0, racine); bouchon.scale.set(0.17, 0.14, 0.17);
  return { objet: racine, rayon: 0.4 };
}

// Le soleil de Sacha : quand on clique sur un zombie, il se transforme en soleil.
export function creerSoleil() {
  const g = new THREE.Group();
  const coeur = mesh(G.sphere, basic(0xffd21f), 0, 0, 0, g); coeur.scale.setScalar(0.55);
  const bord = basic(0xff9a1a);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = mesh(G.cone, bord, Math.cos(a) * 0.65, Math.sin(a) * 0.65, 0, g);
    r.scale.set(0.15, 0.3, 0.15); r.rotation.z = a - Math.PI / 2;
  }
  return g;
}

export const GEOS = G;
