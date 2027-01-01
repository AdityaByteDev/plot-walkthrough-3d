// Ground Floor 86'-115': Lush Open Garden & Lounge (38' × 29')
// Connected seamlessly from the Customer Parking crosswalk
import * as THREE from 'three';
import { FT, PLOT_W, LAYOUT, toX, toZ } from '../scene/config.js';
import { createRealisticTree, createRealisticShrub } from '../scene/foliage.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function addTree(parent, x, z, scale, mats, seed = 42) {
  const t = createRealisticTree(scale, seed, { castLeafShadow: true });
  t.position.set(x, 0, z);
  parent.add(t);
}

function addBench(parent, collision, x, z, rotY, mats) {
  const b = new THREE.Group();
  b.position.set(x, 0, z);
  b.rotation.y = rotY;
  [-0.68, 0.68].forEach((lx) => {
    addBox(b, 0.08, 0.42, 0.48, lx, 0.21, 0, mats.steelDark);
    addBox(b, 0.06, 0.46, 0.06, lx, 0.62, -0.2, mats.steelDark);
  });
  for (let i = 0; i < 3; i++) addBox(b, 1.62, 0.05, 0.13, 0, 0.44, -0.14 + i * 0.145, mats.deckWood);
  for (let i = 0; i < 2; i++) addBox(b, 1.62, 0.11, 0.04, 0, 0.64 + i * 0.14, -0.22, mats.deckWood);
  parent.add(b);
  const w = Math.abs(Math.cos(rotY)) > 0.5 ? 1.68 : 0.56;
  const d = Math.abs(Math.cos(rotY)) > 0.5 ? 0.56 : 1.68;
  collision.addBoxCenter(x, 0.45, z, w, 0.9, d, 'bench');
}

export function buildGarden(scene, mats, collision, registerLight) {
  const group = new THREE.Group();
  group.name = 'Ground_Open_Garden';

  const v0 = LAYOUT.gardenStartV; // 86'
  const v1 = LAYOUT.gardenEndV;   // 115'
  const gD = (v1 - v0) * FT;
  const midZ = toZ((v0 + v1) * 0.5);

  addBox(group, PLOT_W, 0.1, gD, 0, -0.05, midZ, mats.grass, false, true);

  // Compound wall (2.3 m high) around left, rear, right boundaries
  const wallH = 2.3;
  const wallT = 0.22;
  addBox(group, wallT, wallH, gD, toX(0) + wallT * 0.5, wallH * 0.5, midZ, mats.wallWarm);
  addBox(group, wallT + 0.08, 0.09, gD + 0.1, toX(0) + wallT * 0.5, wallH + 0.045, midZ, mats.wallDark);
  collision.addBoxCenter(toX(0) + wallT * 0.5, wallH * 0.5, midZ, wallT + 0.08, wallH, gD, 'wall');

  addBox(group, wallT, wallH, gD, toX(38) - wallT * 0.5, wallH * 0.5, midZ, mats.wallWarm);
  addBox(group, wallT + 0.08, 0.09, gD + 0.1, toX(38) - wallT * 0.5, wallH + 0.045, midZ, mats.wallDark);
  collision.addBoxCenter(toX(38) - wallT * 0.5, wallH * 0.5, midZ, wallT + 0.08, wallH, gD, 'wall');

  addBox(group, PLOT_W, wallH, wallT, 0, wallH * 0.5, toZ(v1) + wallT * 0.5, mats.wallWarm);
  addBox(group, PLOT_W + 0.1, 0.09, wallT + 0.08, 0, wallH + 0.045, toZ(v1) + wallT * 0.5, mats.wallDark);
  collision.addBoxCenter(0, wallH * 0.5, toZ(v1) + wallT * 0.5, PLOT_W, wallH, wallT + 0.08, 'wall');

  // Timber slat accent panels on rear wall
  for (let u = 5; u <= 33; u += 5.6) {
    addBox(group, 1.15, 1.45, 0.06, toX(u), 1.22, toZ(114.2), mats.deckWood, false, true);
  }

  // Graceful L-shaped stepping-stone pathway starting from Parking Court crosswalk (u=31.5', v=86'→107'→9')
  for (let v = 87.5; v <= 106.5; v += 2.6) {
    addBox(group, 0.96, 0.045, 0.58, toX(31.5), 0.022, toZ(v), mats.stoneStep, false, true);
  }
  for (let u = 29.0; u >= 9.0; u -= 2.5) {
    addBox(group, 0.58, 0.045, 0.96, toX(u), 0.022, toZ(106.5), mats.stoneStep, false, true);
  }

  // Central decorative water fountain / birdbath focal point
  const fx = toX(18.5);
  const fz = toZ(97.5);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.72, 14), mats.stoneStep);
  ped.position.set(fx, 0.36, fz);
  ped.castShadow = true;
  group.add(ped);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.14, 20), mats.ceramicWhite);
  basin.position.set(fx, 0.74, fz);
  group.add(basin);
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.54, 20),
    new THREE.MeshPhysicalMaterial({ color: 0x4dabf7, roughness: 0.05, metalness: 0.2, clearcoat: 1 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(fx, 0.815, fz);
  group.add(water);
  collision.addBoxCenter(fx, 0.45, fz, 1.25, 0.9, 1.25, 'fountain');

  // 5 Wooden-slat waiting & garden benches
  addBench(group, collision, toX(8.0), toZ(89.0), 0, mats);
  addBench(group, collision, toX(19.0), toZ(89.0), 0, mats);
  addBench(group, collision, toX(3.8), toZ(99.5), Math.PI / 2, mats);
  addBench(group, collision, toX(11.5), toZ(111.0), Math.PI, mats);
  addBench(group, collision, toX(26.5), toZ(111.0), Math.PI, mats);

  // Lush Perimeter Trees (realistic branching alpha-leaf trees)
  addTree(group, toX(3.2), toZ(90.5), 0.92, mats, 101);
  addTree(group, toX(3.2), toZ(110.5), 1.08, mats, 211);
  addTree(group, toX(34.8), toZ(110.5), 1.04, mats, 307);
  addTree(group, toX(34.8), toZ(93.5), 0.86, mats, 409);
  addTree(group, toX(19.0), toZ(111.6), 0.84, mats, 503);

  // Realistic layered ornamental shrubs
  [
    [2.2, 94.8], [2.2, 103.5], [35.8, 97.5], [35.8, 104.5],
    [7.2, 112.8], [15.0, 112.8], [23.0, 112.8], [30.8, 112.8],
  ].forEach(([u, v], i) => {
    const r = 0.52 + (i % 3) * 0.1;
    const bush = createRealisticShrub(r, 700 + i * 29);
    bush.position.set(toX(u), 0, toZ(v));
    group.add(bush);
  });

  // Warm Bollard Pathway Lights
  [[29.0, 89.5], [29.0, 99.0], [29.0, 104.5], [21.5, 104.5], [13.5, 104.5], [6.5, 95.0]].forEach(([u, v], i) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.68, 10), mats.steelDark);
    post.position.set(toX(u), 0.34, toZ(v));
    group.add(post);
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe8b8, emissive: 0xffc966, emissiveIntensity: 1.8 })
    );
    glow.position.set(toX(u), 0.58, toZ(v));
    group.add(glow);
    if (i % 2 === 0) {
      const p = new THREE.PointLight(0xffd388, 5, 9.5, 1.8);
      p.position.set(toX(u), 0.85, toZ(v));
      registerLight(p, 5);
      group.add(p);
    }
  });

  scene.add(group);
  return group;
}
