// National Highway frontage, wide 38 ft entry mouth, curbs, lane markings, signage & street lamps
import * as THREE from 'three';
import { PLOT_W, PLOT_D, toX } from './config.js';
import { createSignTexture } from '../materials/pbrMaterials.js';
import { createRealisticTree } from './foliage.js';

function addBox(parent, w, h, d, x, y, z, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function addNeighborBuilding(parent, x, z, w, h, d, mats, faceSide) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  // Concrete plinth base
  addBox(g, w + 0.16, 0.45, d + 0.16, 0, 0.225, 0, mats.driveway, true, true);
  // Main architectural body
  addBox(g, w, h, d, 0, h * 0.5, 0, mats.plaster, true, true);
  // Dark parapet coping cap
  addBox(g, w + 0.24, 0.22, d + 0.24, 0, h + 0.11, 0, mats.wallDark, true, true);
  // Horizontal floor band
  addBox(g, w + 0.14, 0.18, d + 0.14, 0, h * 0.52, 0, mats.stoneStep, true, true);
  // Recessed dark-framed windows facing the road & plot
  const winX = faceSide === 'right' ? w * 0.5 + 0.02 : -w * 0.5 - 0.02;
  for (let wz = -d * 0.36; wz <= d * 0.36; wz += 4.2) {
    [h * 0.3, h * 0.74].forEach((wy) => {
      addBox(g, 0.08, 1.35, 2.2, winX, wy, wz, mats.steelDark, false, false);
      addBox(g, 0.04, 1.18, 2.02, winX + (faceSide === 'right' ? 0.03 : -0.03), wy, wz, mats.glassClear, false, false);
    });
  }
  // Front highway-facing glazing strip
  addBox(g, w * 0.72, 1.6, 0.08, 0, h * 0.72, d * 0.5 + 0.02, mats.steelDark, false, false);
  addBox(g, w * 0.66, 1.4, 0.04, 0, h * 0.72, d * 0.5 + 0.05, mats.glassClear, false, false);
  parent.add(g);
}

export function buildEnvironment(scene, mats, collision, registerLight) {
  const group = new THREE.Group();
  group.name = 'Environment_Highway';

  // Textured surrounding meadow/landscape ground (no more flat solid green!)
  const surroundGrass = mats.grass.clone();
  surroundGrass.map = mats.grass.map.clone();
  surroundGrass.map.repeat.set(28, 28);
  surroundGrass.map.needsUpdate = true;
  surroundGrass.bumpMap = mats.grass.bumpMap.clone();
  surroundGrass.bumpMap.repeat.set(28, 28);
  surroundGrass.bumpMap.needsUpdate = true;
  surroundGrass.color.setHex(0xb4b8a8);
  const surround = new THREE.Mesh(
    new THREE.PlaneGeometry(260, 260),
    surroundGrass
  );
  surround.rotation.x = -Math.PI / 2;
  surround.position.set(0, -0.09, -14);
  surround.receiveShadow = true;
  group.add(surround);

  // Subtle paved neighbor context pads flanking the plot
  addBox(group, 18, 0.08, PLOT_D + 2, -PLOT_W * 0.5 - 9.05, -0.05, -PLOT_D * 0.5, mats.concrete, false, true);
  addBox(group, 18, 0.08, PLOT_D + 2, PLOT_W * 0.5 + 9.05, -0.05, -PLOT_D * 0.5, mats.concrete, false, true);

  // Detailed contemporary neighbor buildings flanking the plot
  addNeighborBuilding(group, -PLOT_W * 0.5 - 14.0, -16, 10, 5.2, 24, mats, 'right');
  addNeighborBuilding(group, PLOT_W * 0.5 + 13.5, -14, 9, 4.6, 20, mats, 'left');

  // Wide Front Footpath & Entry Apron (z = 0 to +2.6 m)
  addBox(group, 130, 0.14, 2.6, 0, -0.07, 1.3, mats.concrete, false, true);
  // Curb stops flanking the wide 38 ft open entry mouth!
  addBox(group, 50, 0.15, 0.24, -PLOT_W * 0.5 - 25.4, 0.0, 2.55, mats.stoneStep, true, true);
  addBox(group, 50, 0.15, 0.24, PLOT_W * 0.5 + 25.4, 0.0, 2.55, mats.stoneStep, true, true);

  // High-visibility yellow/black curb stripes at both entry corners
  for (let i = 0; i < 6; i++) {
    const m = i % 2 === 0 ? mats.yellowPaint : mats.wallDark;
    addBox(group, 0.55, 0.16, 0.26, -PLOT_W * 0.5 - 0.55 - i * 0.55, 0.01, 2.55, m, false, true);
    addBox(group, 0.55, 0.16, 0.26, PLOT_W * 0.5 + 0.55 + i * 0.55, 0.01, 2.55, m, false, true);
  }

  // 4-Lane National Highway asphalt road
  const roadMat = mats.asphalt.clone();
  roadMat.map = mats.asphalt.map.clone();
  roadMat.map.repeat.set(18, 2);
  roadMat.map.needsUpdate = true;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(180, 12.6), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, -0.02, 8.9);
  road.receiveShadow = true;
  group.add(road);

  addBox(group, 180, 0.12, 2.0, 0, -0.04, 16.2, mats.concrete, false, true);

  const whiteLine = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.7 });
  addBox(group, 168, 0.015, 0.14, 0, -0.005, 3.05, whiteLine, false, true);
  addBox(group, 168, 0.015, 0.14, 0, -0.005, 14.75, whiteLine, false, true);
  addBox(group, 168, 0.015, 0.12, 0, -0.005, 8.72, mats.yellowPaint, false, true);
  addBox(group, 168, 0.015, 0.12, 0, -0.005, 9.08, mats.yellowPaint, false, true);

  for (let x = -60; x <= 60; x += 6) {
    addBox(group, 2.9, 0.015, 0.11, x, -0.005, 5.9, whiteLine, false, true);
    addBox(group, 2.9, 0.015, 0.11, x, -0.005, 11.9, whiteLine, false, true);
  }

  // Yellow entry guide bar across full 38 ft open mouth
  addBox(group, PLOT_W, 0.018, 0.2, 0, -0.004, 0.48, mats.yellowPaint, false, true);

  // Highway Directional Signage (well outside entry lane on left sidewalk)
  const signPostX = toX(-3.2);
  const signPostZ = 2.15;
  addBox(group, 0.14, 4.0, 0.14, signPostX - 1.35, 2.0, signPostZ, mats.steelGalv);
  addBox(group, 0.14, 4.0, 0.14, signPostX + 1.35, 2.0, signPostZ, mats.steelGalv);
  const hwTex = createSignTexture(
    'NH-44  VERDANT HUB',
    '⚡ EV  •  CAR WASH  •  PARKING  •  BISTRO ↑',
    {
      width: 1280, height: 320, bg: '#0b5d3b', borderColor: '#ffffff',
      fg: '#ffffff', subColor: '#ffe066', titleSize: 74, subSize: 38,
    }
  );
  const hwBoard = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.94, 0.09),
    [
      mats.steelDark, mats.steelDark, mats.steelDark, mats.steelDark,
      new THREE.MeshStandardMaterial({ map: hwTex, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ map: hwTex, roughness: 0.35 }),
    ]
  );
  hwBoard.position.set(signPostX, 3.45, signPostZ);
  hwBoard.castShadow = true;
  group.add(hwBoard);
  collision.addBoxCenter(signPostX - 1.35, 2.0, signPostZ, 0.25, 4.0, 0.25, 'sign');
  collision.addBoxCenter(signPostX + 1.35, 2.0, signPostZ, 0.25, 4.0, 0.25, 'sign');

  // Right-side Entry Totem Pylon (well clear of driveway!)
  const totemX = toX(40.8);
  const totemZ = 1.75;
  addBox(group, 1.0, 3.8, 0.34, totemX, 1.9, totemZ, mats.wallDark, true, true);
  const totemTex = createSignTexture('DRIVE-IN', 'EV • WASH • P\nDINING 1F ↑', {
    width: 512, height: 768, bg: '#121c29', borderColor: '#38d9a9',
    fg: '#38d9a9', subColor: '#f5b962', titleSize: 76, subSize: 36,
  });
  const totemFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 1.35),
    new THREE.MeshStandardMaterial({
      map: totemTex, emissiveMap: totemTex, emissive: 0xffffff, emissiveIntensity: 0.45,
    })
  );
  totemFace.position.set(totemX, 2.65, totemZ + 0.18);
  group.add(totemFace);
  collision.addBoxCenter(totemX, 1.9, totemZ, 1.08, 3.8, 0.4, 'totem');

  // Street Lamps
  [-18, 18, -36, 36].forEach((lx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.4, 8), mats.steelGalv);
    pole.position.set(lx, 3.2, 2.2);
    pole.castShadow = true;
    group.add(pole);
    addBox(group, 0.08, 0.08, 1.35, lx, 6.35, 2.8, mats.steelGalv, false, false);
    addBox(group, 0.36, 0.1, 0.62, lx, 6.3, 3.42, mats.steelDark, false, false);
    const bulb = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.46),
      new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffd78c, emissiveIntensity: 1.5 })
    );
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(lx, 6.24, 3.42);
    group.add(bulb);
    if (Math.abs(lx) < 20) {
      const p = new THREE.PointLight(0xffdfb0, 12, 24, 1.8);
      p.position.set(lx, 5.9, 3.4);
      registerLight(p, 12);
      group.add(p);
    }
  });

  // Realistic branching roadside & perimeter trees
  [
    [-22, 18], [-8, 18.5], [10, 18.5], [24, 18],
    [-18, -38], [-4, -39], [8, -39], [20, -38],
    [-20, -24], [20, -24],
  ].forEach(([tx, tz], i) => {
    const scale = 1.05 + (i % 3) * 0.22;
    const tree = createRealisticTree(scale, 500 + i * 37, { castLeafShadow: true });
    tree.position.set(tx, 0, tz);
    group.add(tree);
  });

  collision.addFloor(-65, 65, -52, 20, 0.0, 'world_ground');
  collision.addBoxBounds(-60, 60, 0, 4, 15.0, 15.8, 'road_limit');

  scene.add(group);
  return group;
}
