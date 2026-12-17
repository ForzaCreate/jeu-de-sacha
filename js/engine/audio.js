// Sons du jeu : les voix enregistrées dans le jeu Scratch de Sacha (fichiers mp3),
// des petits bruitages fabriqués par l'ordinateur, et une musique façon console rétro.

const VOIX = ['un-voleur-a-vole', 'esquiver', 'un-voleur', 'touche-moi', 'aie', 'jus-d-orange', 'zombie', 'perdu'];

// Musiques : une note par case, « - » = on prolonge, « . » = silence. Notes : C D E F G A B (+ # ), octave.
const MUSIQUES = {
  titre: {
    bpm: 132, onde: 'square',
    lead: 'E5 . G5 . A5 . G5 E5 D5 . E5 . C5 . . . E5 . G5 . A5 . B5 A5 G5 . E5 . G5 - - . ' +
          'C6 . B5 . A5 . G5 E5 D5 . E5 . G5 . . . A5 . G5 . E5 . D5 C5 D5 . E5 . C5 - - . ',
    basse: 'C3 . C3 . G2 . G2 . A2 . A2 . F2 . G2 . ',
  },
  calme: {
    bpm: 112, onde: 'triangle',
    lead: 'C5 . E5 . G5 . E5 . F5 . A5 . G5 - - . E5 . G5 . C6 . G5 . A5 . F5 . D5 . G5 - - . ',
    basse: 'C3 . . . G2 . . . F2 . . . G2 . . . ',
  },
  volcan: {
    bpm: 150, onde: 'square',
    lead: 'A4 . A4 C5 . A4 E5 . D5 . C5 . B4 . G4 . A4 . A4 C5 . A4 E5 . G5 . F5 . E5 - - . ',
    basse: 'A2 A2 . A2 F2 F2 . F2 G2 G2 . G2 E2 E2 . E2 ',
  },
  plaine: {
    bpm: 138, onde: 'square',
    lead: 'G5 . E5 G5 . E5 C5 . D5 . E5 . C5 - - . G5 . E5 G5 . E5 C6 . B5 . A5 . G5 - - . ',
    basse: 'C3 . G3 . C3 . G3 . F2 . C3 . G2 . D3 . ',
  },
  ville: {
    bpm: 120, onde: 'sawtooth',
    lead: 'E4 . . G4 . . A#4 . A4 . G4 . E4 - - . E4 . . G4 . . A#4 . B4 . A#4 . A4 - - . ',
    basse: 'E2 . E2 . E2 . E2 . D2 . D2 . C2 . B1 . ',
  },
  beton: {
    bpm: 160, onde: 'square',
    lead: 'C5 D5 E5 . G5 . E5 . A5 . G5 . E5 . D5 . C5 D5 E5 . G5 . C6 . B5 . A5 . G5 - - . ',
    basse: 'C3 . C3 C3 A2 . A2 A2 F2 . F2 F2 G2 . G2 G2 ',
  },
  victoire: {
    bpm: 140, onde: 'square',
    lead: 'C5 E5 G5 C6 - . G5 C6 - - - . A5 B5 C6 D6 E6 - - - D6 - C6 - - - - - . . . . ',
    basse: 'C3 . G3 . C3 . G3 . F3 . C4 . G3 . C3 . ',
  },
};

const NOMS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(n) {
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  if (!m) return 0;
  const midi = 12 * (+m[3] + 1) + NOMS[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
}
function parse(s) { return s.trim().split(/\s+/); }

export class Audio {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.muet = localStorage.getItem('sacha-muet') === '1';
    this.musique = null;
    this.prochaineNote = 0;
    this.pas = 0;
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
    this.busMusique.gain.value = 0.11;
    this.busMusique.connect(this.maitre);
    this.busSfx = this.ctx.createGain();
    this.busSfx.gain.value = 0.5;
    this.busSfx.connect(this.maitre);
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

  jouerMusique(nom) {
    if (!this.ctx) { this.musiqueEnAttente = nom; return; }
    if (this.nomMusique === nom) return;
    this.nomMusique = nom;
    this.musique = MUSIQUES[nom] ? {
      ...MUSIQUES[nom], leadNotes: parse(MUSIQUES[nom].lead), basseNotes: parse(MUSIQUES[nom].basse),
    } : null;
    this.pas = 0;
    this.prochaineNote = this.ctx.currentTime + 0.1;
  }
  arreterMusique() { this.musique = null; this.nomMusique = null; }

  // Appelé à chaque image : prépare les notes un peu à l'avance.
  update() {
    if (!this.ctx) return;
    if (this.musiqueEnAttente) { const n = this.musiqueEnAttente; this.musiqueEnAttente = null; this.jouerMusique(n); }
    const m = this.musique; if (!m) return;
    const dureePas = 60 / m.bpm / 2; // croches
    while (this.prochaineNote < this.ctx.currentTime + 0.2) {
      const t = this.prochaineNote;
      this.note(m.leadNotes, this.pas, t, dureePas, m.onde, 0.5);
      this.note(m.basseNotes, this.pas, t, dureePas, 'triangle', 0.9);
      this.pas++;
      this.prochaineNote += dureePas;
    }
  }

  note(notes, pas, t, dureePas, onde, vol) {
    const i = pas % notes.length;
    const n = notes[i];
    if (n === '-' || n === '.') return;
    let len = 1;
    while (notes[(i + len) % notes.length] === '-' && len < notes.length) len++;
    const o = this.ctx.createOscillator(); o.type = onde; o.frequency.value = freq(n);
    const g = this.ctx.createGain();
    const d = dureePas * len * 0.92;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.setValueAtTime(vol, t + d * 0.6);
    g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g).connect(this.busMusique);
    o.start(t); o.stop(t + d + 0.02);
  }
}
