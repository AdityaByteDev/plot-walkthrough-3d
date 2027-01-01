// Ground Floor 33.5'-61': Spacious Covered Car Wash Bay (25.5' × 27.5') with wide entry off 12.5 ft Driveway,
// steel portal trusses, overhead swivel spray booms, drainage grates, wet specular puddles,
// Detailing & Water-Recycling Room (53'-60.8'), and soft radial toggleable water/foam spray particles
import * as THREE from 'three';
import { FT, GROUND_CEIL_Y, WALL_T, INT_WALL_T, LAYOUT, toX, toZ } from '../scene/config.js';
import { createSignTexture } from '../materials/pbrMaterials.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

export function buildCarWash(scene, mats, collision, registerLight) {
  const group = new THREE.Group();
  group.name = 'Ground_Car_Wash';

  const h = GROUND_CEIL_Y;
  const v0 = LAYOUT.washStartV; // 33.5'
  const v1 = LAYOUT.washEndV;   // 61.0'
  const bayW = 25.5 * FT;
  const bayD = (v1 - v0) * FT;
  const bayMidX = toX(12.75);
  const bayMidZ = toZ((v0 + v1) * 0.5);

  addBox(group, bayW, 0.1, bayD, bayMidX, -0.05, bayMidZ, mats.washFloor, false, true);

  // Left boundary wall
  addBox(group, WALL_T, h, bayD, toX(0) + WALL_T * 0.5, h * 0.5, bayMidZ, mats.wallWashTile);
  collision.addBoxCenter(toX(0) + WALL_T * 0.5, h * 0.5, bayMidZ, WALL_T + 0.04, h, bayD, 'wall');

  // Wide open entry framing facing the 12.5 ft Driveway (19 ft wide clear swing-in!)
  addBox(group, 0.34, h, 0.34, toX(25.25), h * 0.5, toZ(53.0), mats.steelDark);
  collision.addBoxCenter(toX(25.25), h * 0.5, toZ(53.0), 0.38, h, 0.38, 'column');
  addBox(group, 0.34, h, 0.34, toX(25.25), h * 0.5, toZ(60.8), mats.steelDark);
  collision.addBoxCenter(toX(25.25), h * 0.5, toZ(60.8), 0.38, h, 0.38, 'column');

  // Wash bay signage facing driveway
  const washSignTex = createSignTexture('CAR WASH BAY', 'FOAM • HIGH-PRESSURE • RECYCLED WATER', {
    width: 1024, height: 180, bg: '#0c3547', borderColor: '#4dabf7', fg: '#74c0fc', subColor: '#ffffff', titleSize: 64, subSize: 28,
  });
  const washBanner = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.72, 5.2),
    [
      new THREE.MeshStandardMaterial({ map: washSignTex, emissiveMap: washSignTex, emissive: 0xffffff, emissiveIntensity: 0.4 }),
      new THREE.MeshStandardMaterial({ map: washSignTex, emissiveMap: washSignTex, emissive: 0xffffff, emissiveIntensity: 0.4 }),
      mats.steelDark, mats.steelDark, mats.steelDark, mats.steelDark,
    ]
  );
  washBanner.position.set(toX(25.25), h - 0.38, toZ(43.2));
  group.add(washBanner);

  // Steel roof trusses
  [35.5, 40.5, 45.5, 50.5].forEach((tv) => {
    const tz = toZ(tv);
    addBox(group, bayW - 0.5, 0.09, 0.1, bayMidX, h - 0.42, tz, mats.steelGalv, true, false);
    addBox(group, bayW - 0.5, 0.09, 0.1, bayMidX, h - 0.12, tz, mats.steelGalv, false, false);
    for (let u = 2.5; u <= 22.5; u += 3.2) {
      const strut = addBox(group, 0.05, 0.36, 0.05, toX(u), h - 0.27, tz, mats.steelDark, false, false);
      strut.rotation.z = (Math.floor(u) % 2 === 0 ? 1 : -1) * 0.65;
    }
  });
  [6, 12.75, 19.5].forEach((u) => {
    addBox(group, 0.06, 0.06, 18 * FT, toX(u), h - 0.18, toZ(43.0), mats.steelDark, false, false);
  });

  // Overhead swivel spray boom + hanging wands
  const boomGroup = new THREE.Group();
  boomGroup.position.set(toX(12.75), h - 0.56, toZ(43.2));
  boomGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 16), mats.stainless));
  addBox(boomGroup, 3.6, 0.08, 0.08, 0, -0.1, 0, mats.stainless, false, false);
  [-1.55, -0.55, 0.55, 1.55].forEach((nx) => {
    const noz = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 8), mats.brass);
    noz.rotation.x = Math.PI;
    noz.position.set(nx, -0.18, 0);
    boomGroup.add(noz);
  });
  [-1.4, 1.4].forEach((hx) => {
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(hx, -0.14, 0),
      new THREE.Vector3(hx * 1.1, -1.0, 0.16),
      new THREE.Vector3(hx * 0.96, -1.7, -0.08),
    ]);
    boomGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 12, 0.02, 6, false), mats.steelDark));
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.55, 8), mats.stainless);
    wand.rotation.x = 0.25;
    wand.position.set(hx * 0.96, -1.9, -0.12);
    boomGroup.add(wand);
  });
  group.add(boomGroup);

  // Bold Wash Arch Gantry
  const archZ = toZ(43.2);
  [-2.5, 2.5].forEach((ox) => addBox(group, 0.14, 2.75, 0.14, bayMidX + ox, 1.375, archZ, mats.evGreenPaint));
  addBox(group, 5.14, 0.15, 0.15, bayMidX, 2.75, archZ, mats.evGreenPaint);
  collision.addBoxCenter(bayMidX - 2.5, 1.375, archZ, 0.2, 2.75, 0.2, 'wash_arch');
  collision.addBoxCenter(bayMidX + 2.5, 1.375, archZ, 0.2, 2.75, 0.2, 'wash_arch');

  // Recessed floor drainage grates
  addBox(group, 5.2, 0.016, 0.55, bayMidX, 0.008, toZ(43.2), mats.grate, false, true);
  addBox(group, 0.45, 0.016, 4.4, toX(2.6), 0.008, toZ(43.2), mats.grate, false, true);

  // Glossy wet specular puddles
  [
    { u: 9.5, v: 40.5, rx: 1.75, rz: 1.2 },
    { u: 15.8, v: 45.8, rx: 1.55, rz: 1.5 },
    { u: 7.2, v: 48.0, rx: 1.25, rz: 1.0 },
    { u: 19.2, v: 39.2, rx: 1.15, rz: 0.9 },
  ].forEach((pd) => {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 24), mats.wetPuddle);
    disc.rotation.x = -Math.PI / 2;
    disc.scale.set(pd.rx, pd.rz, 1);
    disc.position.set(toX(pd.u), 0.012, toZ(pd.v));
    group.add(disc);
  });

  // Soap/wax dispensers along left wall
  [0x339af0, 0xf06595, 0xfcc419].forEach((col, i) => {
    addBox(group, 0.24, 0.5, 0.3, toX(0.95), 1.45, toZ(39.0 + i * 2.2),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }));
  });
  collision.addBoxCenter(toX(0.95), 1.2, toZ(41.2), 0.36, 1.8, 1.8, 'wash_dispensers');

  // Cool vapor-tight LED strips
  [38.5, 43.2, 48.5].forEach((v) => {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.06, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd9f2ff, emissiveIntensity: 1.55 })
    );
    strip.position.set(bayMidX, h - 0.5, toZ(v));
    group.add(strip);
    const p = new THREE.PointLight(0xd9f4ff, 10, 14, 1.7);
    p.position.set(bayMidX, h - 0.85, toZ(v));
    registerLight(p, 10);
    group.add(p);
  });

  // ── Detailing / Water-Recycling Room (v = 53'-60.8', u = 0.5'-25.2') ──
  const dr = LAYOUT.detailRoom;
  const drD = (dr.v1 - dr.v0) * FT;
  const drMidZ = toZ((dr.v0 + dr.v1) * 0.5);

  // Viewing glass front wall + open door at u = 15'–18.5'
  const leftW = 14.5 * FT;
  addBox(group, leftW, 1.08, INT_WALL_T, toX(dr.u0 + 7.25), 0.54, toZ(dr.v0), mats.wallWashTile);
  addBox(group, leftW, 0.65, INT_WALL_T, toX(dr.u0 + 7.25), h - 0.325, toZ(dr.v0), mats.wallWashTile);
  addBox(group, leftW - 0.4, h - 1.73, 0.05, toX(dr.u0 + 7.25), 1.08 + (h - 1.73) * 0.5, toZ(dr.v0), mats.glassClear, false, false);
  collision.addBoxCenter(toX(dr.u0 + 7.25), h * 0.5, toZ(dr.v0), leftW, h, INT_WALL_T + 0.04, 'wall');

  addBox(group, 3.5 * FT, h - 2.25, INT_WALL_T, toX(16.75), 2.25 + (h - 2.25) * 0.5, toZ(dr.v0), mats.wallWashTile);
  addBox(group, 6.7 * FT, h, INT_WALL_T, toX(21.85), h * 0.5, toZ(dr.v0), mats.wallWashTile);
  collision.addBoxCenter(toX(21.85), h * 0.5, toZ(dr.v0), 6.7 * FT, h, INT_WALL_T + 0.04, 'wall');

  // Rear wall separating Detailing Room from Customer Parking Court (v = 61')
  addBox(group, 25.4 * FT, h, WALL_T, bayMidX, h * 0.5, toZ(61.0), mats.wallWarm);
  collision.addBoxCenter(bayMidX, h * 0.5, toZ(61.0), 25.4 * FT, h, WALL_T + 0.04, 'wall');
  // Right wall along driveway
  addBox(group, INT_WALL_T, h, drD, toX(25.25), h * 0.5, drMidZ, mats.wallWashTile);
  collision.addBoxCenter(toX(25.25), h * 0.5, drMidZ, INT_WALL_T + 0.04, h, drD, 'wall');

  const drSignTex = createSignTexture('DETAILING & WATER RECYCLING', 'FILTRATION • CERAMIC COATING • POLISHING', {
    width: 896, height: 140, bg: '#0c3547', borderColor: '#66d9e8', fg: '#e3fafc', subColor: '#96f2d7', titleSize: 40, subSize: 22,
  });
  const drSign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.5), new THREE.MeshStandardMaterial({ map: drSignTex }));
  drSign.position.set(toX(7.8), 3.1, toZ(dr.v0) + 0.08);
  group.add(drSign);

  // 3 Blue Cylindrical Water Filtration / Recycling Tanks
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x1e6fa0, roughness: 0.34, metalness: 0.25 });
  [3.4, 6.2, 9.0].forEach((u) => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.0, 20), tankMat);
    tank.position.set(toX(u), 1.0, toZ(58.5));
    tank.castShadow = true;
    group.add(tank);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), tankMat);
    dome.position.set(toX(u), 2.0, toZ(58.5));
    group.add(dome);
    addBox(group, 0.07, 0.42, 0.07, toX(u), 2.4, toZ(58.5), mats.stainless, false, false);
  });
  addBox(group, 2.1, 0.08, 0.08, toX(6.2), 2.6, toZ(58.5), mats.stainless, false, false);
  collision.addBoxCenter(toX(6.2), 1.0, toZ(58.5), 2.6, 2.2, 0.85, 'recycling_tanks');

  // Stainless detailing workbench
  addBox(group, 2.2, 0.08, 0.78, toX(19.5), 0.88, toZ(58.8), mats.stainless);
  addBox(group, 2.1, 0.84, 0.7, toX(19.5), 0.42, toZ(58.8), mats.steelDark);
  collision.addBoxCenter(toX(19.5), 0.5, toZ(58.8), 2.25, 1.0, 0.82, 'workbench');

  const drLight = new THREE.PointLight(0xe6faff, 7.5, 11, 1.8);
  drLight.position.set(bayMidX, 3.05, drMidZ);
  registerLight(drLight, 7.5);
  group.add(drLight);

  // ── Toggleable Soft Radial Water & Foam Particle Effects ──
  const makeSpriteTex = (inner, outer) => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const cx = c.getContext('2d');
    const g = cx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, inner);
    g.addColorStop(0.55, outer);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true;
    return t;
  };
  const dropCount = 950;
  const dropPos = new Float32Array(dropCount * 3);
  const dropVel = new Float32Array(dropCount);
  for (let i = 0; i < dropCount; i++) {
    dropPos[i * 3] = toX(6.5 + Math.random() * 12.5);
    dropPos[i * 3 + 1] = Math.random() * 2.7;
    dropPos[i * 3 + 2] = toZ(40.2 + Math.random() * 6.0);
    dropVel[i] = 2.6 + Math.random() * 2.2;
  }
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const waterParticles = new THREE.Points(dropGeo, new THREE.PointsMaterial({
    map: makeSpriteTex('rgba(235,249,255,0.95)', 'rgba(180,230,255,0.45)'),
    color: 0xdff6ff, size: 0.14, transparent: true, opacity: 0.85, alphaTest: 0.02, depthWrite: false,
  }));
  group.add(waterParticles);

  const foamCount = 190;
  const foamPos = new Float32Array(foamCount * 3);
  for (let i = 0; i < foamCount; i++) {
    foamPos[i * 3] = toX(7.5 + Math.random() * 10.5);
    foamPos[i * 3 + 1] = 0.04 + Math.random() * 0.16;
    foamPos[i * 3 + 2] = toZ(40.8 + Math.random() * 4.8);
  }
  const foamGeo = new THREE.BufferGeometry();
  foamGeo.setAttribute('position', new THREE.BufferAttribute(foamPos, 3));
  const foamMat = new THREE.PointsMaterial({
    map: makeSpriteTex('rgba(255,255,255,0.95)', 'rgba(240,248,255,0.38)'),
    color: 0xffffff, size: 0.44, transparent: true, opacity: 0.62, alphaTest: 0.02, depthWrite: false,
  });
  const foamParticles = new THREE.Points(foamGeo, foamMat);
  group.add(foamParticles);

  let sprayEnabled = true;
  scene.add(group);
  return {
    group,
    isSprayEnabled: () => sprayEnabled,
    setSprayEnabled(enabled) {
      sprayEnabled = enabled;
      waterParticles.visible = enabled;
      foamParticles.visible = enabled;
    },
    toggleSpray() {
      this.setSprayEnabled(!sprayEnabled);
      return sprayEnabled;
    },
    update(dt, time) {
      if (!sprayEnabled) return;
      boomGroup.rotation.y = Math.sin(time * 0.72) * 0.36;
      const arr = dropGeo.attributes.position.array;
      for (let i = 0; i < dropCount; i++) {
        const yi = i * 3 + 1;
        arr[yi] -= dropVel[i] * dt;
        if (arr[yi] <= 0.02) {
          arr[yi] = 2.6 + Math.random() * 0.2;
          arr[i * 3] = toX(6.5 + Math.random() * 12.5);
          arr[i * 3 + 2] = toZ(40.2 + Math.random() * 6.0);
        }
      }
      dropGeo.attributes.position.needsUpdate = true;
      foamMat.opacity = 0.52 + Math.sin(time * 2.1) * 0.09;
    },
  };
}
