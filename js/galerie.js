// Petite page pour admirer les personnages en 3D (pratique pour en discuter avec Sacha).
import * as THREE from 'three';
import { creerGobo, creerGiga, creerZombie, creerBoss, creerTambour, creerBouteille, creerSoleil } from './models/personnages.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b1440);
scene.add(new THREE.HemisphereLight(0xffffff, 0x554488, 1.6));
const d = new THREE.DirectionalLight(0xffffff, 1.8); d.position.set(3, 6, 8); scene.add(d);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 3.2, 17); camera.lookAt(0, 2, 0);
if (location.search.includes('zoom')) { camera.position.set(-8.6, 1.4, 6); camera.lookAt(-8.6, 1.1, 0); }

const sol = new THREE.Mesh(new THREE.CircleGeometry(18, 48), new THREE.MeshLambertMaterial({ color: 0x3a2c70 }));
sol.rotation.x = -Math.PI / 2; scene.add(sol);

const soleil = creerSoleil(); soleil.position.y = 1;
const liste = [
  ['Gobo', creerGobo()], ['Giga', creerGiga()], ['Zombie', { ...creerZombie(1.3), estZombie: true }], ['Boss zombie', creerBoss()],
  ['Tambour', creerTambour()], ['Jus d’orange', creerBouteille()], ['Soleil', { objet: soleil }],
];
const largeur = 25;
liste.forEach(([nom, p], i) => {
  p.objet.position.x = -largeur / 2 + (i + 0.5) * (largeur / liste.length);
  scene.add(p.objet);
  const n = document.createElement('div'); n.textContent = nom; document.getElementById('noms').appendChild(n);
  p.etiquette = n;
});
let t0 = performance.now();
renderer.setAnimationLoop((t) => {
  const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
  for (const [, p] of liste) {
    p.objet.rotation.y = Math.sin(t / 1500) * 0.8;
    if (p.anim) p.anim(dt, p.estZombie ? 1 : { vitesse: 2 });
  }
  for (const [, p] of liste) {
    const v = p.objet.position.clone().project(camera);
    p.etiquette.style.left = ((v.x + 1) / 2) * innerWidth + 'px';
  }
  renderer.render(scene, camera);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
