// Clavier + souris.
// On lit e.code (la position physique de la touche) : Z Q S D sur un clavier
// AZERTY = W A S D sur un clavier QWERTY. Les deux marchent donc sans réglage.

const GAUCHE = ['KeyA', 'ArrowLeft'];      // Q en AZERTY
const DROITE = ['KeyD', 'ArrowRight'];
const HAUT = ['KeyW', 'ArrowUp'];          // Z en AZERTY
const BAS = ['KeyS', 'ArrowDown'];
const SAUT = ['Space'];
const MUR = ['KeyN'];                    // sauter d'un mur à l'autre
const VISER = ['KeyO'];                  // viser avec l'arc
const TIRER = ['KeyV'];                  // tirer une flèche
const EPEE = ['Digit5', 'Numpad5'];      // coup d'épée

export class Input {
  constructor(element) {
    this.down = new Set();
    this.pressed = new Set();   // appuyées depuis la dernière image
    this.clicks = [];           // clics de cette image {x, y} en coordonnées écran normalisées (-1..1)
    this.mouse = { x: 0, y: 0, px: 0, py: 0 };
    this.element = element;

    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!this.down.has(e.code)) this.pressed.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    addEventListener('mousemove', (e) => {
      this.mouse.px = e.clientX; this.mouse.py = e.clientY;
      this.mouse.x = (e.clientX / innerWidth) * 2 - 1;
      this.mouse.y = -(e.clientY / innerHeight) * 2 + 1;
    });
    element.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.clicks.push({ x: (e.clientX / innerWidth) * 2 - 1, y: -(e.clientY / innerHeight) * 2 + 1 });
    });
    element.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  any(codes) { return codes.some((c) => this.down.has(c)); }
  anyPressed(codes) { return codes.some((c) => this.pressed.has(c)); }

  get gauche() { return this.any(GAUCHE); }
  get droite() { return this.any(DROITE); }
  get haut() { return this.any(HAUT); }
  get bas() { return this.any(BAS); }
  get saut() { return this.any(SAUT); }
  get viserAppuye() { return this.anyPressed(VISER); }
  get tirerAppuye() { return this.anyPressed(TIRER); }
  get epeeAppuyee() { return this.anyPressed(EPEE); }
  get murAppuye() { return this.anyPressed(MUR); }
  get sautAppuye() { return this.anyPressed(SAUT); }

  // À appeler à la fin de chaque image.
  finImage() { this.pressed.clear(); this.clicks.length = 0; }
}
