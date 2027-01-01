// Procedural PBR CanvasTexture generators & shared realistic material library
import * as THREE from 'three';

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finishTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createNoisePair(size, baseRGB, variance, bumpStrength, repeatX, repeatY, seed, roughnessBase = 210) {
  const rand = seededRand(seed);
  const colC = makeCanvas(size, size);
  const colCtx = colC.getContext('2d');
  const bmpC = makeCanvas(size, size);
  const bmpCtx = bmpC.getContext('2d');

  colCtx.fillStyle = `rgb(${baseRGB[0]},${baseRGB[1]},${baseRGB[2]})`;
  colCtx.fillRect(0, 0, size, size);
  bmpCtx.fillStyle = `rgb(${roughnessBase},${roughnessBase},${roughnessBase})`;
  bmpCtx.fillRect(0, 0, size, size);

  const count = size * 18;
  for (let i = 0; i < count; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    const d = (rand() - 0.5) * variance;
    const cr = Math.max(0, Math.min(255, Math.round(baseRGB[0] + d)));
    const cg = Math.max(0, Math.min(255, Math.round(baseRGB[1] + d)));
    const cb = Math.max(0, Math.min(255, Math.round(baseRGB[2] + d)));
    colCtx.fillStyle = `rgba(${cr},${cg},${cb},0.32)`;
    colCtx.fillRect(x, y, r, r);

    const bv = Math.max(0, Math.min(255, Math.round(roughnessBase + d * bumpStrength)));
    bmpCtx.fillStyle = `rgba(${bv},${bv},${bv},0.36)`;
    bmpCtx.fillRect(x, y, r, r);
  }

  return {
    map: finishTex(colC, repeatX, repeatY, true),
    bumpMap: finishTex(bmpC, repeatX, repeatY, false),
  };
}

function createTileTex(size, cols, rows, tileRGB, groutRGB, roughRGB, repeatX, repeatY, seed = 42) {
  const rand = seededRand(seed);
  const colC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const bmpC = makeCanvas(size, size);
  const bCtx = bmpC.getContext('2d');

  ctx.fillStyle = `rgb(${groutRGB[0]},${groutRGB[1]},${groutRGB[2]})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(240,240,240)';
  bCtx.fillRect(0, 0, size, size);

  const tw = size / cols;
  const th = size / rows;
  const gap = Math.max(2, Math.round(size * 0.008));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shift = (rand() - 0.5) * 18;
      const cr = Math.max(0, Math.min(255, Math.round(tileRGB[0] + shift)));
      const cg = Math.max(0, Math.min(255, Math.round(tileRGB[1] + shift)));
      const cb = Math.max(0, Math.min(255, Math.round(tileRGB[2] + shift)));
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(c * tw + gap, r * th + gap, tw - gap * 2, th - gap * 2);

      // Subtle sheen gradient
      const g = ctx.createLinearGradient(c * tw, r * th, (c + 1) * tw, (r + 1) * th);
      g.addColorStop(0, 'rgba(255,255,255,0.05)');
      g.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = g;
      ctx.fillRect(c * tw + gap, r * th + gap, tw - gap * 2, th - gap * 2);

      const rv = Math.max(0, Math.min(255, Math.round(roughRGB + (rand() - 0.5) * 20)));
      bCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      bCtx.fillRect(c * tw + gap, r * th + gap, tw - gap * 2, th - gap * 2);
    }
  }

  return {
    map: finishTex(colC, repeatX, repeatY, true),
    bumpMap: finishTex(bmpC, repeatX, repeatY, false),
  };
}

function createWoodPlanks(size, plankCount, baseRGB, repeatX, repeatY, seed = 77) {
  const rand = seededRand(seed);
  const colC = makeCanvas(size, size);
  const ctx = colC.getContext('2d');
  const bmpC = makeCanvas(size, size);
  const bCtx = bmpC.getContext('2d');

  ctx.fillStyle = `rgb(${Math.max(0, baseRGB[0] - 42)},${Math.max(0, baseRGB[1] - 32)},${Math.max(0, baseRGB[2] - 24)})`;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(200,200,200)';
  bCtx.fillRect(0, 0, size, size);

  const ph = size / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * ph;
    const tone = (rand() - 0.5) * 26;
    const r = Math.max(0, Math.min(255, Math.round(baseRGB[0] + tone)));
    const g = Math.max(0, Math.min(255, Math.round(baseRGB[1] + tone * 0.85)));
    const b = Math.max(0, Math.min(255, Math.round(baseRGB[2] + tone * 0.7)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y0 + 2, size, ph - 4);

    bCtx.fillStyle = 'rgb(110,110,110)';
    bCtx.fillRect(0, y0 + 2, size, ph - 4);

    // Grain streaks
    for (let s = 0; s < 22; s++) {
      const sy = y0 + 3 + rand() * (ph - 6);
      const dark = rand() > 0.45 ? -18 : 12;
      ctx.strokeStyle = `rgba(${Math.max(0, r + dark)},${Math.max(0, g + dark)},${Math.max(0, b + dark)},0.35)`;
      ctx.lineWidth = 1 + rand() * 2;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(
        size * 0.33, sy + (rand() - 0.5) * 4,
        size * 0.66, sy + (rand() - 0.5) * 4,
        size, sy
      );
      ctx.stroke();

      bCtx.strokeStyle = `rgba(140,140,140,0.28)`;
      bCtx.beginPath();
      bCtx.moveTo(0, sy);
      bCtx.lineTo(size, sy);
      bCtx.stroke();
    }

    // Cross-joint
    const jx = ((p * 0.37 + rand() * 0.25) % 1) * size;
    ctx.fillStyle = 'rgba(20,14,10,0.7)';
    ctx.fillRect(jx, y0 + 1, 2.5, ph - 2);
    bCtx.fillStyle = 'rgb(210,210,210)';
    bCtx.fillRect(jx, y0 + 1, 2.5, ph - 2);
  }

  return {
    map: finishTex(colC, repeatX, repeatY, true),
    bumpMap: finishTex(bmpC, repeatX, repeatY, false),
  };
}

function createGrassTex(size, repeatX, repeatY) {
  const rand = seededRand(2025);
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const b = makeCanvas(size, size);
  const bCtx = b.getContext('2d');

  ctx.fillStyle = '#3f6e34';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(160,160,160)';
  bCtx.fillRect(0, 0, size, size);

  // Broad patches
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(92,140,62,0.38)' : 'rgba(42,84,36,0.35)');
    g.addColorStop(1, 'rgba(63,110,52,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Fine blades
  for (let i = 0; i < 9000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 7;
    const ang = -Math.PI * 0.5 + (rand() - 0.5) * 0.8;
    const shade = Math.round(70 + rand() * 75);
    ctx.strokeStyle = `rgb(${Math.round(shade * 0.62)},${shade},${Math.round(shade * 0.42)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();

    const bv = Math.round(120 + rand() * 110);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 1.5, 2);
  }

  return {
    map: finishTex(c, repeatX, repeatY, true),
    bumpMap: finishTex(b, repeatX, repeatY, false),
  };
}

function createGrateTex() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c1015';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#6f7b86';
  for (let i = 0; i < 256; i += 24) {
    ctx.fillRect(i, 0, 9, 256);
  }
  ctx.fillStyle = '#535e69';
  for (let j = 0; j < 256; j += 64) {
    ctx.fillRect(0, j, 256, 8);
  }
  return finishTex(c, 1, 6, true);
}

export function createSignTexture(title, subtitle, opts = {}) {
  const w = opts.width || 1024;
  const h = opts.height || 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.fillStyle = opts.bg || '#10222f';
  ctx.fillRect(0, 0, w, h);

  if (opts.border !== false) {
    ctx.strokeStyle = opts.borderColor || '#38d9a9';
    ctx.lineWidth = opts.borderWidth || 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opts.fg || '#f6faf9';
  ctx.font = `700 ${opts.titleSize || 68}px "Segoe UI", Arial, sans-serif`;
  ctx.fillText(title, w / 2, subtitle ? h * 0.41 : h * 0.52);

  if (subtitle) {
    ctx.fillStyle = opts.subColor || '#ffd43b';
    ctx.font = `600 ${opts.subSize || 34}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(subtitle, w / 2, h * 0.72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createElectricalPanelTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c6670';
  ctx.fillRect(0, 0, 512, 512);

  // Outer panel doors
  ctx.strokeStyle = '#333b44';
  ctx.lineWidth = 8;
  ctx.strokeRect(16, 16, 480, 480);
  ctx.beginPath();
  ctx.moveTo(256, 16);
  ctx.lineTo(256, 496);
  ctx.stroke();

  // Meters
  for (let i = 0; i < 3; i++) {
    const mx = 52 + i * 68;
    ctx.fillStyle = '#141a20';
    ctx.fillRect(mx, 56, 54, 42);
    ctx.fillStyle = '#38d9a9';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(['415V', '240A', '50Hz'][i], mx + 7, 82);
  }
  // Status LEDs
  const colors = ['#40c057', '#40c057', '#fcc419', '#fa5252'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.arc(310 + i * 38, 76, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Circuit breaker rows
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      ctx.fillStyle = '#1d242c';
      ctx.fillRect(46 + col * 32, 160 + row * 90, 22, 58);
      ctx.fillStyle = col % 3 === 0 ? '#fa5252' : '#339af0';
      ctx.fillRect(49 + col * 32, 182 + row * 90, 16, 14);
    }
  }
  // High voltage warning triangle
  ctx.fillStyle = '#fcc419';
  ctx.beginPath();
  ctx.moveTo(384, 170);
  ctx.lineTo(444, 270);
  ctx.lineTo(324, 270);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚡', 384, 250);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('DANGER 415V', 384, 315);

  // Louver vents
  ctx.fillStyle = '#384048';
  for (let y = 360; y < 460; y += 12) {
    ctx.fillRect(44, y, 180, 5);
    ctx.fillRect(290, y, 180, 5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMenuTexture() {
  const c = makeCanvas(256, 360);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6efe2';
  ctx.fillRect(0, 0, 256, 360);
  ctx.strokeStyle = '#9c7848';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 232, 336);
  ctx.fillStyle = '#2d241b';
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('VERDANT', 128, 52);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#8b683b';
  ctx.fillText('KITCHEN & BISTRO', 128, 72);
  ctx.fillStyle = '#403428';
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  const lines = [
    'Artisan Flatbreads',
    'Herb Grilled Paneer',
    'Smoked Pasta Bowl',
    'Signature Cold Brew',
    'Garden Citrus Cooler',
    'Warm Tiramisu Cup',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, 28, 122 + i * 32);
    ctx.fillStyle = '#9c7848';
    ctx.fillText('•', 215, 122 + i * 32);
    ctx.fillStyle = '#403428';
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarbleTex(size = 512) {
  const rand = seededRand(919);
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f0ece4';
  ctx.fillRect(0, 0, size, size);

  // Soft cloudy warm mineral base
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 40 + rand() * 110;
    const g = ctx.createRadialGradient(x, y, 5, x, y, r);
    g.addColorStop(0, rand() > 0.5 ? 'rgba(218,212,202,0.3)' : 'rgba(248,246,240,0.28)');
    g.addColorStop(1, 'rgba(240,236,228,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Organic Calacatta grey/gold veins
  for (let v = 0; v < 18; v++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += (rand() - 0.35) * 65;
      y += (rand() - 0.5) * 55;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = v % 4 === 0
      ? `rgba(176,156,128,${0.14 + rand() * 0.16})`
      : `rgba(130,132,134,${0.12 + rand() * 0.18})`;
    ctx.lineWidth = 1 + rand() * 3.8;
    ctx.stroke();
  }
  return finishTex(c, 2, 2, true);
}

function createTravertineTex(size = 512, repeatX = 3, repeatY = 2) {
  const rand = seededRand(613);
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const b = makeCanvas(size, size);
  const bCtx = b.getContext('2d');

  ctx.fillStyle = '#d8cec0';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(190,190,190)';
  bCtx.fillRect(0, 0, size, size);

  const rows = 6;
  const cols = 3;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset;
      const y = r * rh;
      const shift = (rand() - 0.5) * 18;
      const cr = Math.round(212 + shift);
      const cg = Math.round(202 + shift * 0.92);
      const cb = Math.round(186 + shift * 0.85);
      ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
      ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      bCtx.fillStyle = 'rgb(125,125,125)';
      bCtx.fillRect(x + 2, y + 2, cw - 4, rh - 4);

      // Subtle sedimentary travertine horizontal pores/striations
      for (let s = 0; s < 14; s++) {
        const sy = y + 4 + rand() * (rh - 8);
        ctx.fillStyle = `rgba(${cr - 26},${cg - 26},${cb - 24},${0.16 + rand() * 0.22})`;
        ctx.fillRect(x + 3 + rand() * (cw * 0.25), sy, cw * (0.25 + rand() * 0.55), 1 + rand() * 2.2);
      }
      // Fine architectural reveal joint
      ctx.fillStyle = 'rgba(98,90,78,0.45)';
      ctx.fillRect(x, y, cw, 2);
      ctx.fillRect(x, y, 2, rh);
      bCtx.fillStyle = 'rgb(235,235,235)';
      bCtx.fillRect(x, y, cw, 2);
      bCtx.fillRect(x, y, 2, rh);
    }
  }
  return {
    map: finishTex(c, repeatX, repeatY, true),
    bumpMap: finishTex(b, repeatX, repeatY, false),
  };
}

export function createMaterialLibrary() {
  const asphalt = createNoisePair(512, [40, 42, 46], 36, 1.5, 10, 2, 11, 222);
  const concrete = createNoisePair(512, [154, 152, 146], 30, 1.2, 5, 5, 23, 212);
  const darkConcrete = createNoisePair(512, [104, 106, 110], 26, 1.3, 5, 5, 29, 198);
  const epoxy = createTileTex(512, 4, 4, [182, 190, 194], [122, 130, 136], 85, 2, 4, 31);
  const washFloor = createTileTex(512, 4, 4, [72, 100, 112], [44, 62, 70], 62, 2, 3, 37);
  const plaster = createNoisePair(512, [224, 217, 204], 18, 0.9, 4, 2, 43, 224);
  const travertine = createTravertineTex(512, 4, 2);
  const accentPlaster = createNoisePair(512, [46, 50, 56], 16, 0.95, 3, 2, 47, 208);
  const diningTile = createTileTex(512, 4, 4, [212, 199, 179], [160, 148, 130], 98, 3, 5, 53);
  const restroomTile = createTileTex(512, 6, 6, [200, 210, 214], [136, 146, 152], 70, 2, 2, 59);
  const kitchenTile = createTileTex(512, 6, 6, [176, 180, 182], [116, 120, 122], 108, 3, 3, 61);
  const deckWood = createWoodPlanks(512, 8, [132, 89, 56], 2, 2, 71);
  const oakWood = createWoodPlanks(512, 10, [158, 116, 74], 1, 1, 79);
  const darkWood = createWoodPlanks(512, 8, [74, 49, 32], 1, 1, 83);
  const grass = createGrassTex(512, 5, 6);
  const grate = createGrateTex();
  const marbleMap = createMarbleTex(512);

  return {
    asphalt: new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      roughnessMap: asphalt.bumpMap,
      bumpScale: 0.032,
      roughness: 0.92,
      metalness: 0.03,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: concrete.map,
      bumpMap: concrete.bumpMap,
      roughnessMap: concrete.bumpMap,
      bumpScale: 0.02,
      roughness: 0.86,
      metalness: 0.03,
    }),
    driveway: new THREE.MeshStandardMaterial({
      map: darkConcrete.map,
      bumpMap: darkConcrete.bumpMap,
      roughnessMap: darkConcrete.bumpMap,
      bumpScale: 0.024,
      roughness: 0.78,
      metalness: 0.04,
    }),
    evEpoxy: new THREE.MeshPhysicalMaterial({
      map: epoxy.map,
      bumpMap: epoxy.bumpMap,
      roughnessMap: epoxy.bumpMap,
      bumpScale: 0.008,
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    }),
    washFloor: new THREE.MeshPhysicalMaterial({
      map: washFloor.map,
      bumpMap: washFloor.bumpMap,
      roughnessMap: washFloor.bumpMap,
      bumpScale: 0.015,
      roughness: 0.22,
      metalness: 0.1,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
    }),
    wetPuddle: new THREE.MeshPhysicalMaterial({
      color: 0x2c4e5e,
      roughness: 0.03,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.5,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
    grate: new THREE.MeshStandardMaterial({
      map: grate,
      roughness: 0.36,
      metalness: 0.88,
    }),
    wallWarm: new THREE.MeshStandardMaterial({
      map: travertine.map,
      bumpMap: travertine.bumpMap,
      bumpScale: 0.022,
      roughness: 0.84,
      metalness: 0.02,
    }),
    plaster: new THREE.MeshStandardMaterial({
      map: plaster.map,
      bumpMap: plaster.bumpMap,
      bumpScale: 0.015,
      roughness: 0.88,
      metalness: 0.01,
    }),
    wallDark: new THREE.MeshStandardMaterial({
      map: accentPlaster.map,
      bumpMap: accentPlaster.bumpMap,
      bumpScale: 0.016,
      roughness: 0.62,
      metalness: 0.16,
    }),
    wallWashTile: new THREE.MeshStandardMaterial({
      map: restroomTile.map,
      bumpMap: restroomTile.bumpMap,
      roughnessMap: restroomTile.bumpMap,
      bumpScale: 0.012,
      roughness: 0.32,
      metalness: 0.06,
      color: 0xdbe6ea,
    }),
    diningFloor: new THREE.MeshPhysicalMaterial({
      map: diningTile.map,
      bumpMap: diningTile.bumpMap,
      roughnessMap: diningTile.bumpMap,
      bumpScale: 0.01,
      roughness: 0.34,
      metalness: 0.04,
      clearcoat: 0.3,
      clearcoatRoughness: 0.28,
    }),
    restroomFloor: new THREE.MeshStandardMaterial({
      map: restroomTile.map,
      bumpMap: restroomTile.bumpMap,
      bumpScale: 0.01,
      roughness: 0.3,
      metalness: 0.06,
    }),
    kitchenFloor: new THREE.MeshStandardMaterial({
      map: kitchenTile.map,
      bumpMap: kitchenTile.bumpMap,
      bumpScale: 0.014,
      roughness: 0.48,
      metalness: 0.08,
    }),
    deckWood: new THREE.MeshStandardMaterial({
      map: deckWood.map,
      bumpMap: deckWood.bumpMap,
      roughnessMap: deckWood.bumpMap,
      bumpScale: 0.026,
      roughness: 0.72,
      metalness: 0.02,
    }),
    oakWood: new THREE.MeshStandardMaterial({
      map: oakWood.map,
      bumpMap: oakWood.bumpMap,
      roughnessMap: oakWood.bumpMap,
      bumpScale: 0.018,
      roughness: 0.46,
      metalness: 0.03,
    }),
    darkWood: new THREE.MeshStandardMaterial({
      map: darkWood.map,
      bumpMap: darkWood.bumpMap,
      roughnessMap: darkWood.bumpMap,
      bumpScale: 0.02,
      roughness: 0.52,
      metalness: 0.04,
    }),
    grass: new THREE.MeshStandardMaterial({
      map: grass.map,
      bumpMap: grass.bumpMap,
      bumpScale: 0.06,
      roughness: 0.96,
      metalness: 0.0,
    }),
    steelDark: new THREE.MeshStandardMaterial({
      color: 0x202429,
      roughness: 0.34,
      metalness: 0.86,
    }),
    steelGalv: new THREE.MeshStandardMaterial({
      color: 0x9aa4ae,
      roughness: 0.3,
      metalness: 0.88,
    }),
    stainless: new THREE.MeshStandardMaterial({
      color: 0xd2d7dc,
      roughness: 0.2,
      metalness: 0.94,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xc89d54,
      roughness: 0.24,
      metalness: 0.9,
    }),
    marble: new THREE.MeshPhysicalMaterial({
      map: marbleMap,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 0.8,
      clearcoatRoughness: 0.12,
    }),
    glassClear: new THREE.MeshPhysicalMaterial({
      color: 0xd6e8ee,
      transparent: true,
      opacity: 0.26,
      roughness: 0.03,
      metalness: 0.08,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      reflectivity: 1.0,
      envMapIntensity: 1.45,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    glassBalustrade: new THREE.MeshPhysicalMaterial({
      color: 0xcce2e8,
      transparent: true,
      opacity: 0.32,
      roughness: 0.04,
      metalness: 0.06,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      envMapIntensity: 1.35,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    fabricTerracotta: new THREE.MeshStandardMaterial({
      color: 0xa6533c,
      roughness: 0.92,
      metalness: 0.0,
    }),
    fabricSage: new THREE.MeshStandardMaterial({
      color: 0x526b5c,
      roughness: 0.92,
      metalness: 0.0,
    }),
    fabricCream: new THREE.MeshStandardMaterial({
      color: 0xe2d8c8,
      roughness: 0.9,
      metalness: 0.0,
    }),
    stoneStep: new THREE.MeshStandardMaterial({
      color: 0xc2bbb0,
      map: concrete.map,
      bumpMap: concrete.bumpMap,
      bumpScale: 0.03,
      roughness: 0.88,
      metalness: 0.02,
    }),
    ceramicWhite: new THREE.MeshPhysicalMaterial({
      color: 0xf2f1ee,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.7,
      clearcoatRoughness: 0.1,
    }),
    bark: new THREE.MeshStandardMaterial({
      color: 0x523e30,
      roughness: 0.95,
      metalness: 0.0,
    }),
    foliage1: new THREE.MeshStandardMaterial({
      color: 0x3b6336,
      roughness: 0.82,
      metalness: 0.0,
    }),
    foliage2: new THREE.MeshStandardMaterial({
      color: 0x4f7841,
      roughness: 0.8,
      metalness: 0.0,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x181a1d,
      roughness: 0.92,
      metalness: 0.03,
    }),
    yellowPaint: new THREE.MeshStandardMaterial({
      color: 0xd9aa34,
      roughness: 0.72,
      metalness: 0.02,
    }),
    evGreenPaint: new THREE.MeshStandardMaterial({
      color: 0x268968,
      roughness: 0.62,
      metalness: 0.06,
    }),
  };
}
