// Photorealistic procedural branching trees, shrubs & indoor planters
// Uses alpha-tested botanical leaf cluster cards on organic tapered trunks/branches
// instead of low-poly dodecahedrons/spheres.
import * as THREE from 'three';

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

let cachedLeafMats = null;
let cachedBarkMat = null;

function createLeafClusterTexture(seed, baseH, baseS, baseL) {
  const rand = seededRand(seed);
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  // Subtle central twig stems
  ctx.strokeStyle = 'rgba(72, 56, 38, 0.85)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.94);
  ctx.quadraticCurveTo(size * 0.48, size * 0.55, size * 0.52, size * 0.18);
  ctx.stroke();

  // Draw dense overlapping botanical leaves
  const leafCount = 95;
  for (let i = 0; i < leafCount; i++) {
    const angleSpread = (rand() - 0.5) * Math.PI * 1.9;
    const dist = Math.pow(rand(), 0.62) * (size * 0.42);
    const cx = size * 0.5 + Math.cos(angleSpread) * dist;
    const cy = size * 0.48 + Math.sin(angleSpread) * dist * 0.9;
    const lw = 18 + rand() * 24;
    const lh = 34 + rand() * 38;
    const rot = Math.atan2(cy - size * 0.65, cx - size * 0.5) + (rand() - 0.5) * 1.1;

    const h = baseH + (rand() - 0.5) * 18;
    const s = Math.max(22, Math.min(62, baseS + (rand() - 0.5) * 16));
    const l = Math.max(16, Math.min(48, baseL + (rand() - 0.5) * 14 + (1 - cy / size) * 10));

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // Pointed leaf silhouette
    const grad = ctx.createLinearGradient(0, -lh * 0.5, 0, lh * 0.5);
    grad.addColorStop(0, `hsl(${h}, ${s}%, ${Math.min(58, l + 8)}%)`);
    grad.addColorStop(0.55, `hsl(${h}, ${s}%, ${l}%)`);
    grad.addColorStop(1, `hsl(${h + 4}, ${s - 6}%, ${Math.max(12, l - 10)}%)`);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(0, -lh * 0.5);
    ctx.bezierCurveTo(lw * 0.72, -lh * 0.18, lw * 0.65, lh * 0.3, 0, lh * 0.52);
    ctx.bezierCurveTo(-lw * 0.65, lh * 0.3, -lw * 0.72, -lh * 0.18, 0, -lh * 0.5);
    ctx.closePath();
    ctx.fill();

    // Subtle midrib vein
    ctx.strokeStyle = `hsla(${h + 6}, ${s - 10}%, ${Math.min(65, l + 14)}%, 0.45)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, lh * 0.42);
    ctx.lineTo(0, -lh * 0.38);
    ctx.stroke();

    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getLeafMaterials() {
  if (cachedLeafMats) return cachedLeafMats;
  const specs = [
    { seed: 101, h: 98, s: 34, l: 26 },
    { seed: 202, h: 92, s: 32, l: 31 },
    { seed: 303, h: 108, s: 28, l: 24 },
  ];
  cachedLeafMats = specs.map((sp) => new THREE.MeshStandardMaterial({
    map: createLeafClusterTexture(sp.seed, sp.h, sp.s, sp.l),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.0,
  }));
  return cachedLeafMats;
}

function getBarkMaterial() {
  if (cachedBarkMat) return cachedBarkMat;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 512;
  const bCtx = b.getContext('2d');

  ctx.fillStyle = '#534134';
  ctx.fillRect(0, 0, 256, 512);
  bCtx.fillStyle = 'rgb(120,120,120)';
  bCtx.fillRect(0, 0, 256, 512);

  const rand = seededRand(887);
  for (let i = 0; i < 180; i++) {
    const x = rand() * 256;
    const w = 2 + rand() * 8;
    const v = Math.round(52 + rand() * 44);
    ctx.fillStyle = `rgba(${v + 12},${v},${v - 10},0.45)`;
    ctx.fillRect(x, 0, w, 512);

    const bv = Math.round(60 + rand() * 140);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.4)`;
    bCtx.fillRect(x, 0, w, 512);
  }
  for (let j = 0; j < 260; j++) {
    const x = rand() * 256;
    const y = rand() * 512;
    const h = 18 + rand() * 65;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(34,26,20,0.55)' : 'rgba(110,92,74,0.28)';
    ctx.fillRect(x, y, 2 + rand() * 3, h);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 3);

  cachedBarkMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.04,
    roughness: 0.94,
    metalness: 0.0,
  });
  return cachedBarkMat;
}

function addTaperedSegment(parent, start, end, rBottom, rTop, mat, segs = 7) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(rTop, rBottom, len, segs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(start).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addLeafCards(parent, center, radius, count, leafMats, rand, castShadow = true) {
  const cardGeo = new THREE.PlaneGeometry(radius * 1.18, radius * 1.18);
  for (let i = 0; i < count; i++) {
    const mat = leafMats[Math.floor(rand() * leafMats.length)];
    const mesh = new THREE.Mesh(cardGeo, mat);
    const phi = rand() * Math.PI * 2;
    const costh = (rand() - 0.35) * 1.3;
    const r = radius * (0.15 + rand() * 0.65);
    mesh.position.set(
      center.x + Math.cos(phi) * r,
      center.y + costh * r * 0.58,
      center.z + Math.sin(phi) * r
    );
    mesh.rotation.set(
      (rand() - 0.5) * 1.4,
      rand() * Math.PI * 2,
      (rand() - 0.5) * 1.0
    );
    const sc = 0.72 + rand() * 0.56;
    mesh.scale.set(sc, sc, sc);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}

export function createRealisticTree(scale = 1.0, seed = 42, opts = {}) {
  const rand = seededRand(seed);
  const group = new THREE.Group();
  const barkMat = getBarkMaterial();
  const leafMats = getLeafMaterials();
  const castLeafShadow = opts.castLeafShadow !== false;

  const trunkH = (2.15 + rand() * 0.75) * scale;
  const leanX = (rand() - 0.5) * 0.25 * scale;
  const leanZ = (rand() - 0.5) * 0.25 * scale;

  const p0 = new THREE.Vector3(0, 0, 0);
  const p1 = new THREE.Vector3(leanX * 0.4, trunkH * 0.48, leanZ * 0.4);
  const p2 = new THREE.Vector3(leanX, trunkH, leanZ);

  addTaperedSegment(group, p0, p1, 0.19 * scale, 0.14 * scale, barkMat, 9);
  addTaperedSegment(group, p1, p2, 0.14 * scale, 0.095 * scale, barkMat, 8);

  // Subtle root flare at base
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + rand() * 0.5;
    const rp = new THREE.Vector3(Math.cos(a) * 0.26 * scale, 0.02, Math.sin(a) * 0.26 * scale);
    addTaperedSegment(group, rp, new THREE.Vector3(0, 0.32 * scale, 0), 0.07 * scale, 0.04 * scale, barkMat, 6);
  }

  // Primary & secondary branches + dense botanical leaf clusters
  const branchCount = 5 + Math.floor(rand() * 2);
  for (let i = 0; i < branchCount; i++) {
    const angle = (i / branchCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const spread = (1.05 + rand() * 0.65) * scale;
    const startH = trunkH * (0.68 + rand() * 0.32);
    const bStart = new THREE.Vector3(leanX * (startH / trunkH), startH, leanZ * (startH / trunkH));
    const bEnd = new THREE.Vector3(
      bStart.x + Math.cos(angle) * spread,
      startH + (1.05 + rand() * 0.9) * scale,
      bStart.z + Math.sin(angle) * spread
    );
    addTaperedSegment(group, bStart, bEnd, 0.068 * scale, 0.026 * scale, barkMat, 6);

    // Secondary twig
    const sAngle = angle + (rand() > 0.5 ? 0.65 : -0.65);
    const sStart = bStart.clone().lerp(bEnd, 0.52);
    const sEnd = new THREE.Vector3(
      sStart.x + Math.cos(sAngle) * spread * 0.58,
      sStart.y + (0.6 + rand() * 0.45) * scale,
      sStart.z + Math.sin(sAngle) * spread * 0.58
    );
    addTaperedSegment(group, sStart, sEnd, 0.038 * scale, 0.014 * scale, barkMat, 5);

    addLeafCards(group, bEnd, 0.95 * scale, 7, leafMats, rand, castLeafShadow);
    addLeafCards(group, sEnd, 0.78 * scale, 5, leafMats, rand, castLeafShadow);
  }

  // Crown apex leaf cards
  const crownTop = new THREE.Vector3(leanX, trunkH + 1.55 * scale, leanZ);
  addLeafCards(group, crownTop, 1.15 * scale, 9, leafMats, rand, castLeafShadow);

  return group;
}

export function createRealisticShrub(radius = 0.55, seed = 77) {
  const rand = seededRand(seed);
  const group = new THREE.Group();
  const leafMats = getLeafMaterials();
  const cardGeo = new THREE.PlaneGeometry(radius * 1.32, radius * 1.15);

  const count = 14;
  for (let i = 0; i < count; i++) {
    const mat = leafMats[Math.floor(rand() * leafMats.length)];
    const mesh = new THREE.Mesh(cardGeo, mat);
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    const r = radius * (0.08 + rand() * 0.45);
    mesh.position.set(
      Math.cos(a) * r,
      radius * (0.48 + rand() * 0.36),
      Math.sin(a) * r
    );
    mesh.rotation.set(
      (rand() - 0.5) * 0.9,
      a + (rand() - 0.5) * 0.8,
      (rand() - 0.5) * 0.4
    );
    const sc = 0.7 + rand() * 0.45;
    mesh.scale.set(sc, sc * 0.88, sc);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

export function createIndoorPlant(potMat, seed = 313) {
  const rand = seededRand(seed);
  const group = new THREE.Group();
  const leafMats = getLeafMaterials();
  const barkMat = getBarkMaterial();

  // Tapered ceramic architectural planter
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.19, 0.52, 24),
    potMat
  );
  pot.position.y = 0.26;
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  // Dark soil disc
  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 20),
    new THREE.MeshStandardMaterial({ color: 0x2c221b, roughness: 0.96 })
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.51;
  group.add(soil);

  // 3 graceful stems + leaf sprays
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + rand() * 0.6;
    const start = new THREE.Vector3(Math.cos(a) * 0.04, 0.48, Math.sin(a) * 0.04);
    const end = new THREE.Vector3(
      Math.cos(a) * (0.14 + rand() * 0.08),
      0.95 + rand() * 0.38,
      Math.sin(a) * (0.14 + rand() * 0.08)
    );
    addTaperedSegment(group, start, end, 0.018, 0.008, barkMat, 5);
    addLeafCards(group, end, 0.34, 5, leafMats, rand, true);
  }

  return group;
}
