// Transition entre deux scènes : un rond noir se referme sur Gobo, puis s'ouvre sur la scène suivante.
const el = () => document.getElementById('fondu');

function dessine(r, cx = 50, cy = 50) {
  // r en % de la diagonale ; 0 = tout noir, 100 = tout visible
  const e = el();
  if (r >= 100) { e.style.background = 'none'; return; }
  e.style.background = `radial-gradient(circle at ${cx}% ${cy}%, transparent ${r}vmax, #000 ${r + 0.3}vmax)`;
}

function anime(de, a, duree) {
  return new Promise((ok) => {
    const t0 = performance.now();
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / (duree * 1000));
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // douceur
      dessine(de + (a - de) * e);
      if (k < 1) requestAnimationFrame(pas); else ok();
    };
    requestAnimationFrame(pas);
  });
}

export const transition = {
  fermer: (duree = 0.6) => anime(100, 0, duree),
  ouvrir: (duree = 0.7) => anime(0, 100, duree),
  noir: () => dessine(0),
};
