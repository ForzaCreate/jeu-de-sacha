import * as THREE from 'three';
import { Niveau } from './niveau.js';
import { toon, basic, mesh, texCanvas } from '../engine/materials.js';
import { immeuble, instances } from '../models/decor.js';
import { GEOS as G, creerZombie, creerBoss, creerSoleil } from '../models/personnages.js';

// Niveau 5 — la ville. Dans Scratch : des zombies arrivent de la droite.
// On clique dessus : ils se transforment en soleil ! Après 15 s arrive le boss zombie
// (15 points de vie : 15 clics). Si un zombie ou le boss touche Gobo : perdu.
export class Ville extends Niveau {
  static titre = 'La ville des zombies';
  static icone = '🧟';
  static consigne = '<b>Clique sur les zombies</b> avant qu’ils touchent Gobo.<br>Puis bats le <b>boss zombie</b> (15 clics) !';
  static musique = 'ville';
  static clics = true;

  creer() {
    const s = this.scene;
    this.fondCiel('#6fc3ff', '#e8f6ff');
    s.fog = new THREE.Fog(0xdff2ff, 50, 140);
    this.lumieres({ ciel: 0xeaf6ff, sol: 0x7a5040, dir: [6, 10, 8] });

    // Route rouge-brun avec passage piéton, trottoir
    const route = mesh(G.boite, toon(0x9c5a4c), 0, -0.25, 0, s); route.scale.set(120, 0.5, 9);
    const trottoir = mesh(G.boite, toon(0xd9c9a8), 0, -0.1, -6.5, s); trottoir.scale.set(120, 0.5, 4);
    const trottoir2 = mesh(G.boite, toon(0xd9c9a8), 0, -0.1, 12, s); trottoir2.scale.set(120, 0.5, 15);
    const bandes = [];
    for (let i = 0; i < 6; i++) bandes.push({ x: 3, y: 0.02, z: -3.4 + i * 1.35, sx: 3.2, sy: 0.02, sz: 0.7 });
    for (let i = 0; i < 20; i++) bandes.push({ x: -50 + i * 5, y: 0.02, z: 4.1, sx: 2, sy: 0.02, sz: 0.15 });
    s.add(instances(G.boite, basic(0xf4efe6), bandes));

    // Boutiques avec stores rayés bleu et blanc (comme le décor « Urban »)
    const texStore = texCanvas(128, 32, (g, w, h) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#2b5fb3'; g.fillRect(i * 16, 0, 16, h); }
    });
    const couleursMurs = ['#c0563a', '#d9a441', '#b33a3a', '#e0c9a0', '#8a5a9c', '#c97a3a'];
    for (let i = 0; i < 9; i++) {
      const x = -36 + i * 9;
      const h = 8 + (i * 37 % 5) * 2;
      const b = immeuble(8.6, h, 5, couleursMurs[i % couleursMurs.length], '#3d5f8a');
      b.position.set(x, h / 2, -11); s.add(b);
      // vitrine + store
      const vitrine = mesh(G.boite, toon(0x9ad1ff, { emissive: 0x1a3040 }), x, 1.6, -8.45, s); vitrine.scale.set(6, 2.6, 0.1);
      const cadre = mesh(G.boite, toon(0x5a2f1a), x, 1.6, -8.48, s); cadre.scale.set(6.6, 3.2, 0.1);
      const store = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.15, 2.2), new THREE.MeshLambertMaterial({ map: texStore }));
      store.position.set(x, 3.6, -7.5); store.rotation.x = 0.35; s.add(store);
    }
    // Immeubles au fond
    for (let i = 0; i < 8; i++) {
      const h = 18 + Math.random() * 14;
      const b = immeuble(9, h, 8, '#e8d8c0', '#6a8fb8');
      b.position.set(-40 + i * 12, h / 2, -22); s.add(b);
    }
    // Lampadaires
    const poteaux = [], lampes = [];
    for (let i = 0; i < 8; i++) { const x = -32 + i * 9; poteaux.push({ x, y: 2, z: -5.6, sx: 0.12, sy: 4, sz: 0.12 }); lampes.push({ x, y: 4.1, z: -5.6, s: 0.3 }); }
    s.add(instances(G.boite, toon(0x333344), poteaux));
    s.add(instances(G.sphere, basic(0xfff0b0), lampes));

    // Gobo à gauche
    s.add(this.hero.objet);
    this.hero.placer(-9, 0, 0, Math.PI / 2);
    this.hero.reglages({ limites: { minX: -13, maxX: 4, minZ: -3.5, maxZ: 3.5 }, profondeur: true });
    this.placerCamera(new THREE.Vector3(0, 5, 16.5), new THREE.Vector3(0, 2.5, -2));

    // Les 4 zombies (comme les 4 lutins Zombie de Sacha) : départ à 4, 5, 7 et 9 s.
    this.zombies = [4, 5, 7, 9].map((depart, i) => {
      const m = creerZombie(1.3);
      m.objet.visible = false;
      m.objet.rotation.y = -Math.PI / 2;
      s.add(m.objet);
      return { ...m, depart, revient: i > 0, actif: false, attente: 0, centreY: 1.4, rayonClic: 1.5 };
    });
    // Le boss
    this.boss = creerBoss();
    this.boss.objet.visible = false;
    this.boss.objet.rotation.y = -Math.PI / 2;
    this.boss.centreY = 2.6; this.boss.rayonClic = 2.6;
    s.add(this.boss.objet);
    this.vieBoss = 15;
    this.bossEtat = 'cache';
    // Soleils (quand un zombie est cliqué)
    this.soleils = [];
    this.tue = 0;
  }

  demarrer() {
    this.audio.voix('zombie', 1.2);
    this.objectif('Zombies : 0');
    for (const z of this.zombies) this.apres(z.depart, () => this.lancerZombie(z, false));
    this.apres(15, () => this.arriveeBoss());
  }

  lancerZombie(z, auHasard) {
    if (this.bossEtat === 'battu') return;
    z.objet.position.set(15, 0, auHasard ? -3 + Math.random() * 6 : 0);
    z.objet.visible = true;
    z.actif = true;
    z.attente = 1; // dans Scratch : attendre 1 s avant de marcher
    z.vitesse = 4.5 + Math.min(3, this.tue * 0.12);
  }

  arriveeBoss() {
    this.bossEtat = 'arrive';
    this.boss.objet.position.set(13, 0, -1);
    this.boss.objet.visible = true;
    this.hud.boss(this.vieBoss, 15);
    this.hud.message('LE BOSS ZOMBIE !', 1.8);
    this.audio.sfx('boss');
    this.apres(5, () => { if (this.bossEtat === 'arrive') this.bossEtat = 'marche'; });
  }

  clic(rayon) {
    if (!this.enJeu) return;
    const cibles = this.zombies.filter((z) => z.actif);
    if (this.bossEtat === 'arrive' || this.bossEtat === 'marche') cibles.push(this.boss);
    const c = this.cibleTouchee(rayon, cibles);
    if (!c) return;
    if (c === this.boss) {
      this.vieBoss--;
      this.boss.touche();
      this.audio.sfx('boss');
      const p = this.boss.objet.position.clone(); p.y += 4.5;
      this.fx.jet(p, { n: 14, couleurs: [0x8fc23a, 0xffffff, 0xffe14d] });
      this.ajouterScore(1, p);
      this.hud.boss(this.vieBoss, 15);
      if (this.vieBoss <= 0) this.bossBattu();
      return;
    }
    // Le zombie devient un soleil !
    c.actif = false;
    c.objet.visible = false;
    this.tue++;
    const sol = creerSoleil();
    sol.position.copy(c.objet.position); sol.position.y += 1.3;
    this.scene.add(sol);
    this.soleils.push({ o: sol, t: 0 });
    this.audio.sfx('soleil');
    this.fx.jet(sol.position, { n: 16, couleurs: [0xffd21f, 0xff9a1a, 0xffffff], vitesse: 4 });
    this.ajouterScore(1, sol.position.clone().add(new THREE.Vector3(0, 1, 0)));
    this.objectif(`Zombies : ${this.tue}`);
    if (c.revient) this.lancerZombie(c, true); // un nouveau zombie arrive (le « clone » de Scratch)
  }

  bossBattu() {
    this.bossEtat = 'battu';
    this.game.secouer(0.8, 0.7);
    this.hud.boss(null);
    const p = this.boss.objet.position.clone(); p.y += 2.5;
    for (let i = 0; i < 4; i++) this.apres(i * 0.15, () => this.fx.jet(p, { n: 30, couleurs: [0x8fc23a, 0xffd21f, 0xffffff, 0xff5d8f], vitesse: 7 }));
    this.boss.objet.visible = false;
    for (const z of this.zombies) { if (z.actif) { z.actif = false; z.objet.visible = false; this.fx.jet(z.objet.position, { n: 10 }); } }
    this.audio.sfx('soleil');
    this.apres(0.8, () => this.gagner());
  }

  update(dt) {
    this.suivreCamera(new THREE.Vector3(this.hero.pos.x * 0.3 + 1, 0, 0), new THREE.Vector3(0, 5, 16.5), dt, 2.5, new THREE.Vector3(0, 2.5, -2));

    for (const z of this.zombies) {
      if (!z.actif) continue;
      if (z.attente > 0) { z.attente -= dt; z.anim(dt * 0.3, 1); continue; }
      if (this.enJeu) z.objet.position.x -= z.vitesse * dt;
      z.anim(dt, 1.6);
      if (this.enJeu && this.hero.touche(z.objet.position, 0.5, 2.6)) { this.perdre('Un zombie a attrapé Gobo'); return; }
      if (z.objet.position.x < -16) z.objet.position.x = 15; // il repasse s'il rate Gobo
    }

    if (this.bossEtat === 'arrive' || this.bossEtat === 'marche') {
      if (this.bossEtat === 'marche' && this.enJeu) this.boss.objet.position.x -= 1.5 * dt;
      this.boss.anim(this.bossEtat === 'marche' ? dt : dt * 0.3);
      if (this.enJeu && this.hero.touche(this.boss.objet.position, 1.2, 4.5)) { this.perdre('Le boss a attrapé Gobo'); return; }
    }

    // Soleils qui s'envolent un peu à droite (+40 dans Scratch) puis disparaissent
    this.soleils = this.soleils.filter((s) => {
      s.t += dt;
      s.o.position.x += dt * 4;
      s.o.rotation.z += dt * 3;
      s.o.scale.setScalar(1 + s.t * 1.5);
      if (s.t > 0.35) { this.scene.remove(s.o); return false; }
      return true;
    });
  }
}
