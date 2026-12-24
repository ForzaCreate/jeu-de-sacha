import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { paroi } from './salle.js';
import { mat, mesh, ombre } from '../engine/materials.js';
import { Assemblage, bloc } from '../engine/formes.js';
import { alea } from '../engine/textures.js';
import { halo, lave, pierre, T } from '../models/decor.js';
import { chaine, chutes, cristaux, flammes, flottants, gravats, lanterne, os, racines, tonneau, toiles, caisse } from '../models/details.js';
import { creerGiga } from '../models/personnages.js';
import { creerBoulePics } from '../models/objets.js';

// Le souterrain, de gauche à droite
const PETITES = [-15.6, -12.6, -9.6];                                  // petites boules à pics
const PLANCHE = { x0: -4.7, x1: 1.7, y0: 3.5, y1: 3.9 };          // l'abri : on passe dessous
const PIERRE = { x0: 4.6, x1: 7.3, y0: 0, y1: 1.1 }, PIERRE_BOUTON = { x0: 7.9, x1: 10.5, y0: 0, y1: 2.0 };
const BOUTON = 9.2, PIC = { x0: 12.1, x1: 13.7, y0: 0, y1: 1.7 };
const TROU = 11, BOUT = 19.6;                                     // entre les deux, le sol va s'écrouler
const CHUTE = 26;                                                 // vitesse à laquelle les boules accélèrent

// Niveau 8 — le souterrain (idée de Sacha, 22/12/2026) : des boules à pics tombent du plafond, la planche sert d'abri,
// le bouton rouge fait tomber un grand pic, et quand Gobo descend dessus, le sol s'écroule.
export class Souterrain extends Niveau {
  static titre = 'Le souterrain';
  static icone = '⛏️';
  static consigne = '<b>Attention, des boules à pics tombent du plafond !</b><br>Quand une boule tremble, elle va tomber. La planche te protège.<br>Saute ensuite sur le <b>bouton rouge</b>.';
  static musique = 'volcan';

  creer() {
    const s = this.scene, r = alea(77);
    this.ciel({ haut: '#2a2348', milieu: '#57477f', bas: '#a0603c', sol: '#c04a10', soleil: [-3, 6, 8], nuages: 0.2, cNuage: '#6a5a90', cOmbre: '#3a3060' }).dome.visible = false;
    s.background = new THREE.Color(0x120e1e);
    this.lumieres({ ambiance: 0.8, ciel: 0xb9b0ff, sol: 0xff7a30, douce: 0.9, soleil: 0xffe9d0, force: 2.1, dir: [-3, 9, 7], zone: 46 });
    const roche = mat(0x8d7b92, { tex: 'roche', relief: 1.6, roughness: 0.95 }), solM = mat(0xa58a78, { tex: 'roche', relief: 1.5, roughness: 0.95 });
    const mur = mat(0x6e5a66, { tex: 'roche', relief: 1.6 }), fer = mat(0x868da6, { metalness: 0.7, roughness: 0.35 }), acier = mat(0xdfe3ee, { metalness: 0.5, roughness: 0.3 });

    // La grotte : paroi du fond, plafond avec ses stalactites, murs des côtés
    const fond = paroi(80, 46, roche, 1); fond.position.set(0, -10, -5); s.add(fond);
    const haut = new Assemblage();
    haut.ajouter(bloc(80, 5, 9, 0.3, T.roche), mur, 0, 11, -1);
    for (let i = 0; i < 60; i++) { const k = 0.5 + r() * 1.5; haut.ajouter(new THREE.ConeGeometry(0.28 + k * 0.22, k * 1.5, 9), mur, -24 + r() * 48, 8.6 - k * 0.7, -4 + r() * 2.6, { rx: Math.PI }); }
    racines(haut, Array.from({ length: 16 }, () => [-23 + r() * 42, 8.7, -3.6 + r() * 1.6, 1.2 + r() * 2.2]));
    s.add(haut.finir({ ombres: false }));
    const a = new Assemblage();
    a.ajouter(bloc(3, 34, 9, 0.2, T.roche), mur, -21.5, -6, -1);
    a.ajouter(bloc(3, 34, 9, 0.2, T.roche), mur, BOUT + 1.5, -6, -1);
    a.ajouter(bloc(1.2, 22, 6.4, 0.15, T.roche), mur, TROU - 0.6, -12, -1);     // le mur qui protège Gobo de la lave
    a.ajouter(bloc(TROU + 20, 1.2, 6, 0.15, T.roche), solM, (TROU - 20) / 2, -0.6, -1);

    // La planche, tenue par une barre
    const mx = (PLANCHE.x0 + PLANCHE.x1) / 2;
    a.ajouter(new THREE.CylinderGeometry(0.16, 0.16, 5, 20), fer, mx, 6.3, -0.4);
    a.ajouter(bloc(PLANCHE.x1 - PLANCHE.x0, 0.4, 2.6, 0.08, T.bois), mat(0xb07a45, { tex: 'bois', relief: 1.4 }), mx, 3.7, 0);
    a.ajouter(new THREE.CylinderGeometry(0.62, 0.7, 0.22, 32), fer, BOUTON, PIERRE_BOUTON.y1 + 0.05, 0);
    this.detailler(a, r);
    s.add(a.finir());
    s.add(pierre(PIERRE, { ry: 0.4, dessous: 0.5 }), pierre(PIERRE_BOUTON, { ry: 1.4, dessous: 0.6 }));
    this.rouge = mesh(new THREE.SphereGeometry(0.5, 28, 14, 0, 7, 0, Math.PI / 2), mat(0xff1f30, { emissive: 0xff1020, emissiveIntensity: 0.7, roughness: 0.25 }), BOUTON, PIERRE_BOUTON.y1 + 0.14, 0, s);

    // La lave et ses petites vagues, bien enfermée entre les murs
    const l = TROU - 1.2 + 20, cx = (TROU - 1.2 - 20) / 2, fil = { echelle: 0.07, croute: 0.38, brouillard: false, houle: 0.22 };
    const nappe = new THREE.PlaneGeometry(l, 7, 160, 12).rotateX(-Math.PI / 2), face = new THREE.PlaneGeometry(l, 6, 160, 6).translate(0, -3, 0);
    for (const [g, axe] of [[nappe, 'getZ'], [face, 'getY']]) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i), p[axe](i)); }
    this.laves = [lave(nappe, fil), lave(face, { ...fil, croute: 0.44 })];
    this.laves[0].position.set(cx, -3.4, -1.2); this.laves[1].position.set(cx, -3.4, 2.3);
    s.add(...this.laves);
    for (const x of [-15, -7, 1, 8]) s.add(halo(0xff5a18, 13, x, -2.4, -3.6, 0.5));
    for (const [x, y, c] of [[-10, -1.8, 0xff6a1a], [5, -1.8, 0xff6a1a]]) { const p = new THREE.PointLight(c, 50, 16, 1.6); p.position.set(x, y, 1.5); s.add(p); }

    // Les boules : trois petites, et deux grosses au-dessus de la planche
    this.boules = [
      ...PETITES.map((x, i) => ({ x, y0: 6.7, R: 0.5, pose: 0.72, periode: 2.5, t: i * 0.85 })),
      { x: -3.4, y0: 6.2, R: 0.85, pose: PLANCHE.y1 + 1.15, periode: 4.2, t: 1.2, roule: -1 },
      { x: 0.4, y0: 6.2, R: 0.85, pose: PLANCHE.y1 + 1.15, periode: 4.2, t: 3.3, roule: 1 },
    ].map((b) => {
      const objet = creerBoulePics(b.R), tache = ombre(b.R * 1.3); s.add(objet, tache);
      return { ...b, objet, tache, depart: b.t, etat: 'attend', vx: 0, vy: 0 };
    });
    this.boules.forEach((b) => this.accrocher(b));

    // Le grand pic (la pointe en bas) attend dans le plafond
    this.pic = mesh(new THREE.ConeGeometry(0.85, 4, 28).rotateX(Math.PI), acier, (PIC.x0 + PIC.x1) / 2, 14, 0, s); this.pic.castShadow = true;

    // Le bout du sol est fait de morceaux : c'est lui qui s'écroulera
    this.morceaux = [];
    const n = 5, pas = (BOUT - TROU) / n;
    for (let i = 0; i < n; i++) for (const k of [0, 1]) {
      const p = k ? 2.6 : 3.4, m = mesh(bloc(pas + 0.02, 1.15, p, 0.07, T.roche), solM, TROU + (i + 0.5) * pas, -0.6, k ? 0.7 : -2.3, s);
      m.castShadow = m.receiveShadow = true;
      this.morceaux.push({ m, v: 0, attente: Math.abs(i - 0.5) * 0.07 + r() * 0.12, rx: (r() - 0.5) * 2.4, rz: (r() - 0.5) * 3 });
    }

    this.giga = creerGiga(); this.giga.objet.scale.setScalar(1.25); this.giga.objet.position.set(17.4, 0, 0); this.giga.objet.rotation.y = -0.6;
    s.add(this.giga.objet);

    s.add(this.hero.objet);
    this.hero.placer(-18.4, 0, 0, Math.PI / 2);
    this.solides = [PLANCHE, PIERRE, PIERRE_BOUTON];
    this.hero.reglages({ limites: { minX: -19.2, maxX: 15.4, minZ: 0, maxZ: 0 }, profondeur: false, poussieres: [0xd8c4b4, 0xb8a49a], solides: this.solides, sol: () => (this.effondre ? -60 : 0) });
    this.phase = 'route';
    this.regarder(null);
  }

  // Une vraie vieille mine : poutres, lanternes, chaînes, tonneaux, os, cristaux de roche qui scintillent,
  // et surtout de la terre qui tombe du plafond.
  detailler(a, r) {
    const s = this.scene, poutre = mat(0x7a5232, { tex: 'bois', relief: 1.8, roughness: 0.95 }), lampes = [];
    for (const x of [-17.2, -7.2, 3.1, 11.4]) { // les étais de bois
      for (const k of [-1, 1]) a.ajouter(bloc(0.42, 8.6, 0.42, 0.06, T.bois), poutre, x + k * 1.75, 4.3, -3.75, { rz: k * 0.03 });
      a.ajouter(bloc(4.6, 0.5, 0.5, 0.07, T.bois), poutre, x, 7.6, -3.7);
      for (const k of [-1, 1]) a.ajouter(bloc(0.24, 1.7, 0.24, 0.04, T.bois), poutre, x + k * 1.25, 6.9, -3.7, { rz: -k * 0.8 });
      lanterne(a, x, 5.4, -3.2, 1.9); lampes.push([x, 5.2, -3.2, 0.3]); s.add(halo(0xffb050, 5.5, x, 5.4, -3.1, 0.34));
    }
    s.add(flammes(lampes));
    tonneau(a, -19.4, 0, -2.9); tonneau(a, -14.4, 0, -3.1, { s: 0.9 }); tonneau(a, -13, 0, -2.7, { s: 0.85, couche: true, ry: 0.4 }); caisse(a, 5.9, 0, -3, 1.2, 0.2); caisse(a, 5.7, 1.2, -3.1, 0.8, 0.6); caisse(a, -5.6, 0, -3.2, 1.1, -0.2);
    for (const [x, z, ry] of [[-16.4, 1.2, 0.4], [-8, -2.4, 1.2], [3.4, 1.4, 2.2], [1.6, -2.8, 0.2]]) os(a, x, 0, z, ry, 1.1);
    for (const [x, n] of [[-11, 14], [-1.4, 9], [6.6, 17]]) chaine(a, x, 8.6, -2.9, n);
    // des rails de wagonnet, au fond
    const rail = mat(0x7c6a62, { metalness: 0.6, roughness: 0.5 });
    for (const z of [-1.55, -2.35]) a.ajouter(bloc(TROU + 19.5, 0.09, 0.1, 0.02), rail, (TROU - 20) / 2, 0.13, z);
    for (let x = -19.4; x < TROU - 0.6; x += 1.15) a.ajouter(bloc(0.34, 0.09, 1.35, 0.03, T.bois), poutre, x, 0.05, -1.95, { ry: (r() - 0.5) * 0.1 });

    const cr = (n, f) => Array.from({ length: n }, () => ({ ry: r() * 6, ...f() }));
    // au fond, le long du mur, au plafond et tout petits devant : jamais assez grands pour cacher les boules
    const sol = (n, t, u) => cr(n, () => ({ x: -19.4 + r() * 30.2, y: -0.04, z: -3.9 + r() * 0.8, s: t + r() * r() * u, rx: 0.1, rz: (r() - 0.5) * 0.35 }));
    const mur = (n) => cr(n, () => ({ x: -20 + r() * 38, y: 1.4 + r() * 5.8, z: -4.7, s: 0.3 + r() * 0.42, rx: 1.15 + r() * 0.3, rz: (r() - 0.5) * 1.2 }));
    const devant = (n) => cr(n, () => ({ x: -19 + r() * 29.4, y: -0.02, z: 1.5 + r() * 0.35, s: 0.16 + r() * 0.16, rz: (r() - 0.5) * 0.4 }));
    const plafond = (n) => cr(n, () => ({ x: -19 + r() * 36, y: 8.55, z: -3.9 + r() * 1.6, s: 0.4 + r() * 0.5, rx: Math.PI, rz: (r() - 0.5) * 0.3 }));
    const bleus = [...sol(24, 0.36, 0.7), ...mur(9), ...devant(8), ...plafond(5)], violets = [...sol(17, 0.34, 0.6), ...mur(17), ...devant(7), ...plafond(6)], blancs = [...sol(12, 0.28, 0.4), ...mur(7), ...devant(6)];
    s.add(cristaux(bleus, 0x1e8cff, { graine: 91 }), cristaux(violets, 0x8f35ff, { graine: 131, lueur: 1.15 }), cristaux(blancs, 0xa8ccff, { graine: 171, lueur: 0.6, force: 0.14 }));
    // la roche d'où ils sortent
    const lit = [...bleus, ...violets, ...blancs].filter((p) => p.y < 0).flatMap((p) => Array.from({ length: 5 }, (_, k) => ({ x: p.x + Math.cos(k * 1.26) * 0.5 * p.s, y: -0.02, z: p.z + Math.sin(k * 1.26) * 0.42 * p.s, s: p.s * (0.16 + r() * 0.12), ry: r() * 6 })));
    for (const p of [...bleus, ...violets, ...blancs]) if (p.y > 0 && p.y < 8) for (let k = 0; k < 6; k++) lit.push({ x: p.x + Math.cos(k * 1.05) * 0.4 * p.s, y: p.y + Math.sin(k * 1.05) * 0.4 * p.s, z: -4.62, s: p.s * (0.2 + r() * 0.12), ry: r() * 6, rx: r() * 6 });
    s.add(gravats(lit, [0x6a4c54, 0x57404a, 0x7d5c5e]));
    const gr = []; for (let i = 0; i < 700; i++) { const z = r() < 0.3 ? 1.2 + r() * 0.75 : -0.8 - r() * 3.1; gr.push({ x: -19.8 + r() * 30.6, y: 0.01, z, s: 0.03 + r() * r() * 0.16 }); }
    s.add(gravats(gr, [0x9a8078, 0x6e5a5e, 0xb89a86]));
    s.add(toiles([[-19.9, 8.3, -3.4, 2.6], [-9, 7.3, -3.5, 1.4], [1.3, 7.3, -3.5, 1.5], [17.9, 8.3, -4.1, 2.4, -Math.PI / 2]]));
    // la terre : des miettes partout, et de plus gros bouts au fond et devant
    s.add(chutes(150, { zone: [38, 4.6], centre: [-1.5, -1.4], haut: 8.4, taille: 0.12, couleurs: [0xd0a890, 0x8a6a5e], attente: 2.6 }));
    s.add(chutes(34, { zone: [31, 1.6], centre: [-4.5, -3], haut: 8.4, taille: 0.26, couleurs: [0xb8917e, 0x7a5e54], attente: 4, graine: 52 }));
    s.add(flottants(150, { zone: [40, 8, 6], centre: [-1, 4, -0.8], taille: 0.05, couleurs: [0xffd0a0, 0xc8b0ff], vitesse: [0.12, -0.12, 0.02], force: 0.7 }));
    s.add(flottants(120, { zone: [32, 9, 5], centre: [-4.5, 1.4, -1], taille: 0.06, couleurs: [0xffb040, 0xff4a14], vitesse: [0.2, 1.1, 0], scintille: 0.7, force: 1.5, graine: 44 }));
  }

  // De temps en temps, un petit paquet de terre se détache du plafond.
  effriter(dt) {
    this.tTerre = (this.tTerre ?? 1) - dt;
    if (this.tTerre > 0) return;
    this.tTerre = 0.5 + Math.random() * 1.1;
    const p = new THREE.Vector3(this.hero.pos.x - 8 + Math.random() * 20, 8.3, -3 + Math.random() * 3.6);
    this.fx.jet(p, { n: 9, forme: 'poussiere', couleurs: [0xa58474, 0x8a6e66, 0xc4a698], vitesse: 0.5, haut: -0.8, gravite: 2.4, vie: 1.3, taille: 0.9 });
  }

  regarder(dt) {
    const p = this.hero.pos, x = THREE.MathUtils.clamp(p.x + 2.5, -11.5, 12), y = this.phase === 'chute' ? Math.max(-9, p.y - 1) : Math.max(0, p.y - 1) * 0.3;
    this.suivreCamera(new THREE.Vector3(x, y, 0), new THREE.Vector3(0, 4, 14.6), dt, 4, new THREE.Vector3(0, 2.9, 0));
    this.ombresSur(x, 0, 0);
  }

  demarrer() { this.objectif('Avance sans toucher les boules à pics !'); }

  accrocher(b) { b.etat = 'attend'; b.vx = b.vy = 0; b.objet.position.set(b.x, b.y0, 0); b.objet.scale.setScalar(1); }

  // Une boule attend, tremble (attention !), tombe, puis une nouvelle la remplace.
  bougerBoule(b, dt) {
    const o = b.objet, p = o.position;
    b.t += dt;
    if (b.etat === 'attend') {
      const reste = b.periode - b.t;
      o.scale.setScalar(Math.min(1, o.scale.x + dt * 3));
      p.x = b.x + (reste < 0.7 ? Math.sin(b.t * 60) * 0.06 : 0);
      if (reste <= 0) { b.etat = 'tombe'; p.x = b.x; }
    } else if (b.etat === 'tombe') {
      const surPlanche = b.roule && p.x > PLANCHE.x0 - 0.5 && p.x < PLANCHE.x1 + 0.5, bas = surPlanche ? b.pose : b.R * 1.45;
      if (!surPlanche) b.vx *= Math.exp(-dt * 6);        // passé le bord, elle tombe presque tout droit
      b.vy -= CHUTE * dt; p.y += b.vy * dt; p.x += b.vx * dt; o.rotation.z -= b.vx * dt / b.R;
      if (p.y <= bas) {
        p.y = bas;
        if (b.vy < -4) this.impact(b, surPlanche);
        b.vy = 0;
        if (surPlanche) b.vx = b.roule * 3; // elle roule jusqu'au bord de la planche
        else { b.etat = 'casse'; b.vx = 0; }
      }
    } else {
      o.scale.multiplyScalar(Math.exp(-dt * 16));
      if (o.scale.x < 0.02) { this.accrocher(b); o.scale.setScalar(0.02); b.t = 0; }
    }
    // la tache d'ombre montre où elle va tomber
    const k = b.etat === 'casse' ? 0 : b.etat === 'tombe' ? 1 : Math.max(0, 1 - (b.periode - b.t) / 0.9);
    b.tache.visible = k > 0.02 && !(b.roule && p.x > PLANCHE.x0 && p.x < PLANCHE.x1);
    b.tache.position.set(p.x, 0.03, 0); b.tache.scale.setScalar(Math.max(0.01, k * b.R * 1.6));
  }

  impact(b, surPlanche) {
    const loin = Math.abs(b.objet.position.x - this.hero.pos.x);
    if (loin > 12 || !this.enJeu) return;
    this.fx.jet(b.objet.position.clone().setY(surPlanche ? PLANCHE.y1 : 0.1), { n: 12, forme: 'poussiere', couleurs: [0xd8c4b4, 0x9a8890], vitesse: 3, haut: 0.6, gravite: 2, vie: 0.5, taille: 1.4 });
    if (loin < 7) { this.audio.sfx('tambour'); if (b.R > 0.6) this.game.secouer(0.15, 0.2); }
  }

  touche(b) {
    if (b.etat === 'casse' || b.objet.scale.x < 0.9) return false;
    const p = b.objet.position, h = this.hero.pos, dy = Math.max(h.y + 0.45 - p.y, 0, p.y - (h.y + 1.5));
    return Math.hypot(p.x - h.x, dy) < b.R * 1.2 + 0.33;
  }

  update(dt) {
    const h = this.hero, p = h.pos, G = this.giga;
    for (const l of this.laves) l.userData.avancer(dt);
    this.effriter(dt);
    if (this.game.etat !== 'decompte' && this.game.etat !== 'intro') for (const b of this.boules) this.bougerBoule(b, dt);
    this.rouge.scale.y += ((this.phase === 'route' ? 1 + Math.sin(performance.now() / 180) * 0.08 : 0.25) - this.rouge.scale.y) * Math.min(1, dt * 14);
    this.tomber(dt);
    G.anim(dt, { vitesse: this.phase === 'craque' || this.phase === 'chute' ? 5 : 0 });
    this.regarder(dt);
    if (!this.enJeu) return;

    const b = this.boules.find((q) => this.touche(q));
    if (b && this.phase !== 'craque' && this.phase !== 'chute') {
      this.fx.jet(b.objet.position.clone(), { n: 20, couleurs: [0xffffff, 0xb48bff] });
      this.perdre('Gobo a touché une boule à pics');
      return;
    }
    if (this.phase === 'route' && h.auSol && Math.abs(p.x - BOUTON) < 0.8 && p.y > PIERRE_BOUTON.y1 - 0.1) {
      this.phase = 'pic'; this.vPic = 0;
      this.audio.sfx('clic'); this.audio.sfx('etoile');
      this.objectif('Attention, ça tombe !');
    } else if (this.phase === 'plante' && h.auSol && p.y > PIC.y1 - 0.1 && p.x > PIC.x0 - 0.5) this.craquer();
  }

  // Le grand pic tombe et se plante dans le sol, la base en haut : on peut sauter dessus.
  tomber(dt) {
    if (this.phase === 'pic') {
      const fin = PIC.y1 - 2;
      this.vPic -= CHUTE * dt; this.pic.position.y += this.vPic * dt;
      if (this.pic.position.y <= fin) {
        this.pic.position.y = fin; this.phase = 'plante';
        this.solides.push(PIC);
        this.audio.sfx('coup'); this.game.secouer(0.5, 0.4);
        this.fx.jet(new THREE.Vector3(this.pic.position.x, 0.1, 0), { n: 26, forme: 'poussiere', couleurs: [0xd8c4b4, 0x9a8890], vitesse: 4, haut: 1, gravite: 3, vie: 0.8, taille: 1.8 });
        this.objectif('Descends sur le grand pic !');
      }
    } else if (this.phase === 'craque') {
      for (const q of this.morceaux) q.m.position.y = -0.6 + (Math.random() - 0.5) * 0.07;
    } else if (this.phase === 'chute') {
      this.tChute += dt;
      for (const q of this.morceaux) {
        if (this.tChute < q.attente) continue;
        q.v -= 24 * dt; q.m.position.y += q.v * dt; q.m.rotation.x += q.rx * dt; q.m.rotation.z += q.rz * dt;
      }
      this.vPic -= 28 * dt; this.pic.position.y += this.vPic * dt; this.pic.rotation.z -= dt * 0.5;
      const g = this.giga.objet; this.vGiga -= 26 * dt; g.position.y += this.vGiga * dt; g.rotation.z += dt * 1.4;
    }
  }

  // Le sol craque… puis tout le monde tombe !
  craquer() {
    this.phase = 'craque';
    this.hero.controle = false;
    this.objectif('');
    this.hud.bulle(this.giga.objet, 'Ah, essaye de m’attraper !', 2.6, 2.7);
    this.audio.sfx('rire');
    this.game.secouer(0.25, 1.7);
    this.apres(0.7, () => this.audio.sfx('boss'));
    this.apres(1.8, () => {
      this.phase = 'chute'; this.tChute = 0; this.vPic = 0; this.vGiga = 2;
      this.effondre = true;
      this.solides.splice(this.solides.indexOf(PIC), 1);
      this.audio.sfx('coup'); this.game.secouer(0.6, 0.6);
      this.hero.modele.etonne(true);
      this.fx.jet(new THREE.Vector3(15, 0, 0), { n: 40, forme: 'poussiere', couleurs: [0xd8c4b4, 0x9a8890], vitesse: 6, haut: 1.4, gravite: 4, vie: 1, taille: 2.2 });
      this.gagner({ message: null, saut: false, delai: 1 });
    });
  }
}
