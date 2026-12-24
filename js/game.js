import * as THREE from 'three';
import { CONFIG } from './config.js';
import { Input } from './engine/input.js';
import { Audio } from './engine/audio.js';
import { Hud } from './engine/hud.js';
import { Particules } from './engine/fx.js';
import { Rendu } from './engine/rendu.js';
import { vent } from './engine/materials.js';
import { transition } from './engine/transition.js';
import { Hero } from './hero.js';
import { NIVEAUX, PARTIES, PREMIERE_PARTIE } from './levels/index.js';
import { Titre } from './scenes/titre.js';
import { Victoire } from './scenes/victoire.js';
import { Bravo } from './scenes/bravo.js';
import { Choix } from './scenes/choix.js';

const $ = (id) => document.getElementById(id);
const montrer = (id, oui) => $(id).classList.toggle('cache', !oui);

// Le chef d'orchestre : écran titre → niveaux → victoire ou Game over.
export class Game {
  constructor(conteneur) {
    this.rendu = new Rendu(conteneur);
    this.renderer = this.rendu.renderer;
    this.reglerQualite(localStorage.getItem('sacha-graphismes') || 'auto');

    this.camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 500);
    this.input = new Input(this.renderer.domElement);
    this.audio = new Audio();
    this.hud = new Hud();
    this.hero = new Hero(this);
    this.raycaster = new THREE.Raycaster();

    this.etat = 'chargement';
    this.niveau = null;
    this.index = 0;
    this.score = 0;
    this.scoreDebutNiveau = 0;
    this.facile = localStorage.getItem('sacha-facile') === '1';
    this.minuteries = [];
    this.jeuxFaits = new Set();   // les jeux déjà réussis sur l'écran de choix

    addEventListener('resize', () => this.redimensionner());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(true); });
    this.brancherBoutons();

    this.dernier = performance.now();
    this.stats = { images: 0, temps: 0, fps: 60, bas: 0 };
    this.renderer.setAnimationLoop((t) => this.image(t));
  }

  get viesMax() { return this.facile ? CONFIG.viesFacile : CONFIG.viesNormal; }

  // ------------------------------------------------------------ boutons
  brancherBoutons() {
    const demarrerSon = () => this.audio.demarrer();
    $('btn-jouer').onclick = async () => { await demarrerSon(); this.audio.sfx('porte'); this.nouvellePartie(0); };
    $('btn-niveaux').onclick = () => {
      const l = $('liste-niveaux');
      l.classList.toggle('cache');
      l.innerHTML = '';
      NIVEAUX.forEach((N, i) => {
        const b = document.createElement('button');
        b.textContent = `${i + 1}. ${N.titre}`;
        b.onclick = async () => { await demarrerSon(); this.nouvellePartie(i); };
        l.appendChild(b);
      });
    };
    const majFacile = () => { $('btn-facile').textContent = 'Mode facile (3 vies) : ' + (this.facile ? 'oui' : 'non'); };
    majFacile();
    $('btn-facile').onclick = () => { this.facile = !this.facile; localStorage.setItem('sacha-facile', this.facile ? '1' : '0'); majFacile(); };
    const choix = ['auto', 'beaux', 'rapides'];
    const majGraphismes = () => { $('btn-graphismes').textContent = 'Graphismes : ' + this.graphismes; };
    majGraphismes();
    $('btn-graphismes').onclick = () => {
      const c = choix[(choix.indexOf(this.graphismes) + 1) % 3];
      if (c === 'auto') localStorage.removeItem('sacha-qualite');
      this.reglerQualite(c); majGraphismes();
    };
    $('ecran-intro').onclick = () => this.commencerDefi();
    $('btn-reprendre').onclick = () => this.pause(false);
    $('btn-quitter').onclick = () => { montrer('ecran-pause', false); this.afficherTitre(); };
    $('btn-reessayer').onclick = () => { this.vies = this.viesMax; this.score = this.scoreDebutNiveau; this.chargerNiveau(this.index); };
    $('btn-recommencer').onclick = () => this.nouvellePartie(0);
    $('btn-accueil').onclick = () => { if (this.etat === 'victoire') this.afficherTitre(); };
    $('btn-rejouer').onclick = () => { if (this.etat === 'victoire') this.nouvellePartie(0); };
    $('btn-suivant').onclick = () => this.fuiteDeGiga();
    $('btn-superieur').onclick = () => {
      if (this.etat !== 'fin') return;
      this.audio.sfx('clic');
      if (this.index + 1 < NIVEAUX.length) this.commencerNiveau(this.index + 1);
      else $('fin-bientot').classList.add('visible');                      // la suite n'est pas encore construite
    };
    $('btn-salon').onclick = () => { if (this.etat === 'fin') this.afficherTitre(); };
    $('btn-choix-salon').onclick = () => { if (this.etat === 'choix') this.afficherTitre(); };
    $('btn-entracte-salon').onclick = () => { if (this.etat === 'entracte') this.afficherTitre(); };
    $('btn-entracte-suite').onclick = () => { if (this.etat === 'entracte') { this.audio.sfx('clic'); this.chargerNiveau(this.index + 1); } };
  }

  // ------------------------------------------------------------ scènes
  async changerScene(Classe) {
    const ancien = this.niveau;
    this.niveau = null;
    if (ancien) ancien.detruire();
    this.hud.viderBulles();
    this.hud.choix(null);
    this.hud.feu(null);
    this.camera.position.set(0, 5, 10);
    const n = new Classe(this);
    this.fx = new Particules(n.scene);
    n.creer();
    this.rendu.preparer(n.scene, this.camera);
    this.niveau = n;
    if (Classe.musique) this.audio.jouerMusique(Classe.musique);
    return n;
  }

  async afficherTitre() {
    this.etat = 'transition';
    await transition.fermer(0.4);
    for (const e of ['ecran-gameover', 'ecran-victoire', 'ecran-fin', 'ecran-entracte', 'ecran-choix', 'ecran-intro', 'ecran-pause']) montrer(e, false);
    this.hud.montrer(false);
    this.hud.viseur(false);
    await this.changerScene(Titre);
    const record = +(localStorage.getItem('sacha-record') || 0);
    $('titre-record').textContent = record ? `Meilleur score : ${record} ⭐` : '';
    montrer('ecran-titre', true);
    montrer('liste-niveaux', false);
    montrer('chargement', false);
    this.etat = 'titre';
    await transition.ouvrir(0.6);
  }

  nouvellePartie(index) {
    this.vies = this.viesMax;
    this.score = 0;
    this.jeuxFaits.clear();
    this.commencerNiveau(index);
  }

  // Certains niveaux ont un petit film avant (on ne le revoit pas quand on réessaie). Espace = passer.
  async commencerNiveau(i) {
    const Film = NIVEAUX[i].film;
    if (!Film) return this.chargerNiveau(i);
    if (this.etat === 'transition') return;
    this.etat = 'transition';
    await transition.fermer();
    for (const e of ['ecran-titre', 'ecran-fin']) montrer(e, false);
    this.hud.montrer(false);
    const film = await this.changerScene(Film);
    this.etat = 'animation';
    film.lancer(() => this.chargerNiveau(i));
    await transition.ouvrir();
  }

  async chargerNiveau(i) {
    if (this.etat === 'transition') return;
    this.etat = 'transition';
    await transition.fermer();
    for (const e of ['ecran-titre', 'ecran-gameover', 'ecran-victoire', 'ecran-fin', 'ecran-entracte', 'ecran-choix', 'ecran-pause']) montrer(e, false);
    this.index = i;
    this.scoreDebutNiveau = this.score;
    const N = NIVEAUX[i];
    await this.changerScene(N);
    this.hud.montrer(true);
    this.hud.niveau(`Niveau ${i + 1} / ${NIVEAUX.length} · ${N.titre}`);
    this.hud.vies(this.vies, this.viesMax);
    this.hud.score(this.score);
    this.hud.objectif('');
    this.hud.boss(null);
    this.hud.viseur(false);
    $('intro-numero').textContent = `Niveau ${i + 1}`;
    // Le chemin des défis : ceux déjà réussis, celui d'aujourd'hui, ceux qui restent
    const debut = PARTIES.findLast((d) => d <= i), apres = PARTIES.find((d) => d > i);
    $('intro-chemin').innerHTML = NIVEAUX.slice(debut, apres).map((L, q) => {
      const k = q + debut, fait = k !== i && (L.cle ? this.jeuxFaits.has(L.cle) : k < i);
      return `<span class="${fait ? 'fait' : k === i ? 'actuel' : 'avenir'}">${fait ? '✅' : L.icone}</span>`;
    }).join('<i>›</i>');
    $('intro-titre').textContent = N.titre;
    $('intro-consigne').innerHTML = N.consigne;
    montrer('ecran-intro', true);
    // relance l'animation de la carte
    const carte = $('carte-intro'); carte.style.animation = 'none'; void carte.offsetWidth; carte.style.animation = '';
    this.etat = 'intro';
    await transition.ouvrir();
  }

  commencerDefi() {
    if (this.etat !== 'intro') return;
    montrer('ecran-intro', false);
    this.audio.sfx('clic');
    // Compte à rebours : 3, 2, 1, Partez !
    this.etat = 'decompte';
    const niveau = this.niveau;
    ['3', '2', '1'].forEach((c, k) => this.attendre(k * 0.6, () => {
      if (this.niveau !== niveau) return;
      this.hud.message(c, 0.55);
      this.audio.bip({ type: 'square', f1: 523, duree: 0.15, volume: 0.2 });
    }));
    this.attendre(1.8, () => {
      if (this.niveau !== niveau || this.etat !== 'decompte') return;
      this.etat = 'jeu';
      this.hud.message('Partez !', 0.8);
      this.audio.bip({ type: 'square', f1: 1046, duree: 0.35, volume: 0.22 });
      this.hud.viseur(this.niveau.constructor.clics);
      this.niveau.demarrer();
    });
  }

  // La caméra tremble (quand Gobo est touché, quand le boss tombe…)
  secouer(force = 0.4, duree = 0.4) { this.secousse = { force, duree, t: duree }; }

  ajouterScore(n) { this.score += n; this.hud.score(this.score); }

  niveauReussi({ message = 'Bravo !', saut = true, delai = 1.8 } = {}) {
    if (this.etat !== 'jeu') return;
    this.etat = 'fini';
    this.hud.viseur(false);
    this.hud.objectif('');
    if (message) { this.audio.sfx('bravo'); this.hud.message(message, 1.8); }
    if (saut) { // Gobo saute de joie
      this.hero.vel.y = 9; this.hero.auSol = false;
      this.fx.jet(this.hero.pos.clone().setY(this.hero.pos.y + 2), { n: 30, couleurs: [0xffe14d, 0xff5d8f, 0x5dd6ff, 0xffffff], vitesse: 4 });
    }
    this.attendre(delai, () => {
      const suivant = this.index + 1;
      const { cle, choix } = NIVEAUX[this.index];
      if (cle) this.jeuxFaits.add(cle);
      if (cle && NIVEAUX.every((N) => !N.cle || this.jeuxFaits.has(N.cle))) {   // les deux jeux sont réussis
        this.index = NIVEAUX.findLastIndex((N) => N.cle);
        this.fin(); return;
      }
      if (cle || choix) { this.choisirJeu(); return; }
      if (suivant === PREMIERE_PARTIE) this.victoire();
      else if (suivant === NIVEAUX.length || PARTIES.includes(suivant)) this.fin();
      else if (NIVEAUX[this.index].entracte) this.entracte();
      else this.chargerNiveau(suivant);
    });
  }

  perdreVie() {
    if (this.etat !== 'jeu') return;
    this.etat = 'perdu';
    this.vies--;
    this.hud.vies(this.vies, this.viesMax);
    this.hud.viseur(false);
    this.audio.sfx('coup');
    this.audio.voix('aie', 1.4);
    this.hero.modele.etonne(true);
    this.hero.aie();
    this.secouer(0.6, 0.5);
    this.hud.message(this.vies > 0 ? 'Aïe ! On réessaie !' : 'Aïe !', 1.6);
    this.attendre(1.7, () => {
      if (this.vies > 0) { this.score = this.scoreDebutNiveau; this.chargerNiveau(this.index); }
      else this.gameOver();
    });
  }

  async gameOver() {
    this.etat = 'transition';
    await transition.fermer(0.4);
    this.hud.montrer(false);
    this.audio.arreterMusique();
    this.audio.voix('perdu', 1.2);
    this.audio.sfx('rire');
    $('gameover-score').textContent = `Score : ${this.score} ⭐`;
    montrer('ecran-gameover', true);
    this.etat = 'gameover';
    transition.ouvrir(0.3);
  }

  async victoire() {
    this.etat = 'transition';
    await transition.fermer();
    this.hud.montrer(false);
    montrer('ecran-intro', false);
    await this.changerScene(Victoire);
    const record = this.garderRecord();
    $('victoire-score').textContent = `Score total : ${this.score} ⭐`;
    $('victoire-record').textContent = `Meilleur score : ${record} ⭐`;
    montrer('ecran-victoire', true);
    this.etat = 'victoire';
    this.audio.sfx('bravo');
    await transition.ouvrir();
  }

  garderRecord() {
    const record = Math.max(this.score, +(localStorage.getItem('sacha-record') || 0));
    localStorage.setItem('sacha-record', record);
    return record;
  }

  // Bouton « Suivant » : Giga tord les barreaux de sa cage et s'enfuit, puis l'aventure continue.
  fuiteDeGiga() {
    if (this.etat !== 'victoire') return;
    this.etat = 'animation';
    this.audio.sfx('clic');
    montrer('ecran-victoire', false);
    this.niveau.fuir(() => this.chargerNiveau(PREMIERE_PARTIE));
  }

  // Une petite pause entre deux combats (idée de Sacha) : retourner au salon, ou la flèche pour continuer.
  entracte() {
    this.etat = 'entracte';
    this.hud.montrer(false);
    montrer('ecran-entracte', true);
    this.audio.sfx('porte');
  }

  // L'écran où on choisit entre les deux jeux de la borne d'arcade.
  async choisirJeu() {
    this.etat = 'transition';
    await transition.fermer();
    this.hud.montrer(false);
    await this.changerScene(Choix);
    montrer('ecran-choix', true);
    this.etat = 'choix';
    await transition.ouvrir();
  }
  choisir(cle) {
    this.audio.sfx('clic');
    this.chargerNiveau(NIVEAUX.findIndex((N) => N.cle === cle));
  }

  // Une partie de l'aventure est réussie : l'écran « Bravo ! » avec les 3 étoiles.
  async fin() {
    this.etat = 'transition';
    await transition.fermer();
    this.hud.montrer(false);
    await this.changerScene(Bravo);
    this.garderRecord();
    $('fin-bientot').classList.remove('visible');
    $('fin-score').textContent = `Score total : ${this.score} ⭐`;
    montrer('ecran-fin', true);
    this.etat = 'fin';
    this.audio.sfx('bravo');
    await transition.ouvrir();
  }

  pause(oui) {
    if (oui && (this.etat === 'jeu' || this.etat === 'intro' || this.etat === 'decompte')) {
      this.etatAvantPause = this.etat;
      this.etat = 'pause';
      montrer('ecran-pause', true);
    } else if (!oui && this.etat === 'pause') {
      this.etat = this.etatAvantPause;
      montrer('ecran-pause', false);
      this.dernier = performance.now();
    }
  }

  attendre(s, fn) { this.minuteries.push({ t: s, fn }); }

  redimensionner() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.rendu.redimensionner();
  }

  // ------------------------------------------------------------ boucle (60 fois par seconde)
  image(t) {
    const ecart = (t - this.dernier) / 1000, dt = Math.min(0.05, ecart);
    this.dernier = t;
    const inp = this.input;

    // Touches générales
    if (inp.pressed.has('Escape') || inp.pressed.has('KeyP')) this.pause(this.etat !== 'pause');
    if (inp.pressed.has('KeyM')) { const m = this.audio.basculerMuet(); this.hud.message(m ? 'Son coupé' : 'Son remis', 0.8); }
    if (inp.pressed.has('KeyF')) $('fps').classList.toggle('cache');
    if (this.etat === 'intro' && (inp.pressed.has('Space') || inp.pressed.has('Enter'))) this.commencerDefi();
    if (this.etat === 'animation' && inp.pressed.has('Space')) this.niveau.passer();
    if (this.etat === 'jeu' && inp.pressed.has('Enter')) this.hud.choisir();
    if (this.etat === 'titre' && inp.pressed.has('Enter')) $('btn-jouer').click();

    if (this.etat !== 'pause' && this.niveau) {
      this.minuteries = this.minuteries.filter((m) => { m.t -= dt; if (m.t <= 0) { m.fn(); return false; } return true; });
      const n = this.niveau;
      const enJeu = this.etat === 'jeu';
      n.tick(dt, enJeu);
      const estNiveau = NIVEAUX.includes(n.constructor);
      if (estNiveau) this.hero.update(dt);
      if (enJeu && inp.clicks.length) {
        if (n.constructor.clics) this.hud.onde(inp.mouse.px, inp.mouse.py);
        for (const c of inp.clicks) {
          this.raycaster.setFromCamera(c, this.camera);
          n.clic(this.raycaster.ray);
        }
      }
      if (this.etat === 'choix' && inp.clicks.length) { const c = n.viser(); if (c) this.choisir(c.cle); }
      if (this.niveau === n) n.update(dt);
      if (this.fx) this.fx.update(dt, this.camera);
    }
    this.hud.update(dt, this.camera, inp);
    let dx = 0, dy = 0;
    const sc = this.secousse;
    if (sc && sc.t > 0 && this.etat !== 'pause') {
      sc.t -= dt;
      const f = sc.force * (sc.t / sc.duree);
      dx = (Math.random() - 0.5) * f; dy = (Math.random() - 0.5) * f;
      this.camera.position.x += dx; this.camera.position.y += dy;
    }
    vent.gobo.value.copy(this.hero.pos);
    if (this.niveau) this.rendu.dessiner(this.niveau.scene, this.camera, this.etat === 'pause' ? 0 : dt);
    this.camera.position.x -= dx; this.camera.position.y -= dy;
    inp.finImage();
    this.mesurer(dt, ecart);
  }

  // Choix du bouton « Graphismes » : auto (le jeu s'adapte au PC), beaux ou rapides.
  reglerQualite(choix) {
    this.graphismes = choix;
    localStorage.setItem('sacha-graphismes', choix);
    // en auto, on repart de la qualité qui marchait bien la dernière fois sur ce PC
    const n = choix === 'beaux' ? 3 : choix === 'rapides' ? 1 : +(localStorage.getItem('sacha-qualite') ?? this.rendu.estimer());
    this.rendu.changer(n, this.niveau && this.niveau.scene);
  }

  // Compte les images par seconde, et baisse la qualité si le PC a du mal (en mode auto).
  mesurer(dt, ecart) {
    const s = this.stats;
    // Une autre fenêtre recouvre le jeu : le navigateur ne dessine plus qu'une image par seconde.
    // Ce n'est pas le PC qui est lent, donc on ne compte pas.
    if (ecart > 0.5) { s.images = s.temps = s.bas = 0; return; }
    s.images++; s.temps += dt;
    if (s.temps >= 1) {
      s.fps = Math.round(s.images / s.temps);
      $('fps').textContent = `${s.fps} i/s · qualité ${this.rendu.q.nom} · ${this.renderer.info.render.calls} dessins`;
      // on mesure aussi pendant la carte de présentation : le réglage est prêt avant que le défi commence
      if (s.fps < 50 && ['jeu', 'intro', 'decompte', 'titre'].includes(this.etat)) s.bas++; else s.bas = 0;
      if (s.bas >= 2 && this.graphismes === 'auto' && this.rendu.niveau > 0) {
        this.rendu.changer(this.rendu.niveau - (s.fps < 28 ? 2 : 1), this.niveau.scene);
        localStorage.setItem('sacha-qualite', this.rendu.niveau);
        s.bas = -1; // on laisse le temps au nouveau réglage de s'installer
      }
      s.images = 0; s.temps = 0;
    }
  }
}
