// Ground Floor 61'-86': Dedicated Customer Parking & Turning Court (38' × 25')
// Includes 3 full-size painted parking bays (2 sleek parked customer cars + 1 open bay),
// generous turning apron connected straight to the 12.5 ft driveway lane, pedestrian crosswalk,
// directional signage, and warm LED bollard lighting!
import * as THREE from 'three';
import { FT, PLOT_W, GROUND_CEIL_Y, WALL_T, LAYOUT, toX, toZ } from '../scene/config.js';
import { createSignTexture } from '../materials/pbrMaterials.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function buildParkedCar(parent, collision, x, z, color, mats, isHatch = false) {
  const car = new THREE.Group();
  car.position.set(x, 0, z);
  car.rotation.y = Math.PI; // Nose facing front/driveway? Actually tail to driveway or nose to curb

  const paintMat = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.18, metalness: 0.58, clearcoat: 1.0, clearcoatRoughness: 0.06,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1a26, roughness: 0.05, metalness: 0.45, clearcoat: 1.0,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.25, metalness: 0.9 });

  const w = isHatch ? 1.76 : 1.84;
  const len = isHatch ? 4.05 : 4.42;
  const lowerH = isHatch ? 0.54 : 0.5;
  const cy = isHatch ? 0.54 : 0.52;
  const cabinH = isHatch ? 0.58 : 0.52;
  const cabinLen = isHatch ? 2.3 : 2.2;

  addBox(car, w, lowerH, len, 0, cy, 0, paintMat, true, true);
  addBox(car, w * 0.96, lowerH * 0.48, 0.46, 0, cy - 0.1, len * 0.46, mats.steelDark, true, true);
  addBox(car, w * 0.96, lowerH * 0.42, 0.3, 0, cy - 0.12, -len * 0.48, mats.steelDark, true, true);

  addBox(car, w * 0.84, cabinH, cabinLen, 0, cy + lowerH * 0.5 + cabinH * 0.45, -0.18, paintMat, true, true);
  addBox(car, w * 0.855, cabinH * 0.72, cabinLen * 0.84, 0, cy + lowerH * 0.5 + cabinH * 0.42, -0.18, glassMat, false, false);
  const ws = addBox(car, w * 0.81, cabinH * 0.85, 0.4, 0, cy + lowerH * 0.5 + cabinH * 0.35, -0.18 + cabinLen * 0.5, glassMat, false, false);
  ws.rotation.x = -0.6;
  const rw = addBox(car, w * 0.81, cabinH * 0.78, 0.38, 0, cy + lowerH * 0.5 + cabinH * 0.33, -0.18 - cabinLen * 0.49, glassMat, false, false);
  rw.rotation.x = 0.58;

  // Lights
  addBox(car, w * 0.82, 0.055, 0.05, 0, cy + lowerH * 0.22, len * 0.502,
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff6ff, emissiveIntensity: 0.5 }), false, false);
  addBox(car, w * 0.82, 0.06, 0.05, 0, cy + lowerH * 0.24, -len * 0.502,
    new THREE.MeshStandardMaterial({ color: 0xd9382e, emissive: 0xaa1a14, emissiveIntensity: 0.6 }), false, false);

  const wr = 0.32;
  [[-w * 0.49, wr, len * 0.31], [w * 0.49, wr, len * 0.31],
   [-w * 0.49, wr, -len * 0.31], [w * 0.49, wr, -len * 0.31]].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, 0.23, 16), mats.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    car.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.62, wr * 0.62, 0.245, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, wy, wz);
    car.add(rim);
  });

  parent.add(car);
  collision.addBoxCenter(x, 0.9, z, w + 0.08, 1.8, len + 0.1, 'parked_car');
}

export function buildParkingCourt(scene, mats, collision, registerLight) {
  const group = new THREE.Group();
  group.name = 'Ground_Customer_Parking';

  const v0 = LAYOUT.parkingStartV; // 61'
  const v1 = LAYOUT.parkingEndV;   // 86'
  const pD = (v1 - v0) * FT;
  const midZ = toZ((v0 + v1) * 0.5);

  // Full-width asphalt/concrete parking & turning court
  addBox(group, PLOT_W, 0.1, pD, 0, -0.05, midZ, mats.driveway, false, true);

  // Left & Right boundary walls matching plot height
  const h = GROUND_CEIL_Y;
  addBox(group, WALL_T, h, pD, toX(0) + WALL_T * 0.5, h * 0.5, midZ, mats.wallWarm);
  collision.addBoxCenter(toX(0) + WALL_T * 0.5, h * 0.5, midZ, WALL_T + 0.04, h, pD, 'wall');
  addBox(group, WALL_T, h, pD, toX(38) - WALL_T * 0.5, h * 0.5, midZ, mats.wallWarm);
  collision.addBoxCenter(toX(38) - WALL_T * 0.5, h * 0.5, midZ, WALL_T + 0.04, h, pD, 'wall');

  // 3 Generous Full-Size Customer Parking Bays (8.2 ft wide × 17.5 ft deep) along rear edge (v = 67'–84.5')
  const whitePaint = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.65 });
  const bayStarts = [1.0, 9.2, 17.4, 25.6];
  bayStarts.forEach((u) => {
    addBox(group, 0.11, 0.014, 17.0 * FT, toX(u), 0.008, toZ(75.5), whitePaint, false, true);
  });

  // Ground "P" stencil markers + yellow wheel stops
  const pTex = createSignTexture('P', 'CUSTOMER', {
    width: 256, height: 256, bg: '#20364c', borderColor: '#ffd43b', fg: '#ffd43b', subColor: '#ffffff', titleSize: 120, subSize: 32,
  });
  [5.1, 13.3, 21.5].forEach((u, i) => {
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.6 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(toX(u), 0.012, toZ(70.2));
    group.add(pad);

    // Wheel stop near garden edge
    addBox(group, 1.65, 0.12, 0.18, toX(u), 0.06, toZ(83.2), mats.yellowPaint, true, true);

    // Park 2 customer cars in bays 1 & 2, leave Bay 3 open so markings stay clearly visible!
    if (i === 0) buildParkedCar(group, collision, toX(u), toZ(75.5), 0x8c2f39, mats, false); // Deep crimson sedan
    if (i === 1) buildParkedCar(group, collision, toX(u), toZ(75.5), 0x707984, mats, true);  // Graphite hatchback
  });

  // Clear pedestrian zebra crosswalk from Parking Court into Open Garden (u = 28'–35', v = 84.5')
  for (let u = 28.0; u <= 35.0; u += 1.4) {
    addBox(group, 0.24, 0.015, 1.25, toX(u), 0.009, toZ(83.8), whitePaint, false, true);
  }

  // Painted directional turn arrow in wide right turning apron (u = 31.8')
  addBox(group, 0.16, 0.014, 1.8, toX(31.8), 0.008, toZ(72.0), mats.yellowPaint, false, true);
  const aL = addBox(group, 0.14, 0.014, 0.62, toX(30.9), 0.008, toZ(70.8), mats.yellowPaint, false, true);
  aL.rotation.y = 0.72;
  const aR = addBox(group, 0.14, 0.014, 0.62, toX(32.7), 0.008, toZ(70.8), mats.yellowPaint, false, true);
  aR.rotation.y = -0.72;

  // Overhead Customer Parking Signage on the Detailing Room rear wall (v = 61')
  const pkSignTex = createSignTexture('CUSTOMER PARKING', '3 RESERVED BAYS  •  GARDEN & BISTRO ACCESS', {
    width: 1024, height: 180, bg: '#162738', borderColor: '#ffd43b', fg: '#ffd43b', subColor: '#ffffff', titleSize: 58, subSize: 28,
  });
  const pkSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 0.76),
    new THREE.MeshStandardMaterial({ map: pkSignTex, emissiveMap: pkSignTex, emissive: 0xffffff, emissiveIntensity: 0.42 })
  );
  pkSign.rotation.y = Math.PI;
  pkSign.position.set(toX(12.8), 2.85, toZ(61.15));
  group.add(pkSign);

  // Subtle recessed LED ceiling strips under overhanging rear dining slab (v = 61'–72')
  [8, 19, 31.5].forEach((u) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.05, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3db, emissiveIntensity: 1.45 })
    );
    strip.position.set(toX(u), GROUND_CEIL_Y - 0.03, toZ(66.5));
    group.add(strip);
    const p = new THREE.PointLight(0xffefd6, 8.5, 15, 1.7);
    p.position.set(toX(u), GROUND_CEIL_Y - 0.35, toZ(67.0));
    registerLight(p, 8.5);
    group.add(p);
  });

  // Low stone edge curb separating Parking Bays from Open Garden lawn (leave walkway open u = 27'–36.5')
  addBox(group, 26.2 * FT, 0.22, 0.26, toX(13.6), 0.11, toZ(85.85), mats.stoneStep, true, true);
  collision.addBoxCenter(toX(13.6), 0.14, toZ(85.85), 26.2 * FT, 0.28, 0.3, 'curb');

  // Warm ambient parking court lights along rear edge curb
  [5.0, 21.0, 36.2].forEach((u) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.85, 10), mats.steelDark);
    post.position.set(toX(u), 0.425, toZ(85.4));
    group.add(post);
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.058, 0.15, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe8b8, emissive: 0xffc966, emissiveIntensity: 1.8 })
    );
    glow.position.set(toX(u), 0.72, toZ(85.4));
    group.add(glow);
    const pl = new THREE.PointLight(0xffd58a, 5, 10, 1.8);
    pl.position.set(toX(u), 1.0, toZ(84.8));
    registerLight(pl, 5);
    group.add(pl);
  });

  scene.add(group);
  return group;
}
