// Lightweight deterministic collision world with AABBs, floor slabs, and smooth stair ramps

export class CollisionWorld {
  constructor() {
    this.solids = []; // { minX, maxX, minY, maxY, minZ, maxZ, tag }
    this.floors = []; // { minX, maxX, minZ, maxZ, y, tag }
    this.ramps = []; // { minX, maxX, minZ, maxZ, axis: 'z'|'x', yStart, yEnd, tag }
  }

  /**
   * Add a solid obstacle box (centered coords + full dimensions)
   */
  addBoxCenter(cx, cy, cz, w, h, d, tag = 'solid') {
    this.solids.push({
      minX: cx - w * 0.5,
      maxX: cx + w * 0.5,
      minY: cy - h * 0.5,
      maxY: cy + h * 0.5,
      minZ: cz - d * 0.5,
      maxZ: cz + d * 0.5,
      tag,
    });
  }

  /**
   * Add a solid obstacle box from explicit bounds
   */
  addBoxBounds(minX, maxX, minY, maxY, minZ, maxZ, tag = 'solid') {
    this.solids.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minY: Math.min(minY, maxY),
      maxY: Math.max(minY, maxY),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      tag,
    });
  }

  /**
   * Add a walkable flat floor/landing surface at elevation y
   */
  addFloor(minX, maxX, minZ, maxZ, y, tag = 'floor') {
    this.floors.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      y,
      tag,
    });
  }

  /**
   * Add a sloped walkable ramp (used for smooth stair climbing without snagging on risers)
   * For axis 'z': yStart is height at minZ, yEnd is height at maxZ.
   */
  addRamp(minX, maxX, minZ, maxZ, yAtMinZ, yAtMaxZ, tag = 'stair') {
    this.ramps.push({
      minX: Math.min(minX, maxX),
      maxX: Math.max(minX, maxX),
      minZ: Math.min(minZ, maxZ),
      maxZ: Math.max(minZ, maxZ),
      yAtMinZ,
      yAtMaxZ,
      tag,
    });
  }

  /**
   * Compute highest walkable ground elevation directly under (x, z) reachable from currentY + stepOffset
   */
  sampleGroundY(x, z, currentY, stepOffset = 0.55) {
    let bestY = -100;
    const maxReach = currentY + stepOffset;

    for (let i = 0; i < this.floors.length; i++) {
      const f = this.floors[i];
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ) {
        if (f.y <= maxReach && f.y > bestY) {
          bestY = f.y;
        }
      }
    }

    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const span = Math.max(0.001, r.maxZ - r.minZ);
        const t = Math.min(1, Math.max(0, (z - r.minZ) / span));
        const ry = r.yAtMinZ + (r.yAtMaxZ - r.yAtMinZ) * t;
        if (ry <= maxReach && ry > bestY) {
          bestY = ry;
        }
      }
    }

    // Check top of low solid boxes (curbs, benches if jumped on)
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i];
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        if (s.maxY <= maxReach && s.maxY > bestY) {
          bestY = s.maxY;
        }
      }
    }

    return bestY > -50 ? bestY : 0;
  }

  /**
   * Push horizontal circle (player) out of all overlapping solid AABBs within [feetY + stepClearance, feetY + height]
   */
  resolveHorizontal(pos, radius = 0.28, height = 1.72, stepClearance = 0.36) {
    const pMinY = pos.y + stepClearance;
    const pMaxY = pos.y + height;

    // Two relaxation iterations eliminate corner jitter
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < this.solids.length; i++) {
        const b = this.solids[i];
        if (pMaxY <= b.minY || pMinY >= b.maxY) continue;

        const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));

        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const distSq = dx * dx + dz * dz;

        if (distSq < radius * radius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            // Player center is inside box; push out along minimum penetration axis
            const left = Math.abs(pos.x - b.minX);
            const right = Math.abs(b.maxX - pos.x);
            const front = Math.abs(b.maxZ - pos.z);
            const back = Math.abs(pos.z - b.minZ);
            const m = Math.min(left, right, front, back);
            if (m === left) pos.x = b.minX - radius;
            else if (m === right) pos.x = b.maxX + radius;
            else if (m === back) pos.z = b.minZ - radius;
            else pos.z = b.maxZ + radius;
          }
        }
      }
    }
  }
}
