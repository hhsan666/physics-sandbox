// Small 2D vector helpers on plain numbers. The physics stores x and y as fields of each particle,
// so these functions take and return numbers or {x, y} records without allocating in hot loops.

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

/** Closest point on segment AB to point P: returns {t, x, y, d2} with t in [0, 1]. */
export function closestOnSegment(px, py, ax, ay, bx, by) {
  const ex = bx - ax;
  const ey = by - ay;
  const len2 = ex * ex + ey * ey;
  let t = len2 > 1e-12 ? ((px - ax) * ex + (py - ay) * ey) / len2 : 0;
  t = clamp(t, 0, 1);
  const x = ax + ex * t;
  const y = ay + ey * t;
  const dx = px - x;
  const dy = py - y;
  return { t, x, y, d2: dx * dx + dy * dy };
}

/** Whether point P lies inside the polygon given as a flat [x0, y0, x1, y1, ...] list. */
export function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i];
    const yi = poly[i + 1];
    const xj = poly[j];
    const yj = poly[j + 1];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function angleOf(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

/** Snap a value to the nearest multiple of step. */
export function snap(v, step) {
  return Math.round(v / step) * step;
}
