import * as THREE from 'three';

// Les matières du jeu (herbe, bois, brique, roche…) sont calculées par l'ordinateur au lieu
// d'être téléchargées : rien à charger, et chaque matière se répète sans couture visible.
// Chaque matière = une image de couleur + une image de relief (« normal map »).

// Hasard toujours identique : un décor ne change pas d'une partie à l'autre.
export function alea(graine = 1) {
  let s = graine >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const N = 512;

// Bruit doux qui se répète parfaitement (valeurs de 0 à 1).
function bruit(perX, perY, octaves, graine) {
  const out = new Float32Array(N * N);
  let amp = 1, total = 0;
  for (let o = 0; o < octaves; o++) {
    const px = perX << o, py = perY << o;
    const r = alea(graine + o * 101);
    const g = new Float32Array(px * py);
    for (let i = 0; i < g.length; i++) g[i] = r();
    // colonnes précalculées
    const x0 = new Int32Array(N), x1 = new Int32Array(N), fx = new Float32Array(N);
    for (let x = 0; x < N; x++) {
      const u = (x / N) * px, i = Math.floor(u), f = u - i;
      x0[x] = i % px; x1[x] = (i + 1) % px; fx[x] = f * f * (3 - 2 * f);
    }
    for (let y = 0; y < N; y++) {
      const v = (y / N) * py, j = Math.floor(v), f = v - j, fy = f * f * (3 - 2 * f);
      const a = (j % py) * px, b = ((j + 1) % py) * px;
      for (let x = 0; x < N; x++) {
        const h = g[a + x0[x]] + (g[a + x1[x]] - g[a + x0[x]]) * fx[x];
        const k = g[b + x0[x]] + (g[b + x1[x]] - g[b + x0[x]]) * fx[x];
        out[y * N + x] += (h + (k - h) * fy) * amp;
      }
    }
    total += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

// Cellules (cailloux, plaques, fissures) : d = distance au bord entre deux cellules, id = hasard de la cellule.
function cellules(n, graine) {
  const r = alea(graine);
  const px = new Float32Array(n * n), py = new Float32Array(n * n), pid = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) { px[i] = 0.15 + r() * 0.7; py[i] = 0.15 + r() * 0.7; pid[i] = r(); }
  const d = new Float32Array(N * N), id = new Float32Array(N * N), centre = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * n, v = (y / N) * n, ci = Math.floor(u), cj = Math.floor(v);
    let a = 9, b = 9, k = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = ((cj + j + n) % n) * n + ((ci + i + n) % n);
      const dx = ci + i + px[c] - u, dy = cj + j + py[c] - v, q = Math.sqrt(dx * dx + dy * dy);
      if (q < a) { b = a; a = q; k = pid[c]; } else if (q < b) b = q;
    }
    const o = y * N + x; d[o] = b - a; id[o] = k; centre[o] = a;
  }
  return { d, id, centre };
}

const pince = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const doux = (a, b, x) => { const t = pince((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mel = (a, b, k) => a + (b - a) * k;

// Chaque recette remplit H (relief 0..1) et C (gris/couleur 0..1, trois valeurs par point).
// Les couleurs sont claires : la couleur finale est donnée par le matériau.
const RECETTES = {
  herbe(H, C) {
    const a = bruit(6, 6, 4, 3), b = bruit(48, 48, 2, 9);
    for (let i = 0; i < H.length; i++) {
      H[i] = b[i] * 0.7 + a[i] * 0.3;
      const k = 0.62 + a[i] * 0.45 + (b[i] - 0.5) * 0.35;
      C[i * 3] = k * mel(0.85, 1.05, a[i]); C[i * 3 + 1] = k; C[i * 3 + 2] = k * 0.85;
    }
    return 2.5;
  },
  terre(H, C) {
    const a = bruit(4, 4, 5, 21), b = bruit(64, 64, 2, 5), c = cellules(22, 8);
    for (let i = 0; i < H.length; i++) {
      const caillou = c.id[i] > 0.72 ? doux(0.34, 0.12, c.centre[i]) : 0;
      H[i] = a[i] * 0.5 + b[i] * 0.2 + caillou * 0.45;
      const k = 0.66 + a[i] * 0.4 + (b[i] - 0.5) * 0.2;
      C[i * 3] = mel(k, 0.8 + c.id[i] * 0.2, caillou); C[i * 3 + 1] = mel(k * 0.97, 0.82 + c.id[i] * 0.2, caillou); C[i * 3 + 2] = mel(k * 0.92, 0.88 + c.id[i] * 0.2, caillou);
    }
    return 3;
  },
  roche(H, C) {
    const a = bruit(4, 4, 6, 31), b = bruit(3, 9, 5, 77), c = cellules(5, 15);
    for (let i = 0; i < H.length; i++) {
      const crete = 1 - Math.abs(a[i] * 2 - 1);
      const fente = doux(0.0, 0.09, c.d[i] + (b[i] - 0.5) * 0.1);
      H[i] = crete * 0.55 + b[i] * 0.35 + fente * 0.25;
      const k = (0.5 + crete * 0.3 + b[i] * 0.3) * mel(0.72, 1, fente);
      C[i * 3] = k; C[i * 3 + 1] = k * 0.98; C[i * 3 + 2] = k * 0.96;
    }
    return 5;
  },
  paille(H, C) {
    const a = bruit(90, 5, 3, 151), b = bruit(6, 60, 3, 152), c = bruit(4, 4, 3, 153);
    for (let i = 0; i < H.length; i++) {
      const brin = Math.max(a[i], b[i]);
      H[i] = brin;
      const k = 0.35 + brin * 0.75 + (c[i] - 0.5) * 0.25;
      C[i * 3] = k; C[i * 3 + 1] = k * 0.95; C[i * 3 + 2] = k * 0.8;
    }
    return 3;
  },
  // Paroi de montagne : arêtes et éboulis, sans plaques.
  falaise(H, C) {
    const a = bruit(5, 5, 7, 141), b = bruit(12, 3, 6, 142), c = bruit(3, 3, 4, 143);
    for (let i = 0; i < H.length; i++) {
      const arete = 1 - Math.abs(a[i] * 2 - 1), strie = 1 - Math.abs(b[i] * 2 - 1);
      H[i] = arete * 0.6 + strie * 0.5;
      const k = 0.38 + arete * 0.3 + strie * 0.25 + (c[i] - 0.5) * 0.35;
      C[i * 3] = k; C[i * 3 + 1] = k * 0.97; C[i * 3 + 2] = k * 0.95;
    }
    return 6;
  },
  // Dalles de lave refroidie : grandes plaques séparées par des fissures profondes.
  basalte(H, C) {
    const a = bruit(5, 5, 6, 41), c = cellules(6, 23), f = bruit(12, 12, 3, 17);
    for (let i = 0; i < H.length; i++) {
      const plaque = doux(0.02, 0.14, c.d[i] + (f[i] - 0.5) * 0.14);
      H[i] = plaque * 0.7 + a[i] * 0.4 + c.id[i] * 0.1;
      const k = mel(0.28, 0.7 + c.id[i] * 0.22 + (a[i] - 0.5) * 0.5, plaque);
      C[i * 3] = k; C[i * 3 + 1] = k * 0.95; C[i * 3 + 2] = k * 0.95;
    }
    return 5;
  },
  bois(H, C) {
    const a = bruit(3, 40, 4, 51), b = bruit(2, 5, 3, 52);
    for (let i = 0; i < H.length; i++) {
      const v = a[i], veine = 0.5 + 0.5 * Math.sin((b[i] * 9 + a[i] * 1.5) * 6.28);
      H[i] = v * 0.7 + veine * 0.2;
      const k = 0.68 + v * 0.3 + veine * 0.1;
      C[i * 3] = k; C[i * 3 + 1] = k * 0.96; C[i * 3 + 2] = k * 0.9;
    }
    return 1.6;
  },
  parquet(H, C) {
    const a = bruit(3, 60, 4, 61), rangs = 8, r = alea(62);
    const teinte = Array.from({ length: rangs * 2 }, () => 0.72 + r() * 0.28), dec = Array.from({ length: rangs }, () => r());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, v = (y / N) * rangs, j = Math.floor(v), fv = v - j;
      const u = ((x / N) + dec[j]) * 2, p = Math.floor(u) % 2, fu = u - Math.floor(u);
      const bord = Math.min(doux(0, 0.045, Math.min(fv, 1 - fv)), doux(0, 0.008, Math.min(fu, 1 - fu)));
      const g = a[(i + p * 9000 + j * 5120) % a.length];
      H[i] = bord * 0.8 + g * 0.2;
      const k = teinte[j * 2 + p] * (0.82 + g * 0.3) * mel(0.35, 1, bord);
      C[i * 3] = k; C[i * 3 + 1] = k * 0.96; C[i * 3 + 2] = k * 0.9;
    }
    return 2.2;
  },
  brique(H, C) {
    const a = bruit(24, 24, 4, 71), b = bruit(3, 3, 3, 72), rangs = 12, cols = 6, r = alea(73);
    const teinte = Array.from({ length: rangs * cols }, () => 0.72 + r() * 0.3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, v = (y / N) * rangs, j = Math.floor(v), fv = v - j;
      const u = (x / N) * cols + (j % 2) * 0.5, p = Math.floor(u) % cols, fu = u - Math.floor(u);
      const e = Math.min(Math.min(fv, 1 - fv), Math.min(fu, 1 - fu) * 2) + (a[i] - 0.5) * 0.06;
      const m = doux(0.05, 0.13, e);
      H[i] = m * 0.75 + a[i] * 0.3;
      const k = teinte[j * cols + p] * (0.85 + a[i] * 0.25) * (0.86 + b[i] * 0.25);
      const joint = 0.8 + a[i] * 0.2;
      C[i * 3] = mel(joint, k, m); C[i * 3 + 1] = mel(joint, k * 0.97, m); C[i * 3 + 2] = mel(joint, k * 0.95, m);
    }
    return 3;
  },
  enduit(H, C) {
    const a = bruit(40, 40, 3, 81), b = bruit(3, 3, 4, 82);
    for (let i = 0; i < H.length; i++) {
      H[i] = a[i] * 0.6 + b[i] * 0.4;
      const k = 0.84 + b[i] * 0.16 + (a[i] - 0.5) * 0.1;
      C[i * 3] = k; C[i * 3 + 1] = k; C[i * 3 + 2] = k;
    }
    return 1.4;
  },
  beton(H, C) {
    const a = bruit(4, 4, 5, 91), b = bruit(70, 70, 2, 92), t = bruit(24, 2, 4, 93), r = alea(94);
    const bulles = Array.from({ length: 90 }, () => [r() * N, r() * N, 1 + r() * 2.4]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, u = ((x / N) * 2) % 1, v = ((y / N) * 2) % 1;
      const j = doux(0.002, 0.012, Math.min(Math.min(u, 1 - u), Math.min(v, 1 - v)));
      const qx = Math.abs(u - 0.5) - 0.34, qy = Math.abs(v - 0.5) - 0.34, trou = doux(0.018, 0.026, Math.hypot(qx, qy));
      H[i] = j * 0.6 + trou * 0.4 + a[i] * 0.15 + b[i] * 0.08;
      const k = (0.74 + a[i] * 0.22 + (b[i] - 0.5) * 0.1) * (0.88 + t[i] * 0.2) * mel(0.55, 1, j) * mel(0.45, 1, trou);
      C[i * 3] = k; C[i * 3 + 1] = k; C[i * 3 + 2] = k * 1.01;
    }
    for (const [bx, by, q] of bulles) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      if (x * x + y * y > q * q) continue;
      const i = ((Math.floor(by) + y + N) % N) * N + ((Math.floor(bx) + x + N) % N);
      H[i] -= 0.2; C[i * 3] *= 0.75; C[i * 3 + 1] *= 0.75; C[i * 3 + 2] *= 0.75;
    }
    return 2.4;
  },
  asphalte(H, C) {
    const a = bruit(5, 5, 4, 101), b = bruit(128, 128, 2, 102), c = cellules(3, 103), f = bruit(10, 10, 4, 104);
    for (let i = 0; i < H.length; i++) {
      const fente = doux(0.0, 0.018, Math.abs(c.d[i] + (f[i] - 0.5) * 0.25));
      H[i] = b[i] * 0.55 + a[i] * 0.2 + fente * 0.3;
      const k = (0.68 + a[i] * 0.26 + (b[i] - 0.5) * 0.4) * mel(0.55, 1, fente);
      C[i * 3] = k; C[i * 3 + 1] = k; C[i * 3 + 2] = k;
    }
    return 2;
  },
  dalles(H, C) {
    const a = bruit(20, 20, 4, 111), b = bruit(3, 3, 3, 112), r = alea(113), n = 4;
    const teinte = Array.from({ length: n * n }, () => 0.8 + r() * 0.2);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, u = (x / N) * n, v = (y / N) * n, ci = Math.floor(u), cj = Math.floor(v);
      const e = Math.min(Math.min(u - ci, 1 - u + ci), Math.min(v - cj, 1 - v + cj)), m = doux(0.008, 0.03, e);
      H[i] = m * 0.8 + a[i] * 0.2;
      const k = teinte[cj * n + ci] * (0.84 + a[i] * 0.18 + b[i] * 0.1) * mel(0.5, 1, m);
      C[i * 3] = k; C[i * 3 + 1] = k * 0.99; C[i * 3 + 2] = k * 0.97;
    }
    return 2;
  },
  tissu(H, C) {
    const a = bruit(6, 6, 4, 121);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, sx = Math.sin((x / N) * 6.283 * 64), sy = Math.sin((y / N) * 6.283 * 64);
      const fil = (sx * sy > 0 ? Math.abs(sx) : Math.abs(sy));
      H[i] = fil * 0.5 + a[i] * 0.5;
      const k = 0.78 + fil * 0.12 + a[i] * 0.16;
      C[i * 3] = k; C[i * 3 + 1] = k; C[i * 3 + 2] = k;
    }
    return 1.3;
  },
  peau(H, C) {
    const a = bruit(8, 8, 4, 131), c = cellules(9, 132);
    for (let i = 0; i < H.length; i++) {
      const tache = c.id[i] > 0.7 ? doux(0.42, 0.1, c.centre[i]) : 0;
      H[i] = a[i] * 0.6 + tache * 0.3;
      const k = 0.8 + a[i] * 0.22;
      C[i * 3] = k * mel(1, 0.72, tache); C[i * 3 + 1] = k * mel(1, 0.82, tache); C[i * 3 + 2] = k * mel(1, 0.7, tache);
    }
    return 1.6;
  },
};

// Combien de mètres du jeu couvre une image avant de se répéter.
export const TUILE = {
  herbe: 5, terre: 3, roche: 5, falaise: 9, basalte: 7, bois: 2, parquet: 4, brique: 3, enduit: 3,
  beton: 6, asphalte: 7, dalles: 6, tissu: 1, paille: 2, peau: 1,
};

function donnees(tab, srgb) {
  const t = new THREE.DataTexture(tab, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

const faites = new Map();
export function matiere(nom) {
  if (faites.has(nom)) return faites.get(nom);
  const H = new Float32Array(N * N), C = new Float32Array(N * N * 3);
  const force = RECETTES[nom](H, C);
  const c = new Uint8Array(N * N * 4), n = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, o = i * 4;
    c[o] = pince(C[i * 3]) * 255; c[o + 1] = pince(C[i * 3 + 1]) * 255; c[o + 2] = pince(C[i * 3 + 2]) * 255; c[o + 3] = 255;
    const nx = (H[y * N + ((x + N - 1) % N)] - H[y * N + ((x + 1) % N)]) * force;
    const ny = (H[((y + N - 1) % N) * N + x] - H[((y + 1) % N) * N + x]) * force;
    const l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    n[o] = (nx * l * 0.5 + 0.5) * 255; n[o + 1] = (ny * l * 0.5 + 0.5) * 255; n[o + 2] = (l * 0.5 + 0.5) * 255; n[o + 3] = 255;
  }
  const m = { map: donnees(c, true), normalMap: donnees(n, false) };
  faites.set(nom, m);
  return m;
}

// Quatre bruits différents rangés dans les 4 couleurs d'une seule image (lave, ciel, fumée).
let texBruit = null;
export function textureBruit() {
  if (texBruit) return texBruit;
  const b = [bruit(4, 4, 6, 201), bruit(8, 8, 5, 202), bruit(3, 3, 5, 203), bruit(16, 16, 4, 204)];
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 4; k++) d[i * 4 + k] = pince((b[k][i] - 0.5) * 1.7 + 0.5) * 255;
  texBruit = donnees(d, false);
  return texBruit;
}
