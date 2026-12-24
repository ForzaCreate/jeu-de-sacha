import * as THREE from 'three';
import { Niveau } from '../levels/niveau.js';
import { mat, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { halo, T } from '../models/decor.js';
import { creerBorne, neon } from '../models/arcade.js';
import { cadre, flottants, plante } from '../models/details.js';
import { entre, melange } from '../models/objets.js';

const L = 512, H = 400;                                                   // taille de l'écran des bornes
const FIN = 13.4, CUBES = 70;
const entre01 = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const mel = (p, q, k) => p.map((v, i) => melange(v, q[i], k));

// ---------------------------------------------------------------- les dessins sur les écrans
const fond = (x, c) => { x.fillStyle = c; x.fillRect(0, 0, L, H); };
const miniGobo = (x, a, b) => {
  x.fillStyle = '#ffc21a'; x.beginPath(); x.moveTo(a, b - 60); x.quadraticCurveTo(a + 52, b + 20, a + 28, b + 44); x.lineTo(a - 28, b + 44); x.quadraticCurveTo(a - 52, b + 20, a, b - 60); x.fill();
  x.fillStyle = '#111'; x.fillRect(a - 14, b + 6, 9, 12); x.fillRect(a + 8, b + 6, 9, 12);
};
const miniMonstre = (x, a, b, c) => { x.fillStyle = c; x.fillRect(a, b, 60, 60); x.fillRect(a - 14, b + 60, 30, 22); x.fillRect(a + 44, b + 60, 30, 22); x.fillStyle = '#fff'; x.fillRect(a + 8, b + 16, 14, 16); x.fillRect(a + 36, b + 16, 14, 16); };
const triangle = (x, ...p) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, b)); x.fill(); };
const rond = (x, a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };

// Les bornes nommées par Sacha : [place, couleur, dessin, enseigne…]
const BORNES = [
  [-7.2, 0x2fae8a, (x) => {
    fond(x, '#2a0a14'); x.fillStyle = '#6a3a2a'; triangle(x, [120, 400], [270, 150], [350, 150], [500, 400]);
    x.fillStyle = '#ff6a1a'; x.fillRect(270, 146, 80, 18); x.fillRect(296, 150, 26, 130); for (const [a, b] of [[250, 80], [310, 40], [380, 90], [420, 40], [200, 40]]) rond(x, a, b, 20);
    miniGobo(x, 80, 330);
  }, 'ATTENTION À L’ÉRUPTION', 'DE VOLCAN ! ESSAYE', 'DE NE PAS MOURIR'],
  [-3.6, 0xe0662f, (x) => {
    fond(x, '#2a1206'); x.fillStyle = '#8a4a1a'; x.fillRect(0, 330, L, 70); x.fillStyle = '#ff5a3a'; for (const [a, h] of [[270, 90], [330, 140], [420, 110]]) triangle(x, [a, 330], [a + 35, 330 - h], [a + 70, 330]);
    x.fillStyle = '#d8d2e8'; rond(x, 300, 100, 38); rond(x, 440, 70, 30); miniGobo(x, 130, 270);
  }, 'ESQUIVE', 'LES OBSTACLES'],
  [3.6, 0x2f7fe0, (x) => {
    fond(x, '#08184a'); x.fillStyle = '#3ab0ff'; x.fillRect(0, 340, L, 60); miniMonstre(x, 240, 258, '#b04aff'); miniMonstre(x, 390, 258, '#ff4a7a'); miniGobo(x, 170, 150);
    x.strokeStyle = '#fff'; x.setLineDash([12, 12]); x.lineWidth = 6; x.beginPath(); x.arc(270, 330, 190, 3.3, 5.9); x.stroke();
  }, 'SAUTE ET NE TOUCHE', 'PAS LES MONSTRES'],
  [7.2, 0xc03a8a, (x) => {
    fond(x, '#3a0a28'); x.fillStyle = '#ff8ad0'; x.fillRect(0, 350, L, 50); x.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) triangle(x, [220 + i * 62, 350], [250 + i * 62, 250], [280 + i * 62, 350]);
    for (let i = 0; i < 8; i++) triangle(x, [i * 64, 0], [32 + i * 64, 70], [64 + i * 64, 0]);
    miniGobo(x, 130, 305);
  }, 'ATTENTION ! IL NE FAUT', 'PAS TOUCHER LES PICS'],
];

// Le jeu de la flèche sur l'écran de la borne violette. d = distance parcourue, gobo = 0 à 1 : Gobo devient la flèche.
const PX = [0, 150, 260, 420, 540, 700, 790, 930, 1060, 1200, 1300, 1440], PY = [200, 130, 240, 150, 270, 140, 230, 120, 250, 170, 260, 200];
const route = (u) => { u = ((u % 1440) + 1440) % 1440; let i = 0; while (PX[i + 1] < u) i++; return PY[i] + (PY[i + 1] - PY[i]) * (u - PX[i]) / (PX[i + 1] - PX[i]); };
function dessinerJeu(x, d, gobo) {
  fond(x, '#12083a');
  x.strokeStyle = 'rgba(140,100,255,.25)'; x.lineWidth = 2;
  for (let i = -(d * 0.5 % 40); i < L; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (const k of [-1, 1]) {
    const bord = k < 0 ? 0 : H;
    x.fillStyle = k < 0 ? '#4a1266' : '#142a8a'; x.beginPath(); x.moveTo(0, bord); for (let i = 0; i <= L; i += 6) x.lineTo(i, route(d + i) + k * 82); x.lineTo(L, bord); x.fill();
    x.strokeStyle = k < 0 ? '#ff4fa8' : '#3ad8ff'; x.lineWidth = 9; x.beginPath(); for (let i = 0; i <= L; i += 6) x[i ? 'lineTo' : 'moveTo'](i, route(d + i) + k * 82); x.stroke();
    x.fillStyle = '#fff';
    for (let q = Math.floor(d / 180) * 180; q < d + L + 180; q += 180) for (let z = 0; z < 3; z++) { const a = q + (k < 0 ? 90 : 0) + z * 22 - d, b = route(a + d) + k * 80; triangle(x, [a - 11, b], [a, b - k * 30], [a + 11, b]); }
  }
  const A = 190;
  x.strokeStyle = '#ffe14d'; x.lineWidth = 7; x.beginPath(); for (let i = 20; i <= A; i += 5) x[i > 20 ? 'lineTo' : 'moveTo'](i, route(d + i)); x.stroke();
  x.save(); x.translate(A, route(d + A));
  if (gobo > 0) { const e = 1 + Math.sin(gobo * 3.1) * 1.2; x.scale(e, e); }
  if (gobo > 0 && gobo < 0.5) { x.scale(0.8, 0.8); miniGobo(x, 0, 0); } else {
    x.rotate(Math.atan2(route(d + A + 6) - route(d + A - 6), 12)); x.fillStyle = '#ffd93d'; x.strokeStyle = '#fff'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(34, 0); x.lineTo(-22, -22); x.lineTo(-9, 0); x.lineTo(-22, 22); x.closePath(); x.fill(); x.stroke();
  }
  x.restore();
}
// L'image qui bugue : des barres de couleur et des morceaux d'image décalés.
function brouiller(x, force) {
  const r = Math.random;
  for (let i = 0; i < 60 * force; i++) { x.fillStyle = ['#ff2f8a', '#3affd0', '#fff', '#ffe14d', '#5a3aff', '#0a0a1a'][Math.floor(r() * 6)]; x.fillRect(r() * L - 60, r() * H, 30 + r() * 240, 4 + r() * 24); }
  for (let i = 0; i < 5 * force; i++) { const y = r() * 340; x.drawImage(x.canvas, 0, y, L, 50, (r() - 0.5) * 160, y + (r() - 0.5) * 20, L, 50); }
}

// Le petit film avant la mini flèche (idée de Sacha, 24/12/2026) : Gobo joue à la borne violette, « Oh ! J'ai un peu cassé
// la machine ! », l'écran bugue, Gobo est aspiré dedans et devient une flèche. Espace = passer.
export class FilmArcade extends Niveau {
  creer() {
    const s = this.scene, a = new Assemblage();
    this.ciel({ haut: '#1a1040', milieu: '#2a1a5c', bas: '#3a2470', sol: '#1c1440', soleil: [-5, 7, -6], nuages: 0 });
    this.lumieres({ ambiance: 0.95, ciel: 0xb8a8ff, sol: 0x402a70, douce: 0.6, soleil: 0xffe6d0, force: 2.8, dir: [-4, 9, 9], zone: 30 });
    a.ajouter(bloc(50, 14, 0.5, 0, T.enduit), mat(0x4a3590, { tex: 'enduit', relief: 0.7 }), 0, 7, -6);
    // une moquette de salle de jeux : zigzags, ronds et étoiles
    const tapis = texCanvas(512, 512, (g) => {
      const r = alea(14); g.fillStyle = '#2a1c62'; g.fillRect(0, 0, 512, 512); g.lineCap = 'round';
      for (let i = 0; i < 46; i++) { const x = 30 + r() * 440, y = 30 + r() * 440, c = ['#ff4fa8', '#3ad8ff', '#ffe14d', '#7a5aff'][i % 4]; g.strokeStyle = g.fillStyle = c; g.globalAlpha = 0.65; g.lineWidth = 5; g.beginPath(); if (i % 3 === 0) { g.arc(x, y, 10 + r() * 9, 0, 7); g.stroke(); } else if (i % 3 === 1) { g.moveTo(x, y); for (let k = 1; k < 5; k++) g.lineTo(x + k * 12, y + (k % 2 ? 13 : 0)); g.stroke(); } else { g.arc(x, y, 4 + r() * 5, 0, 7); g.fill(); } }
      g.globalAlpha = 1; for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,20,.12)'; g.fillRect(r() * 512, r() * 512, 2, 5); }
    }); tapis.wrapS = tapis.wrapT = THREE.RepeatWrapping; tapis.anisotropy = 8;
    a.ajouter(bloc(50, 0.6, 26, 0, 5), new THREE.MeshStandardMaterial({ map: tapis, roughness: 0.95 }), 0, -0.3, 6);
    // affiches de jeux, tabourets, plantes et lumières qui flottent
    [[-10.4, '#ff4fa8', 'NIVEAU 99'], [-5.4, '#3ad8ff', 'SUPER SCORE'], [5.4, '#ffe14d', 'BONUS !'], [10.4, '#5affc0', 'JOUE ENCORE']].forEach(([x, c, texte], i) => { const q = cadre(2.6, 1.5, (g, l, h) => { g.fillStyle = '#160c3c'; g.fillRect(0, 0, l, h); g.fillStyle = c; for (let k = 0; k < 24; k++) g.fillRect((k * 53) % l, (k * 37) % h, 6, 6); miniGobo(g, l * (0.25 + (i % 2) * 0.5), 110); g.font = '700 46px Fredoka, sans-serif'; g.textAlign = 'center'; g.fillText(texte, l / 2, h - 24); }, 0x2a1c62); q.position.set(x, 7.6, -5.65); s.add(q); });
    const assise = mat(0xff4f8a, { roughness: 0.4 }), chrome = mat(0xcfd6e8, { metalness: 0.8, roughness: 0.25 });
    for (const x of [-7.2, -3.6, 3.6, 7.2]) { a.ajouter(new THREE.CylinderGeometry(0.46, 0.46, 0.18, 30), assise, x + 0.2, 1.1, -2.3); a.ajouter(new THREE.CylinderGeometry(0.48, 0.48, 0.05, 30), chrome, x + 0.2, 0.99, -2.3); a.ajouter(new THREE.CylinderGeometry(0.07, 0.07, 1, 14), chrome, x + 0.2, 0.5, -2.3); a.ajouter(new THREE.CylinderGeometry(0.36, 0.4, 0.06, 30), chrome, x + 0.2, 0.03, -2.3); }
    plante(a, -9.8, -4.6, { h: 1.7, pot: 0xff4fa8 }); plante(a, 9.8, -4.6, { h: 1.7, pot: 0x3ad8ff, graine: 8 });
    s.add(flottants(110, { zone: [24, 8, 8], centre: [0, 4, -1.5], taille: 0.05, couleurs: [0xff8ad0, 0x8adfff], vitesse: [0.06, 0.08, 0], force: 0.9 }));
    a.ajouter(bloc(50, 0.12, 0.12, 0.03), neon(0xff4fa8), 0, 5.6, -5.7); a.ajouter(bloc(50, 0.12, 0.12, 0.03), neon(0x3ad8ff), 0, 6.1, -5.7);
    a.ajouter(bloc(50, 0.3, 0.5, 0.05), mat(0x241858), 0, 0.15, -5.6);
    s.add(a.finir());
    const poser = (x, ...b) => { const q = creerBorne(...b); q.objet.position.set(x, 0, -4.65); s.add(q.objet); return q; };
    for (const [x, ...b] of BORNES) poser(x, ...b);
    const violette = poser(0, 0x7a35d0, (x) => { this.x = x; dessinerJeu(x, 0, 0); }, 'FLÈCHE');
    this.image = violette.ecran.material.map;
    this.halo = halo(0x5affe0, 1, 0, 2.7, -3.9, 1); s.add(this.halo);
    // les petits cubes de couleur qui sortent de l'écran, puis que l'écran avale
    const r = alea(6);
    this.cubes = new THREE.InstancedMesh(bloc(0.13, 0.13, 0.13, 0), new THREE.MeshBasicMaterial(), CUBES); this.cubes.frustumCulled = false; s.add(this.cubes);
    const c = new THREE.Color();
    this.infos = Array.from({ length: CUBES }, (_, i) => { this.cubes.setColorAt(i, c.set([0xff2f8a, 0x3affd0, 0xffe14d, 0x7a5aff][i % 4]).multiplyScalar(1.4)); return { a: r() * 6.3, p: r(), v: 0.6 + r() * 0.8, k: 0.5 + r() }; });
    this.tmp = new THREE.Object3D();
    s.add(this.hero.objet);
    this.hero.placer(-0.55, 0, -2.75, 2.95);
    this.eclair = document.getElementById('eclair');
    this.t = 0;
    this.audio.arreterMusique();
    this.jouer(0);
  }

  detruire() {
    const h = this.hero; h.objet.rotation.set(0, 0, 0); h.objet.rotation.order = 'XYZ'; h.objet.scale.setScalar(1); h.modele.ombre.visible = true; h.modele.etonne(false);
    this.eclair.style.opacity = 0;
    super.detruire();
  }

  lancer(apres) { this.apresFilm = apres; this.marche = true; }
  passer() { if (this.t > 0.3) this.finir(); }
  finir() { const f = this.apresFilm; this.apresFilm = null; if (f) f(); }

  update(dt) {
    if (!this.marche) return;
    const avant = this.t; this.t += dt;
    this.sons(avant, this.t);
    this.jouer(dt);
    if (this.t >= FIN) this.finir();
  }

  sons(avant, t) {
    const moment = (x) => avant < x && t >= x, A = this.audio, note = (f) => A.bip({ type: 'square', f1: f, duree: 0.13, volume: 0.09 });
    const i = Math.floor(t / 0.2); if (t < 4.8 && i !== Math.floor(avant / 0.2)) note([330, 392, 494, 392, 440, 523, 392, 330][i % 8]);
    for (const x of [5, 5.25, 5.6, 6.4, 7.3, 8.1]) if (moment(x)) { A.bruit({ duree: 0.18, volume: 0.25, filtre: 5000 }); A.bip({ type: 'sawtooth', f1: 900, f2: 200, duree: 0.15, volume: 0.12 }); }
    if (moment(5.5)) A.sfx('surprise');
    if (moment(6.1)) this.hud.bulle(this.hero.objet, 'Oh ! J’ai un peu cassé la machine !', 2.5, 2.5);
    if (moment(8.6)) A.bip({ type: 'sine', f1: 120, f2: 900, duree: 2.4, volume: 0.35 });
    if (moment(11.05)) A.bip({ type: 'sine', f1: 1200, f2: 300, duree: 0.5, volume: 0.35 });
    if (moment(12)) A.sfx('porte');
  }

  jouer(dt) {
    const t = this.t, h = this.hero, o = h.objet;
    // l'écran
    if (t < 11.35) dessinerJeu(this.x, Math.min(t, 6) * 190, 0); else dessinerJeu(this.x, 1140 + (t - 11.35) * 150, Math.max(0.001, entre01(11.4, 12.6, t)));
    const bug = t < 5 ? 0 : t < 8.4 ? 0.25 + 0.75 * entre(5, 6.2, t) : t < 11.35 ? 1 : 1 - entre01(11.35, 11.8, t);
    if (bug > 0) brouiller(this.x, bug);
    this.image.needsUpdate = true;
    // Gobo : il joue, sursaute, puis l'écran l'aspire
    const u = entre01(8.7, 11.1, t), e = u * u * (3 - 2 * u), recule = entre(5.5, 6.1, t), saut = t > 5.5 && t < 6.1 ? Math.sin(entre01(5.5, 6.1, t) * Math.PI) * 0.7 : 0;
    o.visible = u < 1; h.modele.etonne(t > 5.4); h.modele.ombre.visible = u <= 0; h.modele.ombre.position.y = 0.02 - saut;
    h.modele.anim(dt, u > 0 ? { enLair: true, vy: 6 } : { vitesse: t < 5 ? 1.2 : 0, enLair: saut > 0, vy: 3 });
    const p = mel([-0.55, 0, -2.75], [-1.5, 0, -1.7], recule);
    o.rotation.order = 'YXZ';
    if (u > 0) {
      const m = entre(8.7, 9.5, t), an = u * u * 7, q = 1 - 0.9 * entre(10, 11.1, t);
      o.position.set(melange(p[0], 0, e) + Math.sin(an) * 0.7 * (1 - e) * m, 2.55 * e + Math.sin(u * Math.PI) * 0.3, melange(p[2], -4.15, e));
      o.rotation.set(0, 0.35 + 0.4 * m, -1.15 * m - Math.sin(u * Math.PI * 3) * 0.35 * m);
      o.scale.set(q * (1 - 0.12 * m), q * (1 + 0.2 * m), q * (1 - 0.12 * m));
    } else { o.position.set(p[0], saut, p[2]); o.rotation.set(0, melange(2.95, 0.35, recule), t < 5 ? Math.sin(t * 5) * 0.07 : 0); }
    // la lumière et les petits cubes
    const aspire = entre(8.3, 9, t) * (1 - entre01(11.1, 11.4, t)), jaillit = entre01(5.2, 5.6, t) * (1 - entre01(6.6, 7.2, t));
    this.halo.visible = aspire + jaillit > 0; this.halo.scale.setScalar(3 + aspire * 4 + Math.sin(t * 20) * 0.3); this.halo.material.opacity = 0.35 * jaillit + 0.6 * aspire;
    this.cubes.visible = aspire > 0 || jaillit > 0.05;
    if (this.cubes.visible) {
      this.infos.forEach((c, i) => {
        const k = aspire > 0 ? 1 - ((c.p + t * c.v * 0.7) % 1) : (c.p + t * c.v) % 1, an = c.a + (aspire > 0 ? t * 3 : 0), ra = 0.25 + k * 1.5, d = this.tmp;
        d.position.set(Math.cos(an) * ra, 2.65 + Math.sin(an) * ra * 0.9 - (aspire > 0 ? 0 : k * k * 1.5), -4 + k * 2.2); d.rotation.set(t * 3 + c.a, t * 2, 0);
        d.scale.setScalar(aspire > 0 || k < 0.8 ? c.k * (aspire > 0 ? aspire : 1) * Math.min(1, k * 4 + 0.1) : 0); d.updateMatrix(); this.cubes.setMatrixAt(i, d.matrix);
      });
      this.cubes.instanceMatrix.needsUpdate = true;
    }
    this.eclair.style.opacity = t > 10.95 && t < 11.6 ? (t < 11.15 ? entre01(10.95, 11.15, t) : 1 - entre01(11.15, 11.6, t)) * 0.9 : 0;
    // la caméra : toute la salle, puis l'écran par-dessus l'épaule de Gobo, puis Gobo, puis dans l'écran
    const A = [[0.9, 3.8, 7.6], [0.35, 2.5, -4]], B = [[0.75, 3.5, 0.5], [0.05, 2.65, -4.3]], C = [[0.7, 3.2, 3.6], [-0.45, 2.45, -4]], D = [[0, 2.95, -2.15], [0, 2.68, -4.4]];
    const k1 = entre(0.6, 2.6, t), k2 = entre(5.1, 6, t), k3 = entre(11.1, 12.4, t), vue = (i) => mel(mel(mel(A[i], B[i], k1), C[i], k2), D[i], k3), pos = vue(0), tr = 0.03 * jaillit + 0.02 * aspire;
    this.placerCamera(new THREE.Vector3(pos[0] + Math.sin(t * 61) * tr, pos[1] + Math.sin(t * 47) * tr, pos[2]), new THREE.Vector3(...vue(1)));
  }
}
