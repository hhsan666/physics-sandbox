// Joints between particles, solved with extended position-based dynamics (XPBD). A DistanceJoint
// is a beam, a road plank, a rope or a rubber band; its compliance comes from the material's axial
// stiffness, and the Lagrange multiplier it accumulates each substep is the force it carries, which
// the fracture monitor reads as stress.

let nextJointId = 1;

export class DistanceJoint {
  constructor(a, b, material, options = {}) {
    this.id = options.id ?? nextJointId++;
    this.a = a;
    this.b = b;
    this.material = material;
    this.rest = options.rest ?? Math.hypot(b.x - a.x, b.y - a.y);
    const ea = options.ea ?? material.ea;
    this.ea = ea;
    this.compliance = this.rest / ea; // metres per newton
    this.piston = null; // {base, stroke, rate, extended} for a steam piston
    const k = options.strength ?? 1;
    this.tensionLimit = material.tension * k;
    this.compressionLimit = (material.rope ? Infinity : material.compression) * k;
    this.rope = material.rope;
    this.surface = options.surface ?? material.surface;
    this.breakable = options.breakable ?? true;
    this.body = options.body ?? 0;
    this.memberId = options.memberId ?? null; // blueprint member this joint came from
    this.stub = options.stub ?? false; // half of a snapped member
    this.thrust = options.thrust ?? 0; // newtons pushed toward b while fuel lasts
    this.fuel = options.fuel ?? 0;
    this.lambda = 0;
    this.force = 0; // + tension, - compression (N), averaged over the last step
    this.forceSum = 0;
    this.samples = 0;
    this.stress = 0; // smoothed |force| / limit
    this.peakStress = 0;
    this.overload = 0; // seconds spent above the limit
    this.broken = false;
    this.slack = false;
    this.damping = options.damping ?? (material.rope ? 6 : 2.5);
    this.halfThickness = options.halfThickness ?? 0.11; // contact skin when this joint is a surface
  }

  length() {
    return Math.hypot(this.b.x - this.a.x, this.b.y - this.a.y);
  }

  strain() {
    return (this.length() - this.rest) / this.rest;
  }

  midX() {
    return (this.a.x + this.b.x) * 0.5;
  }

  midY() {
    return (this.a.y + this.b.y) * 0.5;
  }
}

/** One XPBD iteration of a distance joint for a substep of length h (h2 = h * h). */
export function solveDistanceJoint(j, h2) {
  const a = j.a;
  const b = j.b;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1e-9) return;
  const c = len - j.rest;
  if (j.rope && c <= 0) {
    j.slack = true;
    return;
  }
  j.slack = false;
  const w = a.invMass + b.invMass;
  if (w === 0) return;
  const alpha = j.compliance / h2;
  const dLambda = (-c - alpha * j.lambda) / (w + alpha);
  j.lambda += dLambda;
  const nx = dx / len;
  const ny = dy / len;
  a.x += nx * dLambda * a.invMass;
  a.y += ny * dLambda * a.invMass;
  b.x -= nx * dLambda * b.invMass;
  b.y -= ny * dLambda * b.invMass;
}

/** Record the force the joint carried this substep: tension is positive. */
export function sampleJointForce(j, h2) {
  const f = -j.lambda / h2;
  j.forceSum += f;
  j.samples++;
  j.lambda = 0;
}

/** Damp the relative velocity of the two ends along the joint axis (velocity pass). */
export function dampJoint(j, h) {
  if (j.slack) return;
  const a = j.a;
  const b = j.b;
  const w = a.invMass + b.invMass;
  if (w === 0) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len;
  const ny = dy / len;
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  const k = Math.min(1, j.damping * h);
  const dv = (rel * k) / w;
  a.vx += nx * dv * a.invMass;
  a.vy += ny * dv * a.invMass;
  b.vx -= nx * dv * b.invMass;
  b.vy -= ny * dv * b.invMass;
}

/** Close a step: average the substep forces into j.force. */
export function settleJointForce(j) {
  j.force = j.samples > 0 ? j.forceSum / j.samples : 0;
  j.forceSum = 0;
  j.samples = 0;
}
