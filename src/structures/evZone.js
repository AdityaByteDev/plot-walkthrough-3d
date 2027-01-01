// Ground Floor 0'-33.5':
// - 3 generous 8 ft EV Charging Bays (2 parked EVs + 1 open marked bay) with 3 DC Fast Chargers
// - Electrical & Transformer Room (0.5'-8.4')
// - NEW: Dedicated Customer Washroom for EV & Car Wash (8.6'-16.7') w/ vanity, mirror & 2 WC stalls
// - Glazed Staircase Lobby & U-shaped stairs to First Floor (16.9'-25.2')
// - HUGE 12.5 ft (3.81 m) unobstructed Driveway Lane (25.5'-38.0', running straight 0'-61' to Customer Parking!)
import * as THREE from 'three';
import {
  FT, FLOOR_H, GROUND_CEIL_Y, WALL_T, INT_WALL_T,
  LAYOUT, toX, toZ,
} from '../scene/config.js';
import { createElectricalPanelTexture, createSignTexture } from '../materials/pbrMaterials.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function buildEVVehicle(parent, collision, x, z, style, mats) {
  const car = new THREE.Group();
  car.position.set(x, 0, z);
  car.rotation.y = Math.PI; // Nose facing charger (-Z)

  const isSUV = style === 'suv';
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: isSUV ? 0xf0f4f8 : 0x136073,
    roughness: 0.16,
    metalness: isSUV ? 0.25 : 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f1a26, roughness: 0.05, metalness: 0.45, clearcoat: 1.0,
  });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcfd6de, roughness: 0.25, metalness: 0.9 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdff6ff, emissiveIntensity: 1.25 });
  const taillightMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2218, emissiveIntensity: 1.3 });

  const w = isSUV ? 1.88 : 1.8;
  const len = isSUV ? 4.42 : 4.32;
  const lowerH = isSUV ? 0.6 : 0.48;
  const cy = isSUV ? 0.58 : 0.5;
  const cabinH = isSUV ? 0.64 : 0.5;
  const cabinLen = isSUV ? 2.5 : 2.15;

  addBox(car, w, lowerH, len, 0, cy, 0, paintMat, true, true);
  addBox(car, w * 0.96, lowerH * 0.52, 0.52, 0, cy - 0.08, len * 0.45, mats.steelDark, true, true);
  addBox(car, w * 0.96, lowerH * 0.44, 0.3, 0, cy - 0.14, -len * 0.48, mats.steelDark, true, true);

  const cabinZ = isSUV ? -0.22 : -0.16;
  addBox(car, w * 0.84, cabinH, cabinLen, 0, cy + lowerH * 0.5 + cabinH * 0.45, cabinZ, paintMat, true, true);
  addBox(car, w * 0.855, cabinH * 0.72, cabinLen * 0.84, 0, cy + lowerH * 0.5 + cabinH * 0.42, cabinZ, glassMat, false, false);
  const ws = addBox(car, w * 0.81, cabinH * 0.86, 0.42, 0, cy + lowerH * 0.5 + cabinH * 0.36, cabinZ + cabinLen * 0.5, glassMat, false, false);
  ws.rotation.x = -0.6;
  const rw = addBox(car, w * 0.81, cabinH * 0.8, 0.4, 0, cy + lowerH * 0.5 + cabinH * 0.34, cabinZ - cabinLen * 0.49, glassMat, false, false);
  rw.rotation.x = 0.58;

  addBox(car, w * 0.86, 0.06, 0.055, 0, cy + lowerH * 0.25, len * 0.502, headlightMat, false, false);
  addBox(car, w * 0.84, 0.065, 0.05, 0, cy + lowerH * 0.26, -len * 0.502, taillightMat, false, false);
  addBox(car, 0.46, 0.1, 0.03, 0, cy - 0.08, -len * 0.505, mats.evGreenPaint, false, false);

  const wheelR = isSUV ? 0.34 : 0.31;
  [[-w * 0.49, wheelR, len * 0.31], [w * 0.49, wheelR, len * 0.31],
   [-w * 0.49, wheelR, -len * 0.31], [w * 0.49, wheelR, -len * 0.31]].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.24, 16), mats.rubber);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    car.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wheelR * 0.64, wheelR * 0.64, 0.255, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, wy, wz);
    car.add(rim);
  });

  parent.add(car);
  collision.addBoxCenter(x, 0.9, z, w + 0.06, 1.8, len + 0.08, 'ev_car');
}

function buildChargerPedestal(parent, collision, x, z, ledColor, cableEnd, mats, idx) {
  const ch = new THREE.Group();
  ch.position.set(x, 0, z);
  addBox(ch, 0.6, 0.14, 0.5, 0, 0.07, 0, mats.concrete, true, true);
  addBox(ch, 0.42, 1.56, 0.3, 0, 0.92, 0, mats.wallDark, true, true);
  addBox(ch, 0.34, 1.38, 0.04, 0, 0.92, 0.155, mats.ceramicWhite, false, false);

  const ledMat = new THREE.MeshStandardMaterial({
    color: ledColor, emissive: ledColor, emissiveIntensity: 1.9, roughness: 0.2,
  });
  addBox(ch, 0.28, 0.07, 0.05, 0, 1.52, 0.16, ledMat, false, false);

  const screenTex = createSignTexture(
    idx === 2 ? 'FAST 22kW' : 'DC 60kW',
    idx === 2 ? 'BAY OPEN • READY' : 'CHARGING • 82%',
    { width: 256, height: 192, bg: '#091926', borderColor: idx === 2 ? '#4dabf7' : '#38d9a9', fg: idx === 2 ? '#74c0fc' : '#38d9a9', subColor: '#ffffff', titleSize: 38, subSize: 22 }
  );
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.18),
    new THREE.MeshStandardMaterial({ map: screenTex, emissiveMap: screenTex, emissive: 0xffffff, emissiveIntensity: 0.7 })
  );
  screen.position.set(0, 1.24, 0.18);
  ch.add(screen);

  parent.add(ch);
  collision.addBoxCenter(x, 0.9, z, 0.64, 1.8, 0.54, 'ev_charger');

  if (cableEnd) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x + 0.22, 1.02, z + 0.05),
      new THREE.Vector3(x + 0.32, 0.36, z + 0.6),
      new THREE.Vector3(cableEnd.x * 0.6 + x * 0.4, 0.28, cableEnd.z + 0.25),
      new THREE.Vector3(cableEnd.x, cableEnd.y, cableEnd.z),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.022, 8, false), mats.rubber);
    tube.castShadow = true;
    parent.add(tube);
  }
  return ledMat;
}

export function buildEVZone(scene, mats, collision, registerLight) {
  const group = new THREE.Group();
  group.name = 'Ground_EV_Washroom_Driveway';
  const animatedLeds = [];
  const h = GROUND_CEIL_Y;

  // ── 1. Floors: EV Plaza (0'-33.5', u=0'-25.5') & HUGE 12.5 ft Driveway Lane (0'-61', u=25.5'-38') ──
  addBox(group, 25.5 * FT, 0.1, LAYOUT.evEndV * FT, toX(12.75), -0.05, toZ(LAYOUT.evEndV * 0.5), mats.evEpoxy, false, true);
  addBox(group, 12.5 * FT, 0.1, 61.2 * FT, toX(31.75), -0.05, toZ(30.6), mats.driveway, false, true);

  // Driveway wide lane markings & entry chevrons (ZERO columns or obstructions!)
  for (let v = 7; v <= 56; v += 12) {
    addBox(group, 0.15, 0.012, 1.65, toX(31.75), 0.008, toZ(v), mats.yellowPaint, false, true);
    const arrowL = addBox(group, 0.12, 0.012, 0.55, toX(31.0), 0.008, toZ(v + 0.95), mats.yellowPaint, false, true);
    arrowL.rotation.y = 0.68;
    const arrowR = addBox(group, 0.12, 0.012, 0.55, toX(32.5), 0.008, toZ(v + 0.95), mats.yellowPaint, false, true);
    arrowR.rotation.y = -0.68;
  }
  // Crisp dashed white divider line separating EV Plaza from 12.5 ft Driveway
  for (let v = 2; v < 60; v += 3.2) {
    addBox(group, 0.09, 0.012, 1.5, toX(25.5), 0.007, toZ(v), mats.ceramicWhite, false, true);
  }

  // ── 2. 3 Spacious EV Charging Bays (each 8.0 ft wide × 17.5 ft deep!) ──
  [0.8, 8.8, 16.8, 24.8].forEach((u) => {
    addBox(group, 0.09, 0.012, 17.5 * FT, toX(u), 0.009, toZ(10.5), mats.evGreenPaint, false, true);
  });

  const bayLabels = ['EV BAY 1', 'EV BAY 2', 'EV BAY 3'];
  const bayCenters = [4.8, 12.8, 20.8];
  bayCenters.forEach((u, i) => {
    const tex = createSignTexture(bayLabels[i], i === 2 ? '⚡ OPEN • 22kW' : '⚡ FAST 60kW', {
      width: 512, height: 220, bg: '#137a5b', borderColor: '#ffffff', fg: '#ffffff', subColor: '#c3fae8', titleSize: 66, subSize: 34,
    });
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 0.72),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(toX(u), 0.011, toZ(18.0));
    group.add(pad);
    addBox(group, 1.5, 0.11, 0.16, toX(u), 0.055, toZ(17.1), mats.yellowPaint, true, true);
  });

  // Park 2 sleek EVs (Bays 1 & 2) + leave Bay 3 open so users can walk/inspect the charger & green bay markings!
  buildEVVehicle(group, collision, toX(4.8), toZ(9.8), 'suv', mats);
  buildEVVehicle(group, collision, toX(12.8), toZ(9.8), 'sedan', mats);

  // Shift charger pedestals to left edge of each bay so the Customer Washroom doorway (u=11.4'-14.2') is 100% unobstructed!
  animatedLeds.push(buildChargerPedestal(group, collision, toX(2.0), toZ(19.8), 0x38d9a9, { x: toX(4.8) - 0.9, y: 0.76, z: toZ(14.3) }, mats, 0));
  animatedLeds.push(buildChargerPedestal(group, collision, toX(9.8), toZ(19.8), 0x38d9a9, { x: toX(12.8) - 0.85, y: 0.72, z: toZ(14.2) }, mats, 1));
  animatedLeds.push(buildChargerPedestal(group, collision, toX(17.6), toZ(19.8), 0x4dabf7, null, mats, 2));

  // Clear pedestrian walkway right behind charger pedestals connecting EV Bays → Washroom → Stair Lobby!
  addBox(group, 24.4 * FT, 0.014, 1.9 * FT, toX(12.8), 0.008, toZ(21.1), mats.stoneStep, false, true);

  // ── 3. Outer Structural Walls & Non-intrusive Edge Columns ──
  // Left boundary wall (0'–33.5')
  addBox(group, WALL_T, h, LAYOUT.evEndV * FT, toX(0) + WALL_T * 0.5, h * 0.5, toZ(LAYOUT.evEndV * 0.5), mats.wallWarm);
  collision.addBoxCenter(toX(0) + WALL_T * 0.5, h * 0.5, toZ(LAYOUT.evEndV * 0.5), WALL_T + 0.04, h, LAYOUT.evEndV * FT, 'wall');

  // Right boundary wall along the 12.5 ft driveway (0'–61')
  addBox(group, WALL_T, h, 61 * FT, toX(38) - WALL_T * 0.5, h * 0.5, toZ(30.5), mats.wallWarm);
  collision.addBoxCenter(toX(38) - WALL_T * 0.5, h * 0.5, toZ(30.5), WALL_T + 0.04, h, 61 * FT, 'wall');

  // Dividing wall behind service block (v = 33.5', u = 0'–25.3')
  addBox(group, 25.3 * FT, h, WALL_T, toX(12.65), h * 0.5, toZ(LAYOUT.evEndV), mats.wallWarm);
  collision.addBoxCenter(toX(12.65), h * 0.5, toZ(LAYOUT.evEndV), 25.3 * FT, h, WALL_T + 0.04, 'wall');

  // Structural columns tucked flush along the edge of EV zone (leaves 12.5 ft lane 100% open!)
  [[0.4, 0.5], [25.25, 0.5], [37.6, 0.5], [25.25, 22.0], [25.25, 33.3]].forEach(([u, v]) => {
    addBox(group, 0.34, h, 0.34, toX(u), h * 0.5, toZ(v), mats.wallDark, true, true);
    collision.addBoxCenter(toX(u), h * 0.5, toZ(v), 0.38, h, 0.38, 'column');
  });

  // EV Plaza overhead header sign (front)
  const evSignTex = createSignTexture('EV CHARGING PLAZA', '3 FAST-CHARGE BAYS  •  CUSTOMER WASHROOM & STAIRS →', {
    width: 1280, height: 180, bg: '#0b261f', borderColor: '#38d9a9', fg: '#38d9a9', subColor: '#f8f9fa', titleSize: 56, subSize: 28,
  });
  const evSign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 0.78),
    new THREE.MeshStandardMaterial({ map: evSignTex, emissiveMap: evSignTex, emissive: 0xffffff, emissiveIntensity: 0.5 })
  );
  evSign.position.set(toX(12.8), 3.05, toZ(0.75));
  group.add(evSign);

  // Clean "12.5 FT DRIVE-IN" overhead banner over the wide driveway mouth!
  const drvSignTex = createSignTexture('DRIVE-IN  →', 'WASH • PARKING • GARDEN', {
    width: 768, height: 160, bg: '#18212c', borderColor: '#ffd43b', fg: '#ffd43b', subColor: '#ffffff', titleSize: 54, subSize: 28,
  });
  const drvSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.66),
    new THREE.MeshStandardMaterial({ map: drvSignTex, emissiveMap: drvSignTex, emissive: 0xffffff, emissiveIntensity: 0.45 })
  );
  drvSign.position.set(toX(31.75), 3.05, toZ(0.75));
  group.add(drvSign);

  // ── 4. Electrical Room (u = 0.5'–8.4', v = 22.2'–33.2') ──
  const er = LAYOUT.elecRoom;
  const erD = (er.v1 - er.v0) * FT;
  const erMidZ = toZ((er.v0 + er.v1) * 0.5);
  addBox(group, 4.8 * FT, h, INT_WALL_T, toX(er.u0 + 2.4), h * 0.5, toZ(er.v0), mats.wallWarm);
  collision.addBoxCenter(toX(er.u0 + 2.4), h * 0.5, toZ(er.v0), 4.8 * FT, h, INT_WALL_T + 0.04, 'wall');
  addBox(group, 2.5 * FT, h - 2.2, INT_WALL_T, toX(6.55), 2.2 + (h - 2.2) * 0.5, toZ(er.v0), mats.wallWarm);
  addBox(group, 0.6 * FT, h, INT_WALL_T, toX(8.1), h * 0.5, toZ(er.v0), mats.wallWarm);
  addBox(group, INT_WALL_T, h, erD, toX(er.u1), h * 0.5, erMidZ, mats.wallWarm);
  collision.addBoxCenter(toX(er.u1), h * 0.5, erMidZ, INT_WALL_T + 0.04, h, erD, 'wall');

  const erDoor = new THREE.Group();
  erDoor.position.set(toX(5.3), 0, toZ(er.v0));
  erDoor.rotation.y = -0.62;
  addBox(erDoor, 0.74, 2.18, 0.05, 0.37, 1.09, 0, mats.steelDark);
  const hvTex = createSignTexture('ELECTRICAL', 'DANGER • 415V', {
    width: 512, height: 220, bg: '#fcc419', borderColor: '#111111', fg: '#111111', subColor: '#c92a2a', titleSize: 54, subSize: 34,
  });
  const hvLbl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.24), new THREE.MeshStandardMaterial({ map: hvTex }));
  hvLbl.position.set(0.37, 1.5, 0.03);
  erDoor.add(hvLbl);
  group.add(erDoor);

  // Transformer + Switchgear panel
  addBox(group, 1.0, 1.32, 1.0, toX(3.0), 0.72, toZ(29.6), mats.steelDark);
  for (let i = -3; i <= 3; i++) addBox(group, 0.03, 1.05, 1.12, toX(3.0) + i * 0.13, 0.74, toZ(29.6), mats.steelGalv, false, false);
  collision.addBoxCenter(toX(3.0), 0.72, toZ(29.6), 1.08, 1.45, 1.15, 'transformer');
  const pTex = createElectricalPanelTexture();
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 1.95, 1.65),
    [new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.4, metalness: 0.5 }), mats.steelDark, mats.steelDark, mats.steelDark, mats.steelDark, mats.steelDark]
  );
  panel.position.set(toX(1.35), 0.975, toZ(25.2));
  group.add(panel);
  collision.addBoxCenter(toX(1.35), 1.0, toZ(25.2), 0.55, 2.0, 1.7, 'panel');

  // ── 5. NEW: Ground-Floor Customer Washroom for EV & Car Wash (u = 8.6'–16.7', v = 22.2'–33.2') ──
  const cw = LAYOUT.custWashroom;
  const cwW = (cw.u1 - cw.u0) * FT;
  const cwD = (cw.v1 - cw.v0) * FT;
  const cwMidX = toX((cw.u0 + cw.u1) * 0.5);
  const cwMidZ = toZ((cw.v0 + cw.v1) * 0.5);

  // Clean ceramic tiled floor inside Customer Washroom
  addBox(group, cwW, 0.035, cwD, cwMidX, 0.0175, cwMidZ, mats.restroomFloor, false, true);
  // Front wall with inviting doorway (open u = 11.4'–14.2' facing EV plaza & walkway!)
  addBox(group, 2.8 * FT, h, INT_WALL_T, toX(cw.u0 + 1.4), h * 0.5, toZ(cw.v0), mats.wallWashTile);
  collision.addBoxCenter(toX(cw.u0 + 1.4), h * 0.5, toZ(cw.v0), 2.8 * FT, h, INT_WALL_T + 0.04, 'wall');
  addBox(group, 2.5 * FT, h, INT_WALL_T, toX(cw.u1 - 1.25), h * 0.5, toZ(cw.v0), mats.wallWashTile);
  collision.addBoxCenter(toX(cw.u1 - 1.25), h * 0.5, toZ(cw.v0), 2.5 * FT, h, INT_WALL_T + 0.04, 'wall');
  addBox(group, 2.8 * FT, h - 2.25, INT_WALL_T, toX(12.8), 2.25 + (h - 2.25) * 0.5, toZ(cw.v0), mats.wallWashTile);

  // Right partition wall dividing Washroom & Staircase Lobby
  addBox(group, INT_WALL_T, h, cwD, toX(cw.u1), h * 0.5, cwMidZ, mats.wallWashTile);
  collision.addBoxCenter(toX(cw.u1), h * 0.5, cwMidZ, INT_WALL_T + 0.04, h, cwD, 'wall');

  // Glowing "CUSTOMER WASHROOM" signage directly above the doorway
  const wcSignTex = createSignTexture('WASHROOM  WC', 'EV & CAR WASH CUSTOMERS', {
    width: 640, height: 160, bg: '#10344d', borderColor: '#74c0fc', fg: '#ffffff', subColor: '#a5d8ff', titleSize: 48, subSize: 26,
  });
  const wcSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.95, 0.48),
    new THREE.MeshStandardMaterial({ map: wcSignTex, emissiveMap: wcSignTex, emissive: 0xffffff, emissiveIntensity: 0.55 })
  );
  wcSign.position.set(cwMidX, 2.68, toZ(cw.v0) + 0.08);
  group.add(wcSign);

  // Marble vanity counter + ceramic sink + backlit mirror (left interior wall)
  addBox(group, 0.55, 0.85, 1.35, toX(9.7), 0.425, toZ(26.2), mats.marble);
  const sink = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.1, 14), mats.ceramicWhite);
  sink.position.set(toX(9.7), 0.88, toZ(26.2));
  group.add(sink);
  addBox(group, 0.04, 0.88, 1.15, toX(8.85), 1.5, toZ(26.2), mats.stainless, false, false);
  collision.addBoxCenter(toX(9.7), 0.5, toZ(26.2), 0.62, 1.0, 1.4, 'vanity');

  // Hand dryer box next to vanity
  addBox(group, 0.16, 0.24, 0.22, toX(8.95), 1.15, toZ(23.8), mats.ceramicWhite);

  // 2 private WC stalls along rear wall (divider + ceramic toilets)
  addBox(group, 0.06, 2.0, 1.45, toX(12.6), 1.0, toZ(30.9), mats.wallDark);
  [10.7, 14.7].forEach((tu) => {
    addBox(group, 0.42, 0.42, 0.58, toX(tu), 0.21, toZ(31.8), mats.ceramicWhite);
    addBox(group, 0.42, 0.46, 0.2, toX(tu), 0.63, toZ(32.55), mats.ceramicWhite);
    collision.addBoxCenter(toX(tu), 0.45, toZ(31.9), 0.5, 0.9, 0.72, 'toilet');
  });

  // Bright warm-white ceiling LED inside Customer Washroom
  const wcLight = new THREE.PointLight(0xf0f8ff, 7.5, 9, 1.7);
  wcLight.position.set(cwMidX, h - 0.35, cwMidZ);
  registerLight(wcLight, 7.5);
  group.add(wcLight);

  // ── 6. Glazed Staircase Lobby & U-Shaped Stairs (u = 16.9'–25.2', v = 22.0'–33.2') ──
  const st = LAYOUT.stair;
  const f1X = toX((st.flight1U0 + st.flight1U1) * 0.5);
  const f1W = (st.flight1U1 - st.flight1U0) * FT;
  const f2X = toX((st.flight2U0 + st.flight2U1) * 0.5);
  const f2W = (st.flight2U1 - st.flight2U0) * FT;
  const runStartZ = toZ(st.runStartV);
  const runEndZ = toZ(st.runEndV);
  const runLen = Math.abs(runEndZ - runStartZ);
  const treadD = runLen / st.stepsPerFlight;
  const riserH = st.midY / st.stepsPerFlight;

  // Front glass screen
  addBox(group, 4.1 * FT, h, 0.06, toX(19.0), h * 0.5, toZ(st.v0), mats.glassClear, false, false);
  collision.addBoxCenter(toX(19.0), h * 0.5, toZ(st.v0), 4.1 * FT, h, 0.12, 'glass_wall');

  // Side glass along driveway (leaves generous entrance doorway v = 19.2'–23.6' right off driveway!)
  const sgLen = (st.v1 - 23.6) * FT;
  addBox(group, 0.06, h, sgLen, toX(st.u1), h * 0.5, toZ((st.v1 + 23.6) * 0.5), mats.glassClear, false, false);
  collision.addBoxCenter(toX(st.u1), h * 0.5, toZ((st.v1 + 23.6) * 0.5), 0.14, h, sgLen, 'glass_wall');

  const stSignTex = createSignTexture('RESTAURANT 1F ↑', 'STAIRCASE ENTRY', {
    width: 512, height: 140, bg: '#1d1f24', borderColor: '#f5b962', fg: '#f5b962', subColor: '#ffffff', titleSize: 42, subSize: 28,
  });
  const stSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.44),
    new THREE.MeshStandardMaterial({ map: stSignTex, emissiveMap: stSignTex, emissive: 0xffffff, emissiveIntensity: 0.45 })
  );
  stSign.rotation.y = Math.PI / 2;
  stSign.position.set(toX(25.44), 2.95, toZ(22.2));
  group.add(stSign);

  // Flight 1 (Ground → Mid-landing)
  for (let i = 0; i < st.stepsPerFlight; i++) {
    const sy = (i + 1) * riserH;
    const sz = runStartZ - (i + 0.5) * treadD;
    addBox(group, f1W, 0.055, treadD + 0.02, f1X, sy - 0.0275, sz, mats.oakWood);
    addBox(group, f1W * 0.96, riserH - 0.02, 0.02, f1X, sy - riserH * 0.5, sz + treadD * 0.48, mats.steelDark, false, true);
  }
  const slopeAngle = Math.atan2(st.midY, runLen);
  const diagLen = Math.hypot(runLen, st.midY);
  [-f1W * 0.45, f1W * 0.45].forEach((ox) => {
    const beam = addBox(group, 0.07, 0.18, diagLen, f1X + ox, st.midY * 0.5 - 0.11, (runStartZ + runEndZ) * 0.5, mats.steelDark, true, false);
    beam.rotation.x = -slopeAngle;
  });

  // Mid-landing slab
  const landW = (st.flight1U1 - st.flight2U0) * FT;
  const landD = (st.v1 - st.runEndV) * FT;
  const landX = toX((st.flight2U0 + st.flight1U1) * 0.5);
  const landZ = toZ((st.runEndV + st.v1) * 0.5);
  addBox(group, landW, 0.14, landD, landX, st.midY - 0.07, landZ, mats.oakWood);
  addBox(group, landW, 0.08, landD, landX, st.midY - 0.16, landZ, mats.steelDark, true, false);

  // Flight 2 (Mid-landing → First Floor)
  for (let i = 0; i < st.stepsPerFlight; i++) {
    const sy = st.midY + (i + 1) * riserH;
    const sz = runEndZ + (i + 0.5) * treadD;
    addBox(group, f2W, 0.055, treadD + 0.02, f2X, sy - 0.0275, sz, mats.oakWood);
    addBox(group, f2W * 0.96, riserH - 0.02, 0.02, f2X, sy - riserH * 0.5, sz - treadD * 0.48, mats.steelDark, false, true);
  }
  [-f2W * 0.45, f2W * 0.45].forEach((ox) => {
    const beam = addBox(group, 0.07, 0.18, diagLen, f2X + ox, st.midY + st.midY * 0.5 - 0.11, (runStartZ + runEndZ) * 0.5, mats.steelDark, true, false);
    beam.rotation.x = slopeAngle;
  });

  // Central stair divider glass
  const railX = toX((st.flight1U0 + st.flight2U1) * 0.5);
  addBox(group, 0.06, 0.95, runLen, railX, st.midY + 0.5, (runStartZ + runEndZ) * 0.5, mats.glassBalustrade, false, false);
  collision.addBoxCenter(railX, 2.2, (runStartZ + runEndZ) * 0.5, 0.08, 4.4, runLen, 'stair_divider');

  const stairLight = new THREE.PointLight(0xffdfb0, 8.5, 13, 1.8);
  stairLight.position.set(landX, st.midY + 1.8, landZ + 0.8);
  registerLight(stairLight, 8.5);
  group.add(stairLight);

  // Smooth collision ramps for effortless FPS stair climbing
  collision.addRamp(toX(st.flight1U0), toX(st.flight1U1), runEndZ, runStartZ, st.midY, 0.0, 'stair_flight_1');
  collision.addFloor(toX(st.flight2U0) - 0.1, toX(st.flight1U1) + 0.1, toZ(st.v1), runEndZ + 0.1, st.midY, 'stair_mid_landing');
  collision.addRamp(toX(st.flight2U0), toX(st.flight2U1), runEndZ, runStartZ, st.midY, FLOOR_H, 'stair_flight_2');
  collision.addFloor(toX(st.flight2U0) - 0.15, toX(st.flight2U1) + 0.15, runStartZ - 0.1, toZ(st.v0) + 0.25, FLOOR_H, 'stair_top_apron');

  // Overhead recessed ceiling lights (EV + wide 12.5 ft Driveway)
  [[4.8, 9], [12.8, 9], [20.8, 9], [12.8, 20.5], [31.75, 10], [31.75, 25], [31.75, 42], [31.75, 56]].forEach(([u, v], idx) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(idx < 4 ? 1.5 : 1.0, 0.05, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5e0, emissiveIntensity: 1.45 })
    );
    strip.position.set(toX(u), h - 0.03, toZ(v));
    group.add(strip);
    if (idx % 2 === 0 || idx < 3) {
      const p = new THREE.PointLight(0xfff1dc, idx < 4 ? 8.5 : 7, 14, 1.8);
      p.position.set(toX(u), h - 0.28, toZ(v));
      registerLight(p, idx < 4 ? 8.5 : 7);
      group.add(p);
    }
  });

  scene.add(group);
  return {
    group,
    update(time) {
      animatedLeds.forEach((mat, i) => {
        mat.emissiveIntensity = 1.5 + Math.sin(time * 2.5 + i * 1.4) * 0.5;
      });
    },
  };
}
