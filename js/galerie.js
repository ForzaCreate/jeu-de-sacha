// Petite page pour admirer les personnages en 3D (pratique pour en discuter avec Sacha).
import * as THREE from 'three';
import { Rendu } from './engine/rendu.js';
import { creerCiel } from './engine/ciel.js';
import { mat } from './engine/materials.js';
import { creerGobo, creerGiga, creerZombie, creerBoss, creerTambour, creerBouteille, creerSoleil } from './models/personnages.js';

const rendu = new Rendu(document.body), renderer = rendu.renderer;
const scene = new THREE.Scene();
const ciel = creerCiel(renderer, { haut: '#2a1a6a', milieu: '#6a3aa8', bas: '#e08ac0', sol: '#4a3490', soleil: [4, 6, 8], nuages: 0.45, cNuage: '#d8a0e0', cOmbre: '#6a4aa0' });
scene.add(ciel.dome); scene.environment = ciel.env.texture; scene.environmentIntensity = 0.8;
scene.add(new THREE.HemisphereLight(0xffffff, 0x554488, 0.6));
const d = new THREE.DirectionalLight(0xfff0dc, 2.8); d.position.set(6, 12, 14); d.castShadow = true; d.userData.ombres = true;
Object.assign(d.shadow.camera, { left: -15, right: 15, top: 9, bottom: -9 }); d.shadow.normalBias = 0.04; scene.add(d);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(0, 3.2, 17); camera.lookAt(0, 2, 0);
// galerie.html?zoom=0 à 6 : gros plan sur un personnage
const zoom = new URLSearchParams(location.search).get('zoom');
if (zoom !== null) { const x = -12.5 + ((+zoom || 0) + 0.5) * (25 / 7), h = +zoom === 3 ? 2.5 : 1.3; camera.position.set(x, h + 0.4, h * 4.2); camera.lookAt(x, h, 0); }

const sol = new THREE.Mesh(new THREE.CylinderGeometry(17, 17.4, 0.4, 96), mat(0x6a54b0, { tex: 'enduit', roughness: 0.4 }));
sol.position.y = -0.2; sol.receiveShadow = true; scene.add(sol);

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
  rendu.dessiner(scene, camera, dt);
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); rendu.redimensionner(); });
rendu.appliquer(scene);
