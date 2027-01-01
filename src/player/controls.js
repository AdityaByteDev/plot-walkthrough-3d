// First-person PointerLock walkthrough controller + Third-person chase + Orbit inspection mode
// Smooth WASD/Arrow movement, Shift sprint, Space jump, gravity, stair climbing/step-offset, AABB collision
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EYE_HEIGHT, FLOOR_H } from '../scene/config.js';

export const CAMERA_MODES = ['first', 'third', 'orbit'];

export class PlayerController {
  constructor(camera, domElement, scene, collision) {
    this.camera = camera;
    this.domElement = domElement;
    this.scene = scene;
    this.collision = collision;

    this.mode = 'first'; // 'first' | 'third' | 'orbit'
    this.playerPos = new THREE.Vector3(0, 0, 5.2);
    this.velY = 0;
    this.onGround = true;

    this.yaw = 0;
    this.pitch = -0.04;
    this.targetYaw = 0;
    this.targetPitch = -0.04;

    this.keys = new Set();
    this.isLocked = false;

    this.walkSpeed = 4.6;
    this.sprintSpeed = 8.2;
    this.jumpSpeed = 6.0;
    this.gravity = 16.5;
    this.playerRadius = 0.28;
    this.playerHeight = 1.72;
    this.stepOffset = 0.52;

    this.bobTimer = 0;
    this.smoothCamPos = new THREE.Vector3();

    // Subtle 3D avatar visible in Third-Person & Orbit modes
    this.avatar = this._buildAvatar();
    this.avatar.visible = false;
    scene.add(this.avatar);

    // OrbitControls for architectural inspection mode
    this.orbit = new OrbitControls(camera, domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.08;
    this.orbit.maxPolarAngle = Math.PI * 0.49;
    this.orbit.minDistance = 4;
    this.orbit.maxDistance = 68;
    this.orbit.target.set(0, 2.5, -14);
    this.orbit.enabled = false;

    this.onLockChange = null;
    this.onModeChange = null;

    this._bindEvents();
  }

  _buildAvatar() {
    const g = new THREE.Group();
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x1d6f8a, roughness: 0.6 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.75 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b896, roughness: 0.65 });

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.85, 10), pantsMat);
    legs.position.y = 0.425;
    legs.castShadow = true;
    g.add(legs);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 0.22), jacketMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skinMat);
    head.position.y = 1.56;
    head.castShadow = true;
    g.add(head);

    return g;
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
      if (e.code === 'Space' && this.onGround && this.mode !== 'orbit') {
        this.velY = this.jumpSpeed;
        this.onGround = false;
      }
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    this._onMouseMove = (e) => {
      if (!this.isLocked || this.mode === 'orbit') return;
      const sensitivity = 0.0022;
      this.targetYaw -= e.movementX * sensitivity;
      this.targetPitch = Math.max(-1.35, Math.min(1.25, this.targetPitch - e.movementY * sensitivity));
    };
    this._onPointerLockChange = () => {
      this.isLocked = document.pointerLockElement === this.domElement;
      if (this.onLockChange) this.onLockChange(this.isLocked);
    };

    // Also allow click-drag look in first/third person when pointer isn't locked
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    this._onPointerDown = (e) => {
      if (this.mode === 'orbit') return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    this._onPointerUp = () => { dragging = false; };
    this._onDragMove = (e) => {
      if (!dragging || this.isLocked || this.mode === 'orbit') return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      this.targetYaw -= dx * 0.004;
      this.targetPitch = Math.max(-1.35, Math.min(1.25, this.targetPitch - dy * 0.004));
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    this.domElement.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointermove', this._onDragMove);
  }

  requestLock() {
    if (this.mode === 'orbit') return;
    if (this.domElement.requestPointerLock) {
      try {
        const res = this.domElement.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Gracefully fall back to click-drag look if pointer lock is blocked
          });
        }
      } catch {
        // Ignore browser rejection if user cancelled lock quickly or document is sandboxed
      }
    }
  }

  unlock() {
    if (document.pointerLockElement && document.exitPointerLock) {
      document.exitPointerLock();
    }
  }

  setMode(newMode) {
    if (!CAMERA_MODES.includes(newMode)) return;
    this.mode = newMode;
    this.avatar.visible = newMode !== 'first';

    if (newMode === 'orbit') {
      this.unlock();
      this.orbit.enabled = true;
      this.orbit.target.set(0, 2.5, -17.5);
      this.camera.position.set(28, 20, 18);
      this.orbit.update();
    } else {
      this.orbit.enabled = false;
    }
    if (this.onModeChange) this.onModeChange(newMode);
  }

  cycleMode() {
    const idx = CAMERA_MODES.indexOf(this.mode);
    const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
    this.setMode(next);
    return next;
  }

  teleport(zone) {
    this.playerPos.set(zone.pos.x, zone.pos.y, zone.pos.z);
    this.velY = 0;
    this.onGround = true;
    this.yaw = zone.yaw ?? 0;
    this.pitch = zone.pitch ?? -0.04;
    this.targetYaw = this.yaw;
    this.targetPitch = this.pitch;

    if (this.mode === 'orbit') {
      this.setMode('first');
    }
    this.smoothCamPos.set(
      this.playerPos.x,
      this.playerPos.y + EYE_HEIGHT,
      this.playerPos.z
    );
  }

  getState() {
    return {
      x: this.playerPos.x,
      y: this.playerPos.y,
      z: this.playerPos.z,
      yaw: this.yaw,
      mode: this.mode,
      onUpper: this.playerPos.y > FLOOR_H - 0.9,
    };
  }

  update(dt) {
    if (this.mode === 'orbit') {
      this.avatar.position.copy(this.playerPos);
      this.avatar.rotation.y = this.yaw;
      this.orbit.update();
      return;
    }

    // Smoothly damp look angles
    const lookLerp = Math.min(1, dt * 18);
    this.yaw += (this.targetYaw - this.yaw) * lookLerp;
    this.pitch += (this.targetPitch - this.pitch) * lookLerp;

    // Movement input relative to camera yaw
    let fwd = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;

    const moving = fwd !== 0 || strafe !== 0;
    const sprinting = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const speed = sprinting ? this.sprintSpeed : this.walkSpeed;

    if (moving) {
      const len = Math.hypot(fwd, strafe);
      fwd /= len;
      strafe /= len;

      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      // Forward is (-sinY, 0, -cosY); Right is (cosY, 0, -sinY)
      const moveX = (-sinY * fwd + cosY * strafe) * speed * dt;
      const moveZ = (-cosY * fwd - sinY * strafe) * speed * dt;

      this.playerPos.x += moveX;
      this.playerPos.z += moveZ;
    }

    // Horizontal AABB collision resolution against walls, cars, counters, railings, columns
    this.collision.resolveHorizontal(this.playerPos, this.playerRadius, this.playerHeight, 0.42);

    // Vertical gravity + floor/stair ramp snapping
    const groundY = this.collision.sampleGroundY(
      this.playerPos.x, this.playerPos.z, this.playerPos.y, this.stepOffset
    );

    if (!this.onGround || this.playerPos.y > groundY + 0.08) {
      this.velY -= this.gravity * dt;
      this.playerPos.y += this.velY * dt;
      if (this.playerPos.y <= groundY) {
        this.playerPos.y = groundY;
        this.velY = 0;
        this.onGround = true;
      }
    } else {
      // Smoothly step up/down stairs without bouncing
      this.playerPos.y += (groundY - this.playerPos.y) * Math.min(1, dt * 22);
      if (Math.abs(this.playerPos.y - groundY) < 0.01) this.playerPos.y = groundY;
      this.velY = 0;
      this.onGround = true;
    }

    // Sync avatar mesh
    this.avatar.position.copy(this.playerPos);
    this.avatar.rotation.y = this.yaw;

    // Gentle head-bob in first-person when walking
    let bobY = 0;
    if (moving && this.onGround && this.mode === 'first') {
      this.bobTimer += dt * (sprinting ? 12.5 : 8.5);
      bobY = Math.sin(this.bobTimer) * (sprinting ? 0.036 : 0.022);
    }

    // Camera placement
    if (this.mode === 'first') {
      const targetPos = new THREE.Vector3(
        this.playerPos.x,
        this.playerPos.y + EYE_HEIGHT + bobY,
        this.playerPos.z
      );
      if (this.smoothCamPos.lengthSq() === 0) {
        this.smoothCamPos.copy(targetPos);
      } else {
        this.smoothCamPos.lerp(targetPos, Math.min(1, dt * 24));
      }
      this.camera.position.copy(this.smoothCamPos);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.z = 0;
    } else if (this.mode === 'third') {
      const dist = 3.8;
      const shoulderY = this.playerPos.y + 1.95;
      const behindX = this.playerPos.x + Math.sin(this.yaw) * dist;
      const behindZ = this.playerPos.z + Math.cos(this.yaw) * dist;
      const camY = Math.max(0.6, shoulderY - Math.sin(this.pitch) * 1.45);
      this.camera.position.lerp(new THREE.Vector3(behindX, camY, behindZ), Math.min(1, dt * 10));
      this.camera.lookAt(this.playerPos.x, this.playerPos.y + 1.35, this.playerPos.z);
    }
  }
}
