import * as THREE from 'three';
import { MondeArcade } from './arcade.js';
import { mat, texCanvas } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { halo } from '../models/decor.js';
import { neon } from '../models/arcade.js';
import { flottants } from '../models/details.js';
import { FilmArcade } from '../scenes/arcade.js';

const VITESSE = 5.5, MONTE = 4.2;         // la flèche avance toute seule, et monte ou descend aussi vite que MONTE
const LONGUEUR = 215;                     // environ 40 secondes
const LARGE = [6.9, 5.1];                 // hauteur du chemin, au début et à la fin
const AMPLITUDE = 3;                      // le chemin monte et descend assez pour qu'on ne puisse pas aller tout droit
const MILIEU = 3, PIC = 0.7, RAYON = 0.26;
const TRAINEE = 14;

// Niveau 15 — la mini flèche (idée de Sacha, 24/12/2026). Gobo est rentré dans l'écran : il est devenu une petite flèche.
// Clic en haut de l'écran = elle monte, clic en bas = elle descend, et elle garde sa direction. Au bout, un rond la téléporte.
export class Fleche extends MondeArcade {
  static titre = 'La mini flèche';
  static icone = '➤';
  static consigne = 'Avec ta souris, <b>clique en haut ou en bas de l’écran</b> pour diriger la flèche.<br><b>Ne touche ni les lignes ni les pics</b>, et entre dans le rond, tout au bout !';
  static musique = 'ville';
  static clics = true;
  static film = FilmArcade;               // le petit film à voir avant ce niveau
  static choix = true;                    // après ce niveau : l'écran où on choisit son jeu

  creer() {
    const s = this.scene;
    this.lumiereArcade();
    this.fond = new THREE.Mesh(new THREE.PlaneGeometry(70, 34), new THREE.MeshBasicMaterial({ map: texCanvas(1024, 512, (x) => {
      const d = x.createLinearGradient(0, 0, 0, 512); d.addColorStop(0, '#1c0c5a'); d.addColorStop(1, '#5a1a8a'); x.fillStyle = d; x.fillRect(0, 0, 1024, 512);
      x.strokeStyle = 'rgba(150,110,255,.22)'; x.lineWidth = 2;
      const r = alea(18); // étoiles, planètes et petits monstres en pixels, tout au fond
      for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.6})`; const q = r() < 0.12 ? 4 : 2; x.fillRect(r() * 1024, r() * 512, q, q); }
      for (const [a, b, R, c] of [[180, 150, 46, '#ff6ab0'], [610, 360, 62, '#3aa8e8'], [880, 120, 34, '#ffb04a']]) { x.globalAlpha = 0.3; x.fillStyle = c; x.beginPath(); x.arc(a, b, R, 0, 7); x.fill(); x.globalAlpha = 0.16; x.fillStyle = '#fff'; for (let i = -2; i < 3; i++) x.fillRect(a - R * 0.8, b + i * R * 0.3, R * (1 + (i & 1) * 0.5), R * 0.1); x.globalAlpha = 1; }
      const M = ['..#..#..', '.######.', '##.##.##', '########', '.#.##.#.', '#......#'];
      for (const [a, b, c] of [[380, 90, '#8affc8'], [760, 250, '#ff8ad0'], [90, 380, '#ffe14d'], [450, 420, '#8ad8ff']]) { x.globalAlpha = 0.22; x.fillStyle = c; M.forEach((l, j) => [...l].forEach((q, i) => q === '#' && x.fillRect(a + i * 8, b + j * 8, 7, 7))); x.globalAlpha = 1; }
      for (let i = 0; i <= 1024; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 512); x.moveTo(0, i); x.lineTo(1024, i); x.stroke(); }
    }) }));
    this.fond.material.map.wrapS = THREE.RepeatWrapping; this.fond.position.set(0, MILIEU, -4); s.add(this.fond);
    this.tracer();

    const f = new THREE.Shape(); [[0.62, 0], [-0.42, 0.44], [-0.18, 0], [-0.42, -0.44]].forEach(([x, y], i) => f[i ? 'lineTo' : 'moveTo'](x, y));
    this.fleche = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).translate(0, 0, -0.1), mat(0xffd93d, { roughness: 0.3, emissive: 0xff9a00, emissiveIntensity: 0.5 }));
    this.fleche.position.set(0, MILIEU, 0); s.add(this.fleche);
    this.lueur = halo(0xffe14d, 2.4, 0, MILIEU, 0.3, 0.45); s.add(this.lueur);
    this.trainee = Array.from({ length: TRAINEE }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.05), neon(0xffe14d)); m.visible = false; s.add(m); return m; });
    this.coins = [[-3, MILIEU]];           // les endroits où elle a tourné

    // Gobo n'est pas là : c'est la flèche qu'on dirige
    this.hero.placer(0, 0, 0); this.hero.controle = false;
    this.hero.reglages({ saut: false });
    this.sens = 0; this.angle = 0; this.phase = 'vole';
    this.regarder();
  }

  // Le chemin : des lignes en zigzag, plus serrées vers la fin. On le dessine autour d'un trajet que la flèche peut suivre.
  tracer() {
    const s = this.scene, a = new Assemblage(), r = alea(24), pente = MONTE / VITESSE * 0.86;
    const M = [[-16, MILIEU], [12, MILIEU]];
    let x = 12, y = MILIEU, sens = 1;
    while (x < LONGUEUR - 22) {
      let l = 5 + r() * 5, ny = y + sens * l * pente;
      if (Math.abs(ny - MILIEU) > AMPLITUDE) { l = Math.max(2.5, (AMPLITUDE - sens * (y - MILIEU)) / pente); ny = y + sens * l * pente; }
      x += l; y = ny; M.push([x, y]); sens = -sens;
      if (r() < 0.22) { x += 4; M.push([x, y]); }                       // un petit bout tout droit pour souffler
    }
    M.push([LONGUEUR - 11, MILIEU], [LONGUEUR, MILIEU], [LONGUEUR + 2, MILIEU], [LONGUEUR + 22, MILIEU]);
    this.milieu = M;
    this.demi = M.map(([q], i) => i >= M.length - 2 ? 1.7 : THREE.MathUtils.lerp(...LARGE, Math.max(0, Math.min(1, q / LONGUEUR))) / 2);
    this.pics = [];
    // les murs du chemin : des briques de circuits qui brillent un peu
    const circuits = (fond, trait) => { const t = texCanvas(512, 512, (g) => {
      const q = alea(31); g.fillStyle = fond; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) { g.fillStyle = `rgba(255,255,255,${q() * 0.07})`; g.fillRect(i * 64 + 2, k * 64 + 2, 60, 60); }
      g.strokeStyle = trait; g.fillStyle = trait; g.lineWidth = 3; g.globalAlpha = 0.5;
      for (let i = 0; i < 24; i++) { const a = 32 + ((q() * 7) | 0) * 64, b = 32 + ((q() * 7) | 0) * 64, d = q() < 0.5 ? 64 : -64, l = ((q() * 2) | 0) * 32 + 32; g.beginPath(); g.moveTo(a, b); g.lineTo(a + l, b); g.lineTo(a + l + 24, b + d * 0.375); g.stroke(); g.beginPath(); g.arc(a, b, 6, 0, 7); g.fill(); g.strokeRect(a + l + 19, b + d * 0.375 - 5, 10, 10); }
    }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 7, 1 / 7); t.anisotropy = 8; return t; };
    const blanc = mat(0xf2f4ff, { roughness: 0.3, emissive: 0x8a7aff, emissiveIntensity: 0.35 });
    for (const k of [-1, 1]) {
      const L = M.map(([q, h], i) => [q, h + k * this.demi[i]]), ligne = neon(k > 0 ? 0xff4fa8 : 0x3ad8ff), f = new THREE.Shape();
      L.forEach(([q, h], i) => f[i ? 'lineTo' : 'moveTo'](q, h)); f.lineTo(LONGUEUR + 22, MILIEU + k * 13); f.lineTo(-16, MILIEU + k * 13);
      const plein = new THREE.Mesh(new THREE.ShapeGeometry(f), new THREE.MeshBasicMaterial({ map: k > 0 ? circuits('#3a1266', '#ff6ab8') : circuits('#14207a', '#4ad8ff'), side: THREE.DoubleSide })); plein.position.z = -0.3; s.add(plein);
      for (let i = 0; i < L.length - 1; i++) {
        const [p, q] = [L[i], L[i + 1]], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
        a.ajouter(bloc(d + 0.1, 0.16, 0.4, 0.05), ligne, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0, { rz: an });
        a.ajouter(new THREE.SphereGeometry(0.2, 14, 10), blanc, q[0], q[1], 0.05); a.ajouter(bloc(d, 0.05, 0.06, 0.01), ligne, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + k * 0.42, -0.05, { rz: an });
        // trois pics au milieu d'un trait, une fois en haut, une fois en bas
        if (i < 2 || i > L.length - 6 || d < 3.4 || (i + (k > 0 ? 1 : 0)) % 2) continue;
        for (let z = -1; z < 2; z++) {
          const u = 0.5 + z * 0.5 / d, bx = p[0] + dx * u, by = p[1] + dy * u, nx = Math.sin(an) * k, ny = -Math.cos(an) * k;
          a.ajouter(new THREE.ConeGeometry(0.24, PIC, 4), blanc, bx + nx * PIC / 2, by + ny * PIC / 2, 0, { rz: an + (k > 0 ? Math.PI : 0) });
          this.pics.push([bx, by, bx + nx * PIC, by + ny * PIC]);
        }
      }
    }
    s.add(a.finir({ ombres: false }));
    s.add(flottants(420, { zone: [LONGUEUR + 40, 13, 3], centre: [LONGUEUR / 2, MILIEU, -1.8], taille: 0.07, couleurs: [0x3ad8ff, 0xff7ac8], vitesse: [-0.8, 0.1, 0], scintille: 0.6, force: 1.2 }));
    // le rond qui téléporte
    this.rond = new THREE.Group(); this.rond.position.set(LONGUEUR + 3, MILIEU, 0); s.add(this.rond);
    for (const [R, c] of [[1.35, 0x5affc0], [1.02, 0xffffff]]) this.rond.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.1, 14, 60), neon(c)));
    const d = new THREE.Mesh(new THREE.CircleGeometry(1.02, 40), new THREE.MeshBasicMaterial({ color: 0x2fd0a0, transparent: true, opacity: 0.6 })); d.position.z = -0.05; this.rond.add(d);
    this.rond.add(halo(0x5affc0, 6, 0, 0, 0.2, 0.6));
  }

  // Le milieu et la demi-hauteur du chemin à l'endroit x.
  chemin(x) {
    const M = this.milieu; let i = this.iChemin || 0;
    while (i < M.length - 2 && M[i + 1][0] < x) i++;
    while (i > 0 && M[i][0] > x) i--;
    this.iChemin = i;
    const u = (x - M[i][0]) / (M[i + 1][0] - M[i][0]);
    return [M[i][1] + (M[i + 1][1] - M[i][1]) * u, this.demi[i] + (this.demi[i + 1] - this.demi[i]) * u];
  }

  touche(x, y) {
    const [m, d] = this.chemin(x);
    if (Math.abs(y - m) > d - RAYON - 0.08) return true;
    return this.pics.some(([ax, ay, bx, by]) => {
      if (Math.abs(ax - x) > 1.5) return false;
      const dx = bx - ax, dy = by - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(ax + dx * u - x, ay + dy * u - y) < RAYON + 0.12 * (1 - u);
    });
  }

  regarder() {
    const x = this.fleche.position.x + 4.5;
    this.placerCamera(new THREE.Vector3(x, MILIEU + 1.1, 17.5), new THREE.Vector3(x, MILIEU + 1.1, 0));
    this.fond.position.x = x; this.fond.material.map.offset.x = (x * 0.4 / 70) % 1;
    this.ombresSur(x, 0, 0);
  }

  demarrer() { this.hud.etiquette('Clique en haut ou en bas de l’écran', 'Ne touche ni les lignes ni les pics avec la flèche'); this.barre(); }
  barre() { this.hud.boss(Math.min(LONGUEUR, this.fleche.position.x), LONGUEUR, 'PARCOURS'); }

  tourner(sens) {
    if (this.phase !== 'vole' || sens === this.sens) return;
    this.sens = sens;
    this.coins.push([this.fleche.position.x, this.fleche.position.y]);
    if (this.coins.length > TRAINEE) this.coins.shift();
    this.audio.bip({ type: 'square', f1: sens > 0 ? 440 : 392, f2: sens > 0 ? 660 : 262, duree: 0.09, volume: 0.13 });
  }

  clic() { this.tourner(this.game.input.clicks.at(-1).y >= 0 ? 1 : -1); }

  casser() {
    this.phase = 'casse';
    const p = this.fleche.position;
    this.fx.jet(p, { n: 40, couleurs: [0xffe14d, 0xff8a2a, 0xffffff], vitesse: 6 });
    this.fleche.visible = this.lueur.visible = false;
    this.perdre('La flèche a touché une ligne');
  }

  update(dt) {
    const f = this.fleche.position, i = this.game.input;
    this.rond.rotation.z += dt; this.rond.scale.setScalar(1 + Math.sin(performance.now() / 160) * 0.05);
    if (this.enJeu && this.phase === 'vole') {
      if (i.haut !== i.bas) this.tourner(i.haut ? 1 : -1);              // au clavier aussi : Z et S
      f.x += VITESSE * dt; f.y += this.sens * MONTE * dt;
      if (this.touche(f.x, f.y)) this.casser();
      else if (f.x > LONGUEUR) { this.phase = 'aspire'; this.t = 0; this.depart = f.clone(); this.hud.boss(null); this.hud.objectif(''); this.audio.bip({ type: 'sine', f1: 200, f2: 1400, duree: 0.6, volume: 0.35 }); }
      else this.barre();
    } else if (this.phase === 'aspire') {
      const k = Math.min(1, this.t += dt / 0.6);
      f.lerpVectors(this.depart, this.rond.position, k); this.fleche.scale.setScalar(1 - k * 0.9); this.fleche.rotation.z += dt * 18;
      if (k === 1 && !this.fini) {
        this.fini = true; this.fleche.visible = this.lueur.visible = false;
        this.fx.jet(f, { n: 40, couleurs: [0x5affc0, 0xffffff, 0xffe14d], vitesse: 6 });
        this.ajouterScore(10, f); this.gagner({ message: 'Téléportation !', saut: false, delai: 1.2 });
      }
    }
    if (this.phase === 'vole') { this.angle += (Math.atan2(this.sens * MONTE, VITESSE) - this.angle) * Math.min(1, dt * 22); this.fleche.rotation.z = this.angle; }
    this.lueur.position.set(f.x, f.y, 0.3);
    // la traînée jaune
    this.trainee.forEach((m, k) => {
      const p = this.coins[k], q = this.coins[k + 1] || (p && [f.x, f.y]);
      m.visible = !!p && this.phase === 'vole';
      if (!m.visible) return;
      const dx = q[0] - p[0], dy = q[1] - p[1]; m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -0.12); m.rotation.z = Math.atan2(dy, dx); m.scale.x = Math.hypot(dx, dy) + 0.05;
    });
    this.regarder();
  }
}
