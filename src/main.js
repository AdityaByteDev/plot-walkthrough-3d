// Application bootstrap: wires 38' × 115' master plan, PBR materials, Parking Court,
// Ground-Floor Customer Washroom, EV Plaza, Car Wash, Garden, First-Floor Restaurant & HUD
import * as THREE from 'three';
import { createSceneContext } from './scene/createScene.js';
import { CollisionWorld } from './scene/collision.js';
import { buildEnvironment } from './scene/environment.js';
import { createMaterialLibrary } from './materials/pbrMaterials.js';
import { buildEVZone } from './structures/evZone.js';
import { buildCarWash } from './structures/carWash.js';
import { buildParkingCourt } from './structures/parking.js';
import { buildGarden } from './structures/garden.js';
import { buildRestaurant } from './structures/restaurant.js';
import { PlayerController } from './player/controls.js';
import { Minimap } from './ui/minimap.js';
import { ZONES, detectZoneName } from './scene/config.js';

const canvas = document.getElementById('webgl-canvas');
const startOverlay = document.getElementById('start-overlay');
const enterBtn = document.getElementById('enter-btn');
const orbitStartBtn = document.getElementById('orbit-start-btn');
const hud = document.getElementById('hud');
const zoneDot = document.getElementById('zone-dot');
const zoneNameEl = document.getElementById('zone-name');
const floorBadge = document.getElementById('floor-badge');
const fpsCounter = document.getElementById('fps-counter');
const modeBadge = document.getElementById('mode-badge');
const pointerHint = document.getElementById('pointer-hint');
const crosshair = document.getElementById('crosshair');
const toastEl = document.getElementById('toast');

const modeBtn = document.getElementById('toggle-mode-btn');
const modeBtnText = document.getElementById('mode-btn-text');
const washBtn = document.getElementById('toggle-wash-btn');
const washStateText = document.getElementById('wash-state-text');
const timeBtn = document.getElementById('toggle-time-btn');
const timeStateText = document.getElementById('time-state-text');
const bloomBtn = document.getElementById('toggle-bloom-btn');
const bloomStateText = document.getElementById('bloom-state-text');
const zoneBtns = Array.from(document.querySelectorAll('.zone-btn'));

const ctx = createSceneContext(canvas);
const mats = createMaterialLibrary();
const collision = new CollisionWorld();

// Build world & structures
buildEnvironment(ctx.scene, mats, collision, ctx.registerLight);
const evZone = buildEVZone(ctx.scene, mats, collision, ctx.registerLight);
const carWash = buildCarWash(ctx.scene, mats, collision, ctx.registerLight);
buildParkingCourt(ctx.scene, mats, collision, ctx.registerLight);
buildGarden(ctx.scene, mats, collision, ctx.registerLight);
buildRestaurant(ctx.scene, mats, collision, ctx.registerLight);

// Player & Custom CAD Minimap
const player = new PlayerController(ctx.camera, canvas, ctx.scene, collision);
player.teleport(ZONES[0]);

const minimap = new Minimap(
  document.getElementById('minimap-canvas'),
  document.getElementById('minimap-floor-label')
);

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 1800);
}

const MODE_LABELS = { first: 'First-Person', third: 'Third-Person', orbit: 'Orbit Inspect' };
function syncModeUI(mode) {
  modeBadge.textContent = MODE_LABELS[mode];
  modeBtnText.textContent = mode === 'first' ? '1P' : mode === 'third' ? '3P' : 'Orbit';
  crosshair.classList.toggle('hidden', mode !== 'first');
  pointerHint.textContent = mode === 'orbit'
    ? 'Drag to orbit • Scroll to zoom • Right-drag to pan'
    : 'Click scene to lock mouse • Esc to unlock';
}

player.onModeChange = syncModeUI;
player.onLockChange = (locked) => {
  pointerHint.classList.toggle('hidden', locked && player.mode === 'first');
};
syncModeUI('first');

function goToZone(idx) {
  const z = ZONES[idx];
  if (!z) return;
  player.teleport(z);
  zoneBtns.forEach((b, i) => b.classList.toggle('active', i === idx));
  showToast(`Teleported to ${z.name}`);
}

let bloomOn = true;
function toggleBloom() {
  bloomOn = !bloomOn;
  ctx.setBloom(bloomOn);
  bloomStateText.textContent = bloomOn ? 'ON' : 'OFF';
  bloomBtn.classList.toggle('active', bloomOn);
  showToast(`Bloom Post-Processing: ${bloomOn ? 'ON' : 'OFF'}`);
}
bloomBtn.classList.add('active');

function toggleWash() {
  const on = carWash.toggleSpray();
  washStateText.textContent = on ? 'ON' : 'OFF';
  washBtn.classList.toggle('active', on);
  showToast(`Car Wash Spray & Foam: ${on ? 'ON' : 'OFF'}`);
}

function cycleTime() {
  const next = ctx.cycleTimeOfDay();
  timeStateText.textContent = next.label;
  showToast(`Lighting: ${next.label}`);
}

enterBtn.addEventListener('click', () => {
  startOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  player.setMode('first');
  player.requestLock();
});

orbitStartBtn.addEventListener('click', () => {
  startOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  player.setMode('orbit');
  showToast('Orbit Inspection Mode — Drag to explore');
});

canvas.addEventListener('click', () => {
  if (!startOverlay.classList.contains('hidden')) return;
  if (player.mode !== 'orbit' && !player.isLocked) {
    player.requestLock();
  }
});

zoneBtns.forEach((btn, idx) => btn.addEventListener('click', () => goToZone(idx)));
modeBtn.addEventListener('click', () => showToast(`Camera: ${MODE_LABELS[player.cycleMode()]}`));
washBtn.addEventListener('click', toggleWash);
timeBtn.addEventListener('click', cycleTime);
bloomBtn.addEventListener('click', toggleBloom);

window.addEventListener('keydown', (e) => {
  if (!startOverlay.classList.contains('hidden')) return;
  if (e.code === 'Digit1') goToZone(0);
  else if (e.code === 'Digit2') goToZone(1);
  else if (e.code === 'Digit3') goToZone(2);
  else if (e.code === 'Digit4') goToZone(3);
  else if (e.code === 'Digit5') goToZone(4);
  else if (e.code === 'Digit6') goToZone(5);
  else if (e.code === 'KeyV') showToast(`Camera: ${MODE_LABELS[player.cycleMode()]}`);
  else if (e.code === 'KeyF') toggleWash();
  else if (e.code === 'KeyL') cycleTime();
  else if (e.code === 'KeyB') toggleBloom();
  else if (e.code === 'KeyH') hud.classList.toggle('hidden');
});

window.addEventListener('resize', () => ctx.resize());

const clock = new THREE.Clock();
let fpsFrames = 0;
let fpsAccum = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  player.update(dt);
  evZone.update(elapsed);
  carWash.update(dt, elapsed);

  const st = player.getState();
  const zInfo = detectZoneName(st.x, st.y, st.z);
  zoneNameEl.textContent = zInfo.name;
  zoneDot.style.background = zInfo.color;
  zoneDot.style.boxShadow = `0 0 10px ${zInfo.color}`;
  floorBadge.textContent = `${zInfo.floor} (${st.y.toFixed(1)} m)`;
  minimap.update(st);

  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.4) {
    fpsCounter.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
    fpsFrames = 0;
    fpsAccum = 0;
  }

  ctx.renderFrame(elapsed);
}

animate();
