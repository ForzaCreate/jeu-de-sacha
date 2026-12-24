// Sons du jeu : les voix enregistrées dans le jeu Scratch de Sacha (fichiers mp3),
// des petits bruitages fabriqués par l'ordinateur, et des musiques jouées par un petit orchestre (assets/musiques/).

const VOIX = ['un-voleur-a-vole', 'esquiver', 'un-voleur', 'touche-moi', 'aie', 'jus-d-orange', 'zombie', 'perdu'];

// Une musique par ambiance : assets/musiques/<nom>.mp3, une boucle d'environ 30 secondes.
const VOLUME_MUSIQUE = 0.35;

export class Audio {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.muet = localStorage.getItem('sacha-muet') === '1';
    this.nomMusique = null; // la musique demandée par l'écran ou le niveau
    this.musique = null;    // celle qu'on entend : { source, gain }
    // Fenêtre cachée : le son se met en pause avec le jeu.
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
    });
  }

  // Le navigateur n'autorise le son qu'après un clic : on démarre ici.
  async demarrer() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.maitre = this.ctx.createGain();
    this.maitre.gain.value = this.muet ? 0 : 1;
    this.maitre.connect(this.ctx.destination);
    this.busMusique = this.ctx.createGain();
    this.busMusique.gain.value = VOLUME_MUSIQUE;
    this.busMusique.connect(this.maitre);
    this.busSfx = this.ctx.createGain();
    this.busSfx.gain.value = 0.5;
    this.busSfx.connect(this.maitre);
    if (this.nomMusique) this.lancerMusique(this.nomMusique);
    await Promise.all(VOIX.map(async (nom) => {
      try {
        const r = await fetch(`assets/sons/${nom}.mp3`);
        this.buffers[nom] = await this.ctx.decodeAudioData(await r.arrayBuffer());
      } catch (e) { console.warn('son manquant', nom, e); }
    }));
  }

  basculerMuet() {
    this.muet = !this.muet;
    localStorage.setItem('sacha-muet', this.muet ? '1' : '0');
    if (this.maitre) this.maitre.gain.value = this.muet ? 0 : 1;
    return this.muet;
  }

  // Joue une voix enregistrée par Sacha.
  voix(nom, volume = 1.6) {
    if (!this.ctx || !this.buffers[nom]) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers[nom];
    const g = this.ctx.createGain(); g.gain.value = volume;
    src.connect(g).connect(this.busSfx);
    src.start();
    return src;
  }

  // Petit son synthétique.
  bip({ type = 'square', f1 = 440, f2 = f1, duree = 0.12, volume = 0.3, retard = 0 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + retard;
    const o = this.ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + duree);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g).connect(this.busSfx);
    o.start(t); o.stop(t + duree + 0.02);
  }

  bruit({ duree = 0.3, volume = 0.3, filtre = 1200, retard = 0 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + retard;
    const n = Math.floor(this.ctx.sampleRate * duree);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtre;
    const g = this.ctx.createGain(); g.gain.value = volume;
    src.connect(f).connect(g).connect(this.busSfx);
    src.start(t);
  }

  sfx(nom) {
    switch (nom) {
      case 'saut': this.bip({ f1: 300, f2: 700, duree: 0.15, volume: 0.18 }); break;
      case 'atterrit': this.bip({ type: 'sine', f1: 160, f2: 70, duree: 0.08, volume: 0.25 }); break;
      case 'pop': this.bip({ type: 'sine', f1: 900, f2: 200, duree: 0.08, volume: 0.35 }); break;
      case 'clic': this.bip({ type: 'triangle', f1: 1200, f2: 1600, duree: 0.06, volume: 0.25 }); break;
      case 'etoile':
        this.bip({ type: 'square', f1: 988, duree: 0.07, volume: 0.15 });
        this.bip({ type: 'square', f1: 1319, duree: 0.2, volume: 0.15, retard: 0.07 }); break;
      case 'point':
        this.bip({ type: 'triangle', f1: 660, f2: 990, duree: 0.12, volume: 0.3 }); break;
      case 'soleil':
        this.bip({ type: 'sine', f1: 400, f2: 1600, duree: 0.25, volume: 0.3 });
        this.bruit({ duree: 0.15, volume: 0.15, filtre: 3000 }); break;
      case 'tambour': // les tambours de Sacha étaient des congas
        this.bip({ type: 'sine', f1: 220, f2: 90, duree: 0.18, volume: 0.5 }); break;
      case 'coup':
        this.bruit({ duree: 0.25, volume: 0.5, filtre: 900 });
        this.bip({ type: 'square', f1: 200, f2: 60, duree: 0.3, volume: 0.3 }); break;
      case 'boss':
        this.bip({ type: 'sawtooth', f1: 120, f2: 60, duree: 0.25, volume: 0.35 });
        this.bruit({ duree: 0.2, volume: 0.3, filtre: 600 }); break;
      case 'splash':
        this.bruit({ duree: 0.4, volume: 0.45, filtre: 2500 }); break;
      case 'porte':
        [523, 659, 784, 1046].forEach((f, i) => this.bip({ type: 'square', f1: f, duree: 0.12, volume: 0.15, retard: i * 0.08 })); break;
      case 'bravo':
        [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.bip({ type: 'square', f1: f, duree: 0.16, volume: 0.17, retard: i * 0.1 })); break;
      case 'rire': // « Crazy laugh » du jeu Scratch, refait à la main
        for (let i = 0; i < 7; i++) this.bip({ type: 'sawtooth', f1: 520 - i * 25, f2: 300 - i * 20, duree: 0.11, volume: 0.22, retard: i * 0.14 });
        break;
      case 'surprise':
        this.bip({ type: 'square', f1: 400, f2: 900, duree: 0.2, volume: 0.2 });
        this.bip({ type: 'square', f1: 600, f2: 1200, duree: 0.2, volume: 0.2, retard: 0.15 }); break;
    }
  }

  // Le fichier se charge et se prépare en arrière-plan, sans ralentir les images.
  jouerMusique(nom) {
    if (this.nomMusique === nom) return;
    this.arreterMusique();
    this.nomMusique = nom;
    if (this.ctx) this.lancerMusique(nom);
  }

  async lancerMusique(nom) {
    let buffer;
    try {
      const r = await fetch(`assets/musiques/${nom}.mp3`);
      buffer = await this.ctx.decodeAudioData(await r.arrayBuffer());
    } catch (e) {
      console.warn('musique manquante', nom, e);
      if (this.nomMusique === nom) this.nomMusique = null; // on réessaiera au prochain écran
      return;
    }
    if (this.nomMusique !== nom || this.musique) return; // on a changé d'écran pendant le chargement
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 0.3);
    source.connect(gain).connect(this.busMusique);
    source.start();
    this.musique = { source, gain };
  }

  arreterMusique() {
    this.nomMusique = null;
    if (!this.musique) return;
    const { source, gain } = this.musique, t = this.ctx.currentTime;
    gain.gain.setTargetAtTime(0, t, 0.1);
    source.stop(t + 0.6);
    this.musique = null;
  }
}
