// First Floor Restaurant (Y = 3.81 m, 38' × 115'):
// - Slab with exact stairwell cutout aligned to Ground Floor lobby
// - Front Balcony (0'-8') & glowing exterior fascia signage
// - Reception / Host Desk & Waiting Lounge (8'-18')
// - Grand Indoor Dining Hall (52 indoor seats, acoustic slats, brass pendants, menus)
// - Restrooms (36'-47.5') & Commercial Kitchen (47.5'-71.6') w/ prep island & pass-through
// - Panoramic Rear Pergola Terrace (72'-115') w/ timber rafters, string lights, 24 seats & glass railings
// - Flat Roof (0'-72') w/ parapet, solar panel array & AC units
import * as THREE from 'three';
import {
  FT, PLOT_W, FLOOR_H, SLAB_T, UPPER_CEIL_H, ROOF_Y,
  WALL_T, INT_WALL_T, LAYOUT, toX, toZ,
} from '../scene/config.js';
import { createMenuTexture, createSignTexture } from '../materials/pbrMaterials.js';
import { createIndoorPlant, createRealisticShrub } from '../scene/foliage.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function addGlassRailing(parent, collision, x1, z1, x2, z2, baseY, mats) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const cx = (x1 + x2) * 0.5;
  const cz = (z1 + z2) * 0.5;
  const angle = Math.atan2(dx, dz);
  const railH = 1.05;

  const rail = new THREE.Group();
  rail.position.set(cx, baseY, cz);
  rail.rotation.y = angle;
  addBox(rail, 0.03, railH - 0.14, len - 0.08, 0, railH * 0.5, 0, mats.glassBalustrade, false, false);
  addBox(rail, 0.065, 0.055, len, 0, railH, 0, mats.stainless, true, false);
  addBox(rail, 0.07, 0.08, len, 0, 0.04, 0, mats.steelDark, false, false);
  const posts = Math.max(2, Math.ceil(len / 2.0) + 1);
  for (let i = 0; i < posts; i++) {
    addBox(rail, 0.05, railH, 0.05, 0, railH * 0.5, -len * 0.5 + (len / (posts - 1)) * i, mats.steelDark, true, false);
  }
  parent.add(rail);

  if (collision) {
    const w = Math.abs(Math.sin(angle)) > 0.5 ? len : 0.14;
    const d = Math.abs(Math.cos(angle)) > 0.5 ? len : 0.14;
    collision.addBoxCenter(cx, baseY + railH * 0.5, cz, w, railH, d, 'railing');
  }
}

function addDiningTable(parent, collision, x, y, z, seats, mats, menuTex, outdoor = false) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const isFour = seats === 4;
  const tw = isFour ? 1.28 : 0.85;
  const td = isFour ? 0.84 : 0.72;
  const th = 0.75;

  addBox(g, tw, 0.048, td, 0, th, 0, outdoor ? mats.deckWood : mats.oakWood, true, true);
  addBox(g, 0.09, th - 0.06, 0.09, 0, (th - 0.06) * 0.5, 0, mats.steelDark);
  addBox(g, tw * 0.45, 0.04, 0.44, 0, 0.02, 0, mats.steelDark, false, true);

  if (menuTex) {
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.25), new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.75 }));
    menu.rotation.x = -Math.PI / 2;
    menu.rotation.z = 0.18;
    menu.position.set(-0.18, th + 0.028, 0.08);
    g.add(menu);
  }

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.16, 10), mats.brass);
  lampBase.position.set(0.05, th + 0.105, -0.02);
  g.add(lampBase);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.1, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffc966, emissiveIntensity: 0.9 })
  );
  lampShade.position.set(0.05, th + 0.21, -0.02);
  g.add(lampShade);

  const chairMat = outdoor ? mats.darkWood : (isFour ? mats.fabricTerracotta : mats.fabricSage);
  const chairOffsets = isFour
    ? [[-0.33, -td * 0.5 - 0.24, 0], [0.33, -td * 0.5 - 0.24, 0],
       [-0.33, td * 0.5 + 0.24, Math.PI], [0.33, td * 0.5 + 0.24, Math.PI]]
    : [[0, -td * 0.5 - 0.24, 0], [0, td * 0.5 + 0.24, Math.PI]];

  chairOffsets.forEach(([cx, cz, ry]) => {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, cz);
    ch.rotation.y = ry;
    addBox(ch, 0.42, 0.06, 0.42, 0, 0.46, 0, chairMat);
    addBox(ch, 0.42, 0.36, 0.06, 0, 0.68, -0.19, chairMat);
    [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([lx, lz]) => {
      addBox(ch, 0.032, 0.46, 0.032, lx, 0.23, lz, mats.steelDark, false, false);
    });
    g.add(ch);
  });

  parent.add(g);
  collision.addBoxCenter(x, y + 0.5, z, tw + 0.16, 1.0, td + 0.34, 'table');
}

function addPendantLight(parent, x, ceilY, z, mats, registerLight, withLight = true) {
  const drop = 0.88;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, drop, 6), mats.steelDark);
  cord.position.set(x, ceilY - drop * 0.5, z);
  parent.add(cord);
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.brass);
  shade.position.set(x, ceilY - drop, z);
  parent.add(shade);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff5dc, emissive: 0xffc766, emissiveIntensity: 2.0 })
  );
  bulb.position.set(x, ceilY - drop - 0.04, z);
  parent.add(bulb);
  if (withLight) {
    const p = new THREE.PointLight(0xffcf88, 7, 11, 1.8);
    p.position.set(x, ceilY - drop - 0.25, z);
    registerLight(p, 7);
    parent.add(p);
  }
}

export function buildRestaurant(scene, mats, collision, registerLight) {
  const group = new THREE.Group();
  group.name = 'First_Floor_Restaurant';

  const baseY = FLOOR_H;
  const slabBotY = baseY - SLAB_T * 0.5;
  const wallH = UPPER_CEIL_H;
  const st = LAYOUT.stair;
  const menuTex = createMenuTexture();

  // ── 1. First Floor Slab (4 exact pieces around stairwell cutout) ──
  const addSlabPiece = (u0, u1, v0, v1, floorMat = mats.diningFloor) => {
    const w = (u1 - u0) * FT;
    const d = (v1 - v0) * FT;
    const cx = toX((u0 + u1) * 0.5);
    const cz = toZ((v0 + v1) * 0.5);
    addBox(group, w, SLAB_T, d, cx, slabBotY, cz, mats.concrete, true, true);
    addBox(group, w, 0.025, d, cx, baseY + 0.0125, cz, floorMat, false, true);
    collision.addFloor(toX(u0), toX(u1), toZ(v1), toZ(v0), baseY, 'first_floor');
  };

  addSlabPiece(0, 38, 0, LAYOUT.balconyEndV, mats.deckWood);          // Front Balcony (0'-8')
  addSlabPiece(0, 38, LAYOUT.balconyEndV, st.v0, mats.diningFloor);   // Reception & Front Lounge
  addSlabPiece(0, st.u0, st.v0, st.v1, mats.diningFloor);             // West of stairwell
  addSlabPiece(st.u1, 38, st.v0, st.v1, mats.diningFloor);            // East of stairwell
  addSlabPiece(0, 38, st.v1, LAYOUT.diningEndV, mats.diningFloor);    // Main Dining / Restrooms / Kitchen
  addSlabPiece(0, 38, LAYOUT.terraceStartV, 115, mats.deckWood);      // Rear Pergola Terrace (72'-115')

  const rr = LAYOUT.restroom;
  addBox(group, (rr.u1 - rr.u0) * FT, 0.032, (rr.v1 - rr.v0) * FT,
    toX((rr.u0 + rr.u1) * 0.5), baseY + 0.016, toZ((rr.v0 + rr.v1) * 0.5), mats.restroomFloor, false, true);
  const kt = LAYOUT.kitchen;
  addBox(group, (kt.u1 - kt.u0) * FT, 0.032, (kt.v1 - kt.v0) * FT,
    toX((kt.u0 + kt.u1) * 0.5), baseY + 0.016, toZ((kt.v0 + kt.v1) * 0.5), mats.kitchenFloor, false, true);

  // Stairwell glass guardrails (leave Flight 2 top exit u = 16.9'–21.0' at v = 22.0' OPEN!)
  addGlassRailing(group, collision, toX(st.u0), toZ(st.v0), toX(st.u0), toZ(st.v1), baseY, mats);
  addGlassRailing(group, collision, toX(st.u0), toZ(st.v1), toX(st.u1), toZ(st.v1), baseY, mats);
  addGlassRailing(group, collision, toX(st.u1), toZ(st.v0), toX(st.u1), toZ(st.v1), baseY, mats);
  addGlassRailing(group, collision, toX(21.0), toZ(st.v0), toX(st.u1), toZ(st.v0), baseY, mats);

  // ── 2. Exterior Perimeter Walls & Panoramic Windows (8'-72') ──
  const indoorD = (LAYOUT.diningEndV - LAYOUT.balconyEndV) * FT;
  const indoorMidZ = toZ((LAYOUT.balconyEndV + LAYOUT.diningEndV) * 0.5);

  addBox(group, WALL_T, wallH, indoorD, toX(0) + WALL_T * 0.5, baseY + wallH * 0.5, indoorMidZ, mats.wallWarm);
  collision.addBoxCenter(toX(0) + WALL_T * 0.5, baseY + wallH * 0.5, indoorMidZ, WALL_T + 0.04, wallH, indoorD, 'wall');

  // Right exterior floor-to-ceiling tinted curtain wall (u = 38')
  addBox(group, WALL_T, 0.72, indoorD, toX(38) - WALL_T * 0.5, baseY + 0.36, indoorMidZ, mats.wallDark);
  addBox(group, WALL_T, 0.42, indoorD, toX(38) - WALL_T * 0.5, baseY + wallH - 0.21, indoorMidZ, mats.wallDark);
  addBox(group, 0.05, wallH - 1.14, indoorD, toX(38) - WALL_T * 0.5, baseY + 0.72 + (wallH - 1.14) * 0.5, indoorMidZ, mats.glassClear, false, false);
  for (let v = 8; v <= 72; v += 8) {
    addBox(group, 0.14, wallH, 0.12, toX(38) - WALL_T * 0.5, baseY + wallH * 0.5, toZ(v), mats.steelDark, true, false);
  }
  collision.addBoxCenter(toX(38) - WALL_T * 0.5, baseY + wallH * 0.5, indoorMidZ, WALL_T + 0.04, wallH, indoorD, 'wall');

  // Front facade glass wall (v = 8') with wide open entry doors u = 14'–24'
  addBox(group, 14 * FT, wallH, 0.08, toX(7.0), baseY + wallH * 0.5, toZ(8.0), mats.glassClear, false, false);
  collision.addBoxCenter(toX(7.0), baseY + wallH * 0.5, toZ(8.0), 14 * FT, wallH, 0.16, 'glass_wall');
  addBox(group, 14 * FT, wallH, 0.08, toX(31.0), baseY + wallH * 0.5, toZ(8.0), mats.glassClear, false, false);
  collision.addBoxCenter(toX(31.0), baseY + wallH * 0.5, toZ(8.0), 14 * FT, wallH, 0.16, 'glass_wall');
  addBox(group, 10 * FT, 0.45, 0.18, toX(19.0), baseY + wallH - 0.225, toZ(8.0), mats.steelDark);

  // Rear glass opening onto Pergola Terrace (v = 72', open u = 17'–29')
  addBox(group, 17 * FT, wallH, INT_WALL_T, toX(8.5), baseY + wallH * 0.5, toZ(72.0), mats.wallWarm);
  collision.addBoxCenter(toX(8.5), baseY + wallH * 0.5, toZ(72.0), 17 * FT, wallH, INT_WALL_T + 0.04, 'wall');
  addBox(group, 9 * FT, wallH, 0.08, toX(33.5), baseY + wallH * 0.5, toZ(72.0), mats.glassClear, false, false);
  collision.addBoxCenter(toX(33.5), baseY + wallH * 0.5, toZ(72.0), 9 * FT, wallH, 0.14, 'glass_wall');
  addBox(group, 12 * FT, 0.44, 0.18, toX(23.0), baseY + wallH - 0.22, toZ(72.0), mats.steelDark);

  // ── 3. Front Balcony (0'-8') & Bold Backlit Signage ──
  addGlassRailing(group, collision, toX(0.25), toZ(0.25), toX(37.75), toZ(0.25), baseY, mats);
  addGlassRailing(group, collision, toX(0.25), toZ(0.25), toX(0.25), toZ(8.0), baseY, mats);
  addGlassRailing(group, collision, toX(37.75), toZ(0.25), toX(37.75), toZ(8.0), baseY, mats);

  [[6.0, 4.0], [13.5, 4.0], [24.5, 4.0], [32.0, 4.0]].forEach(([u, v]) => {
    addDiningTable(group, collision, toX(u), baseY, toZ(v), 2, mats, null, true);
  });

  const restSignTex = createSignTexture(
    'VERDANT  HUB  •  KITCHEN  &  BISTRO',
    'EV CHARGING  |  CAR WASH  |  CUSTOMER PARKING  |  ROOFTOP DINING',
    { width: 1792, height: 280, bg: '#141a22', borderColor: '#f5b962', fg: '#fff4de', subColor: '#38d9a9', titleSize: 78, subSize: 32 }
  );
  // Architectural vertical timber louver fins framing the front balcony sides
  [0.5, 1.3, 2.1, 35.9, 36.7, 37.5].forEach((u) => {
    addBox(group, 0.09, wallH, 0.28, toX(u), baseY + wallH * 0.5, toZ(0.65), mats.darkWood, true, true);
  });
  // Recessed warm soffit downlights under the front roof overhang
  for (let u = 4.5; u <= 33.5; u += 5.8) {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffc970, emissiveIntensity: 1.4 })
    );
    disc.position.set(toX(u), ROOF_Y - 0.02, toZ(1.2));
    group.add(disc);
  }
  const fasciaSign = new THREE.Mesh(
    new THREE.BoxGeometry(PLOT_W - 0.5, 1.0, 0.14),
    [
      mats.steelDark, mats.steelDark, mats.steelDark, mats.steelDark,
      new THREE.MeshStandardMaterial({ map: restSignTex, emissiveMap: restSignTex, emissive: 0xffd58f, emissiveIntensity: 0.72, roughness: 0.25 }),
      mats.steelDark,
    ]
  );
  fasciaSign.position.set(0, ROOF_Y + 0.42, 0.32);
  group.add(fasciaSign);

  // ── 4. Reception Desk & Waiting Lounge (8'-18') ──
  const recX = toX(31.2);
  const recZ = toZ(13.8);
  addBox(group, 2.5, 1.05, 0.7, recX, baseY + 0.525, recZ, mats.darkWood);
  addBox(group, 2.6, 0.08, 0.8, recX, baseY + 1.08, recZ, mats.marble);
  addBox(group, 0.68, 1.05, 1.35, recX + 0.95, baseY + 0.525, recZ - 0.98, mats.darkWood);
  addBox(group, 0.76, 0.08, 1.42, recX + 0.95, baseY + 1.08, recZ - 0.98, mats.marble);
  collision.addBoxCenter(recX, baseY + 0.55, recZ, 2.6, 1.1, 0.85, 'reception_desk');
  collision.addBoxCenter(recX + 0.95, baseY + 0.55, recZ - 0.98, 0.8, 1.1, 1.45, 'reception_desk');

  const recSignTex = createSignTexture('WELCOME', 'VERDANT BISTRO & TERRACE', {
    width: 512, height: 180, bg: '#20262e', borderColor: '#d2a858', fg: '#f5d287', subColor: '#ffffff', titleSize: 64, subSize: 26,
  });
  const recSign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.66), new THREE.MeshStandardMaterial({ map: recSignTex }));
  recSign.rotation.y = Math.PI;
  recSign.position.set(recX, baseY + 2.2, toZ(8.18));
  group.add(recSign);

  // Realistic indoor architectural planters
  [[2.2, 10.0], [35.8, 10.0], [15.5, 70.0], [35.8, 70.0]].forEach(([u, v], i) => {
    const px = toX(u); const pz = toZ(v);
    const planter = createIndoorPlant(mats.ceramicWhite, 900 + i * 41);
    planter.position.set(px, baseY, pz);
    group.add(planter);
    collision.addBoxCenter(px, baseY + 0.45, pz, 0.54, 0.9, 0.54, 'planter');
  });

  // ── 5. Grand Indoor Dining Hall (52 seats across 2-seat & 4-seat tables!) ──
  const tables = [
    // East panoramic window wall: 5 × 4-seat = 20 seats
    [33.2, 23.0, 4], [33.2, 33.0, 4], [33.2, 43.0, 4], [33.2, 53.0, 4], [33.2, 63.0, 4],
    // Center column (south of stairwell): 4 × 4-seat = 16 seats
    [22.0, 40.0, 4], [22.0, 49.5, 4], [22.0, 59.0, 4], [22.0, 68.0, 4],
    // Front-left lounge nook: 2 × 4-seat = 8 seats
    [7.2, 13.5, 4], [7.2, 21.5, 4],
    // West nook next to stairwell: 2 × 4-seat = 8 seats
    [7.2, 28.5, 4], [12.5, 28.5, 2],
  ]; // Total = 54 indoor seats!
  tables.forEach(([u, v, seats], i) => {
    addDiningTable(group, collision, toX(u), baseY, toZ(v), seats, mats, menuTex, false);
    if (i % 2 === 0 || seats === 4) {
      addPendantLight(group, toX(u), baseY + wallH, toZ(v), mats, registerLight, i % 3 === 0);
    }
  });
  addPendantLight(group, recX, baseY + wallH, recZ, mats, registerLight, true);

  // Warm wood acoustic ceiling slats over dining hall
  for (let v = 12; v <= 69; v += 3.5) {
    addBox(group, 6.2, 0.08, 0.14, toX(26.5), baseY + wallH - 0.08, toZ(v), mats.darkWood, false, false);
  }

  // ── 6. First-Floor Restrooms (36'-47.5') ──
  const rrW = (rr.u1 - rr.u0) * FT;
  const rrMidZ = toZ((rr.v0 + rr.v1) * 0.5);
  addBox(group, rrW, wallH, INT_WALL_T, toX((rr.u0 + rr.u1) * 0.5), baseY + wallH * 0.5, toZ(rr.v0), mats.wallWarm);
  collision.addBoxCenter(toX((rr.u0 + rr.u1) * 0.5), baseY + wallH * 0.5, toZ(rr.v0), rrW, wallH, INT_WALL_T + 0.04, 'wall');
  addBox(group, (kt.u1 - kt.u0) * FT, wallH, INT_WALL_T, toX((kt.u0 + kt.u1) * 0.5), baseY + wallH * 0.5, toZ(rr.v1), mats.wallWarm);
  collision.addBoxCenter(toX((kt.u0 + kt.u1) * 0.5), baseY + wallH * 0.5, toZ(rr.v1), (kt.u1 - kt.u0) * FT, wallH, INT_WALL_T + 0.04, 'wall');
  addBox(group, INT_WALL_T, wallH, 6.5 * FT, toX(rr.u1), baseY + wallH * 0.5, toZ(44.2), mats.wallWarm);
  collision.addBoxCenter(toX(rr.u1), baseY + wallH * 0.5, toZ(44.2), INT_WALL_T + 0.04, wallH, 6.5 * FT, 'wall');
  addBox(group, INT_WALL_T, wallH - 2.25, 4.0 * FT, toX(rr.u1), baseY + 2.25 + (wallH - 2.25) * 0.5, toZ(38.5), mats.wallWarm);

  const rrSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.32),
    new THREE.MeshStandardMaterial({ map: createSignTexture('RESTROOMS', 'WC • WASHBASIN', { width: 384, height: 128, bg: '#1d242c', borderColor: '#a5d8ff', fg: '#ffffff', subColor: '#a5d8ff', titleSize: 42, subSize: 22 }) })
  );
  rrSign.rotation.y = Math.PI / 2;
  rrSign.position.set(toX(rr.u1) + 0.08, baseY + 2.4, toZ(38.5));
  group.add(rrSign);

  addBox(group, 1.65, 0.85, 0.56, toX(5.6), baseY + 0.425, toZ(37.4), mats.marble);
  addBox(group, 1.48, 0.88, 0.04, toX(5.6), baseY + 1.5, toZ(36.3), mats.stainless, false, false);
  collision.addBoxCenter(toX(5.6), baseY + 0.5, toZ(37.4), 1.7, 1.0, 0.62, 'vanity');
  [4.8, 6.4].forEach((su) => {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.1, 14), mats.ceramicWhite);
    basin.position.set(toX(su), baseY + 0.88, toZ(37.4)); group.add(basin);
  });
  addBox(group, 1.6, 2.0, 0.06, toX(3.0), baseY + 1.0, toZ(42.5), mats.wallWashTile);
  [40.2, 44.8].forEach((tv) => {
    addBox(group, 0.42, 0.42, 0.58, toX(1.8), baseY + 0.21, toZ(tv), mats.ceramicWhite);
    addBox(group, 0.42, 0.45, 0.2, toX(1.25), baseY + 0.62, toZ(tv), mats.ceramicWhite);
  });
  const rrLight = new THREE.PointLight(0xf0f8ff, 6, 8, 1.8);
  rrLight.position.set(toX(5.5), baseY + 2.95, rrMidZ);
  registerLight(rrLight, 6);
  group.add(rrLight);

  // ── 7. Enclosed Commercial Kitchen w/ Pass-Through Window & Prep Island (47.5'-71.6') ──
  const ktMidZ = toZ((kt.v0 + kt.v1) * 0.5);
  addBox(group, INT_WALL_T, wallH, 4.0 * FT, toX(kt.u1), baseY + wallH * 0.5, toZ(49.5), mats.wallWarm);
  collision.addBoxCenter(toX(kt.u1), baseY + wallH * 0.5, toZ(49.5), INT_WALL_T + 0.04, wallH, 4.0 * FT, 'wall');
  // Pass-through window (51.5'–64.5')
  addBox(group, INT_WALL_T, 1.05, 13 * FT, toX(kt.u1), baseY + 0.525, toZ(58.0), mats.wallWarm);
  addBox(group, 0.5, 0.06, 13 * FT, toX(kt.u1) + 0.06, baseY + 1.08, toZ(58.0), mats.stainless);
  addBox(group, INT_WALL_T, wallH - 2.2, 13 * FT, toX(kt.u1), baseY + 2.2 + (wallH - 2.2) * 0.5, toZ(58.0), mats.wallWarm);
  collision.addBoxCenter(toX(kt.u1), baseY + 1.1, toZ(58.0), 0.52, 2.2, 13 * FT, 'kitchen_counter');
  // Rear corner pier (leaves door open 67.5'–71.5')
  addBox(group, INT_WALL_T, wallH, 3.0 * FT, toX(kt.u1), baseY + wallH * 0.5, toZ(66.0), mats.wallWarm);
  collision.addBoxCenter(toX(kt.u1), baseY + wallH * 0.5, toZ(66.0), INT_WALL_T + 0.04, wallH, 3.0 * FT, 'wall');

  const ktSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.52),
    new THREE.MeshStandardMaterial({ map: createSignTexture('OPEN KITCHEN', 'CHEF PASS-THROUGH & PICKUP', { width: 512, height: 120, bg: '#20262e', borderColor: '#f5b962', fg: '#f5b962', subColor: '#ffffff', titleSize: 40, subSize: 22 }) })
  );
  ktSign.rotation.y = Math.PI / 2;
  ktSign.position.set(toX(kt.u1) + 0.08, baseY + 2.72, toZ(58.0));
  group.add(ktSign);

  // Back stainless counter, range, exhaust hood, fridge, sink & center prep island
  addBox(group, 0.8, 0.9, 16 * FT, toX(2.1), baseY + 0.45, toZ(57.5), mats.stainless);
  collision.addBoxCenter(toX(2.1), baseY + 0.45, toZ(57.5), 0.85, 1.0, 16 * FT, 'kitchen_counter');
  addBox(group, 0.7, 0.06, 1.9, toX(2.1), baseY + 0.93, toZ(57.0), mats.steelDark, false, true);
  addBox(group, 1.1, 0.6, 3.2, toX(2.3), baseY + 2.32, toZ(57.0), mats.stainless, true, false);
  addBox(group, 0.48, 0.88, 0.58, toX(2.3), baseY + 3.02, toZ(57.0), mats.steelGalv, false, false);
  addBox(group, 0.9, 2.18, 1.45, toX(2.2), baseY + 1.09, toZ(68.2), mats.stainless);
  collision.addBoxCenter(toX(2.2), baseY + 1.09, toZ(68.2), 0.96, 2.2, 1.5, 'fridge');
  addBox(group, 1.8, 0.88, 0.72, toX(7.0), baseY + 0.44, toZ(49.2), mats.stainless);
  collision.addBoxCenter(toX(7.0), baseY + 0.44, toZ(49.2), 1.85, 0.95, 0.76, 'sink');
  // Central kitchen prep island
  addBox(group, 0.95, 0.9, 2.8, toX(7.2), baseY + 0.45, toZ(59.0), mats.stainless);
  collision.addBoxCenter(toX(7.2), baseY + 0.45, toZ(59.0), 1.0, 0.95, 2.85, 'kitchen_island');

  const ktLight = new THREE.PointLight(0xf2faff, 12, 13, 1.7);
  ktLight.position.set(toX(6.4), baseY + 3.05, ktMidZ);
  registerLight(ktLight, 12);
  group.add(ktLight);

  // ── 8. Panoramic Rear Pergola Terrace (72'-115', 38' × 43'!) ──
  const t0 = LAYOUT.terraceStartV; // 72'
  const t1 = 115.0;
  addGlassRailing(group, collision, toX(0.25), toZ(t0), toX(0.25), toZ(t1 - 0.25), baseY, mats);
  addGlassRailing(group, collision, toX(37.75), toZ(t0), toX(37.75), toZ(t1 - 0.25), baseY, mats);
  addGlassRailing(group, collision, toX(0.25), toZ(t1 - 0.25), toX(37.75), toZ(t1 - 0.25), baseY, mats);

  const pergH = 3.05;
  [1.6, 36.4].forEach((u) => {
    [73.8, 92.5, 112.0].forEach((v) => {
      addBox(group, 0.22, pergH, 0.22, toX(u), baseY + pergH * 0.5, toZ(v), mats.darkWood);
      collision.addBoxCenter(toX(u), baseY + pergH * 0.5, toZ(v), 0.26, pergH, 0.26, 'pergola_post');
    });
    addBox(group, 0.18, 0.26, 40 * FT, toX(u), baseY + pergH, toZ(93.0), mats.darkWood, true, false);
  });
  for (let v = 73.8; v <= 112.5; v += 2.4) {
    addBox(group, 36.4 * FT, 0.2, 0.095, 0, baseY + pergH + 0.18, toZ(v), mats.deckWood, true, false);
  }

  // Draped festoon string lights
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffc65e, emissiveIntensity: 2.2 });
  [79, 89, 99, 108].forEach((v, idx) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(toX(1.8), baseY + pergH - 0.08, toZ(v)),
      new THREE.Vector3(0, baseY + pergH - 0.55, toZ(v)),
      new THREE.Vector3(toX(36.2), baseY + pergH - 0.08, toZ(v))
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.012, 6, false), mats.steelDark));
    for (let b = 1; b <= 9; b++) {
      const pt = curve.getPoint(b / 10);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), bulbMat);
      bulb.position.copy(pt).add(new THREE.Vector3(0, -0.05, 0));
      group.add(bulb);
    }
    if (idx % 2 === 0) {
      const p = new THREE.PointLight(0xffcb78, 10, 16, 1.7);
      p.position.set(0, baseY + pergH - 0.72, toZ(v));
      registerLight(p, 10);
      group.add(p);
    }
  });

  // 24 Outdoor Pergola Terrace Seats (6 × 4-seat patio tables)
  [
    [10.2, 82.0, 4], [27.8, 82.0, 4],
    [10.2, 94.5, 4], [27.8, 94.5, 4],
    [10.2, 106.5, 4], [27.8, 106.5, 4],
  ].forEach(([u, v, seats]) => addDiningTable(group, collision, toX(u), baseY, toZ(v), seats, mats, menuTex, true));

  // Planter boxes framing pergola deck (realistic layered foliage)
  [[2.2, 80], [2.2, 102], [35.8, 80], [35.8, 102], [19.0, 113.0]].forEach(([u, v], idx) => {
    addBox(group, 1.25, 0.5, 0.5, toX(u), baseY + 0.25, toZ(v), mats.darkWood);
    for (let k = -1; k <= 1; k++) {
      const bush = createRealisticShrub(0.32, 1100 + idx * 31 + k * 7);
      bush.position.set(toX(u) + k * 0.36, baseY + 0.42, toZ(v));
      group.add(bush);
    }
  });

  // ── 9. Flat Roof (0'-72') w/ parapet, solar array & AC condensers ──
  const roofD = 73 * FT;
  const roofMidZ = toZ(35.5);
  addBox(group, PLOT_W + 0.4, 0.24, roofD, 0, ROOF_Y + 0.12, roofMidZ, mats.wallDark);
  const parH = 0.76;
  addBox(group, PLOT_W + 0.4, parH, 0.22, 0, ROOF_Y + 0.24 + parH * 0.5, toZ(-1.0), mats.wallDark);
  addBox(group, PLOT_W + 0.4, parH, 0.22, 0, ROOF_Y + 0.24 + parH * 0.5, toZ(72.0), mats.wallDark);
  addBox(group, 0.22, parH, roofD, -PLOT_W * 0.5 - 0.1, ROOF_Y + 0.24 + parH * 0.5, roofMidZ, mats.wallDark);
  addBox(group, 0.22, parH, roofD, PLOT_W * 0.5 + 0.1, ROOF_Y + 0.24 + parH * 0.5, roofMidZ, mats.wallDark);

  const solarMat = new THREE.MeshStandardMaterial({ color: 0x162b4d, roughness: 0.2, metalness: 0.65 });
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const panel = addBox(group, 2.0, 0.06, 1.25, toX(6.5 + col * 8.2), ROOF_Y + 0.64, toZ(18 + row * 12), solarMat);
      panel.rotation.x = 0.22;
    }
  }
  [5.5, 9.8].forEach((u) => addBox(group, 1.0, 0.9, 0.55, toX(u), ROOF_Y + 0.69, toZ(65.0), mats.concrete));

  scene.add(group);
  return group;
}
