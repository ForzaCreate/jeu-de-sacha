import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const v = new THREE.Vector3();

// Tout ce qui s'affiche par-dessus la 3D : vies, score, objectif, bulles…
export class Hud {
  constructor() {
    this.el = $('hud');
    this.bulles = [];
    this.flottants = [];
    this.messageTimer = 0;
  }

  montrer(oui) { this.el.classList.toggle('cache', !oui); if (!oui) this.viderBulles(); }

  vies(n, max) {
    let s = '';
    for (let i = 0; i < max; i++) s += i < n ? '❤️' : '<span class="perdue">❤️</span>';
    $('hud-vies').innerHTML = s;
  }
  niveau(texte) { $('hud-niveau').textContent = texte; }
  objectif(texte) {
    const o = $('hud-objectif');
    o.textContent = texte || '';
    o.classList.remove('etiquette');
    o.style.visibility = texte ? 'visible' : 'hidden';
  }
  // L'étiquette en haut de l'écran : un titre, et l'aide en dessous.
  etiquette(titre, aide) {
    this.objectif(titre);
    const p = document.createElement('small'); p.textContent = aide;
    $('hud-objectif').appendChild(p);
    $('hud-objectif').classList.add('etiquette');
  }
  score(n) { $('hud-score').textContent = '⭐ ' + n; }
  boss(vie, max, nom = 'ROI ZOMBIE') {
    const b = $('hud-boss');
    if (vie == null) { b.classList.add('cache'); return; }
    b.classList.remove('cache');
    $('hud-boss-nom').textContent = nom;
    $('hud-boss-vie').style.width = Math.max(0, (vie / max) * 100) + '%';
  }
  feu(n) { const f = $('feu'); f.classList.toggle('cache', n == null); f.dataset.n = n; } // le petit feu tricolore : 0 rouge, 1 orange, 2 vert
  mire(oui) { $('mire').classList.toggle('cache', !oui); } // le rond et les traits quand on vise avec l'arc
  viseur(oui) { $('viseur').classList.toggle('cache', !oui); this.viseurActif = oui; }

  // Des boutons au milieu d'une scène : [{ texte, fn, vert, coin }]. Un clic les fait disparaître. null = rien.
  choix(liste) {
    const c = $('choix');
    c.innerHTML = '';
    c.classList.toggle('cache', !liste);
    c.classList.toggle('coin', !!liste && !!liste[0].coin);
    for (const { texte, fn, vert } of liste || []) {
      const b = document.createElement('button');
      b.className = 'btn-petit grand' + (vert ? ' vert' : ''); b.textContent = texte;
      b.onclick = () => { this.choix(null); fn(); };
      c.appendChild(b);
    }
  }
  choisir() { const b = $('choix').firstChild; if (b) b.click(); }           // touche Entrée = le premier bouton

  message(texte, duree = 1.6) {
    const m = $('message');
    m.textContent = texte;
    m.classList.remove('cache');
    m.style.animation = 'none'; void m.offsetWidth; m.style.animation = '';
    this.messageTimer = duree;
  }

  // Bulle de dialogue au-dessus d'un objet 3D.
  bulle(objet, texte, duree = 2.5, hauteur = 2) {
    const d = document.createElement('div');
    d.className = 'bulle';
    d.textContent = texte;
    $('bulles').appendChild(d);
    this.bulles.push({ d, objet, duree, hauteur });
  }

  // Texte qui monte et disparaît (« +1 »).
  flottant(pos, texte, couleur) {
    const d = document.createElement('div');
    d.className = 'flottant';
    d.textContent = texte;
    if (couleur) d.style.color = couleur;
    $('bulles').appendChild(d);
    this.flottants.push({ d, pos: pos.clone(), vie: 0.9 });
  }

  // Petit rond qui s'agrandit là où on a cliqué
  onde(x, y) {
    const d = document.createElement('div');
    d.className = 'onde';
    d.style.left = x + 'px'; d.style.top = y + 'px';
    document.getElementById('bulles').appendChild(d);
    setTimeout(() => d.remove(), 450);
  }

  viderBulles() {
    for (const b of this.bulles) b.d.remove();
    for (const f of this.flottants) f.d.remove();
    this.bulles = []; this.flottants = [];
    $('message').classList.add('cache');
  }

  update(dt, camera, input) {
    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0) $('message').classList.add('cache');
    }
    const w = innerWidth, h = innerHeight;
    this.bulles = this.bulles.filter((b) => {
      b.duree -= dt;
      if (b.duree <= 0) { b.d.remove(); return false; }
      b.objet.getWorldPosition(v); v.y += b.hauteur;
      v.project(camera);
      const moitie = (b.largeur ??= b.d.offsetWidth) / 2 + 12;             // la bulle reste toujours dans l'écran
      b.d.style.left = Math.min(w - moitie, Math.max(moitie, ((v.x + 1) / 2) * w)) + 'px';
      b.d.style.top = ((1 - v.y) / 2) * h + 'px';
      return true;
    });
    this.flottants = this.flottants.filter((f) => {
      f.vie -= dt;
      if (f.vie <= 0) { f.d.remove(); return false; }
      v.copy(f.pos).project(camera);
      f.d.style.left = ((v.x + 1) / 2) * w + 'px';
      f.d.style.top = ((1 - v.y) / 2) * h + 'px';
      return true;
    });
    if (this.viseurActif && input) {
      const s = $('viseur').style;
      s.left = input.mouse.px + 'px'; s.top = input.mouse.py + 'px';
    }
  }
}
