// Contacts: particles against the static island rock (polygons indexed in a spatial grid) and
// against moving surfaces (road decks, a tram's cargo bed, crate lids), both solved as position
// corrections with Coulomb friction. Wheel contacts are kept for the rolling pass in wheels.js.

import { closestOnSegment, pointInPolygon } from '../core/vec2.js';

/** Half the thickness of a road plank or cargo bed, in metres. */
export const SURFACE_HALF_THICKNESS = 0.11;

/** A closed polygon of rock, flat [x0, y0, x1, y1, ...] in counter-clockwise order. */
export class TerrainShape {
  constructor(points, style = 'rock') {
    this.points = points;
    this.style = style;
    this.edges = [];
    const n = points.length / 2;
    for (let i = 0; i < n; i++) {
      const ax = points[i * 2];
      const ay = points[i * 2 + 1];
      const bx = points[((i + 1) % n) * 2];
      const by = points[((i + 1) % n) * 2 + 1];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      // Outward normal of a counter-clockwise polygon points to the right of each edge.
      this.edges.push({ ax, ay, bx, by, nx: (by - ay) / len, ny: -(bx - ax) / len, shape: this, stamp: 0 });
    }
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < points.length; i += 2) {
      minX = Math.min(minX, points[i]);
      maxX = Math.max(maxX, points[i]);
      minY = Math.min(minY, points[i + 1]);
      maxY = Math.max(maxY, points[i + 1]);
    }
    this.bounds = { minX, minY, maxX, maxY };
  }
}

/** Uniform grid over static edges, queried by bounding box with a stamp to skip duplicates. */
export class SpatialGrid {
  constructor(cellSize = 2) {
    this.cellSize = cellSize;
    this.cells = new Map();
    this.stamp = 0;
    this.result = [];
  }

  keyOf(ix, iy) {
    return (ix + 32768) * 65536 + (iy + 32768);
  }

  insertEdge(edge) {
    const c = this.cellSize;
    const x0 = Math.floor(Math.min(edge.ax, edge.bx) / c);
    const x1 = Math.floor(Math.max(edge.ax, edge.bx) / c);
    const y0 = Math.floor(Math.min(edge.ay, edge.by) / c);
    const y1 = Math.floor(Math.max(edge.ay, edge.by) / c);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iy = y0; iy <= y1; iy++) {
        const k = this.keyOf(ix, iy);
        let cell = this.cells.get(k);
        if (!cell) this.cells.set(k, (cell = []));
        cell.push(edge);
      }
    }
  }

  query(minX, minY, maxX, maxY) {
    const c = this.cellSize;
    const out = this.result;
    out.length = 0;
    const stamp = ++this.stamp;
    const x0 = Math.floor(minX / c);
    const x1 = Math.floor(maxX / c);
    const y0 = Math.floor(minY / c);
    const y1 = Math.floor(maxY / c);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iy = y0; iy <= y1; iy++) {
        const cell = this.cells.get(this.keyOf(ix, iy));
        if (!cell) continue;
        for (const e of cell) {
          if (e.stamp === stamp) continue;
          e.stamp = stamp;
          out.push(e);
        }
      }
    }
    return out;
  }
}

/** Reusable list of this substep's wheel contacts. */
export class ContactBuffer {
  constructor() {
    this.items = [];
    this.count = 0;
  }

  clear() {
    this.count = 0;
  }

  add(p, nx, ny, lambda, joint, t) {
    let c = this.items[this.count];
    if (!c) this.items[this.count] = c = {};
    c.p = p;
    c.nx = nx;
    c.ny = ny;
    c.lambda = lambda;
    c.joint = joint;
    c.t = t;
    this.count++;
    return c;
  }
}

/** Push a particle out of the rock it touches, with friction; wheel contacts go to the buffer. */
export function collideParticleTerrain(p, grid, contacts) {
  const r = p.radius;
  const edges = grid.query(p.x - r, p.y - r, p.x + r, p.y + r);
  let insideEdge = null;
  let insideDist = Infinity;
  let touched = false;
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const q = closestOnSegment(p.x, p.y, e.ax, e.ay, e.bx, e.by);
    const dx = p.x - q.x;
    const dy = p.y - q.y;
    const side = dx * e.nx + dy * e.ny;
    const d = Math.sqrt(q.d2);
    if (side >= -1e-7) {
      if (d < r) {
        const nx = d > 1e-7 ? dx / d : e.nx;
        const ny = d > 1e-7 ? dy / d : e.ny;
        resolveStaticContact(p, nx, ny, r - d, contacts);
        touched = true;
      }
    } else if (d < r * 2 && d < insideDist && pointInPolygon(p.x, p.y, e.shape.points)) {
      insideEdge = e;
      insideDist = d;
    }
  }
  if (insideEdge && !touched) resolveStaticContact(p, insideEdge.nx, insideEdge.ny, r + insideDist, contacts);
}

function resolveStaticContact(p, nx, ny, pen, contacts) {
  if (p.invMass === 0) return;
  p.x += nx * pen;
  p.y += ny * pen;
  p.contactCount++;
  if (p.wheel) {
    contacts.add(p, nx, ny, pen * p.mass, null, 0);
    return;
  }
  applyPositionalFriction(p, nx, ny, pen, 0, 0);
}

/** Coulomb friction on the tangential motion of this substep, relative to a surface moving (sx, sy). */
function applyPositionalFriction(p, nx, ny, pen, sx, sy) {
  const dx = p.x - p.px - sx;
  const dy = p.y - p.py - sy;
  const dn = dx * nx + dy * ny;
  const tx = dx - dn * nx;
  const ty = dy - dn * ny;
  const tl = Math.hypot(tx, ty);
  if (tl < 1e-9) return;
  const limit = p.friction * pen;
  const k = tl <= limit ? 1 : limit / tl;
  p.x -= tx * k;
  p.y -= ty * k;
}

/** A particle against a moving surface joint (road plank, cargo bed or crate side). */
export function collideParticleSurface(p, j, contacts) {
  if (p.body === j.body || j.broken) return;
  const a = j.a;
  const b = j.b;
  const r = p.radius + (j.halfThickness ?? SURFACE_HALF_THICKNESS);
  if (p.x + r < Math.min(a.x, b.x) || p.x - r > Math.max(a.x, b.x)) return;
  if (p.y + r < Math.min(a.y, b.y) || p.y - r > Math.max(a.y, b.y)) return;
  const q = closestOnSegment(p.x, p.y, a.x, a.y, b.x, b.y);
  if (q.d2 >= r * r) return;
  const d = Math.sqrt(q.d2);
  let nx;
  let ny;
  if (d > 1e-7) {
    nx = (p.x - q.x) / d;
    ny = (p.y - q.y) / d;
  } else {
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const el = Math.hypot(ex, ey) || 1;
    nx = -ey / el;
    ny = ex / el;
    if (ny < 0) {
      nx = -nx;
      ny = -ny;
    }
  }
  const t = q.t;
  const wa = a.invMass * (1 - t);
  const wb = b.invMass * t;
  const w = p.invMass + wa * (1 - t) + wb * t;
  if (w === 0) return;
  const pen = r - d;
  const lambda = pen / w;
  // Remember where the surface point was before this correction, for friction.
  const sx = (a.x - a.px) * (1 - t) + (b.x - b.px) * t;
  const sy = (a.y - a.py) * (1 - t) + (b.y - b.py) * t;
  p.x += nx * lambda * p.invMass;
  p.y += ny * lambda * p.invMass;
  a.x -= nx * lambda * wa;
  a.y -= ny * lambda * wa;
  b.x -= nx * lambda * wb;
  b.y -= ny * lambda * wb;
  p.contactCount++;
  if (p.wheel) {
    contacts.add(p, nx, ny, lambda, j, t);
    return;
  }
  applyPositionalFriction(p, nx, ny, pen, sx, sy);
}
