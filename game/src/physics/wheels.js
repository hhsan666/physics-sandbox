// Rolling wheels. A wheel is a hub particle with a radius, a spin and a moment of inertia. The
// motor turns the spin; at each contact a friction impulse (capped by mu times the normal impulse)
// trades the slip between rim and surface for forward motion, and pushes back on a road plank's
// two end nodes so a loaded bridge feels the drive.

/** Motor torque toward the wheel's target spin, plus a little bearing drag. */
export function driveWheelMotors(particles, h) {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const w = p.wheel;
    if (!w || !p.alive) continue;
    if (w.motorOn && w.torque > 0) {
      const gap = w.targetSpin - w.spin;
      const step = (w.torque / w.inertia) * h;
      w.spin += Math.abs(gap) <= step ? gap : Math.sign(gap) * step;
    }
    w.spin *= 1 - 0.08 * h;
    w.grounded = false;
  }
}

/** Velocity pass over this substep's wheel contacts: rolling friction impulses. */
export function resolveRollingContacts(contacts, h) {
  for (let i = 0; i < contacts.count; i++) {
    const c = contacts.items[i];
    const p = c.p;
    const w = p.wheel;
    if (!w) continue;
    w.grounded = true;
    const tx = -c.ny; // tangent: z cross n
    const ty = c.nx;
    let svx = 0;
    let svy = 0;
    let wa = 0;
    let wb = 0;
    const j = c.joint;
    const t = c.t;
    if (j) {
      svx = j.a.vx * (1 - t) + j.b.vx * t;
      svy = j.a.vy * (1 - t) + j.b.vy * t;
      wa = j.a.invMass * (1 - t);
      wb = j.b.invMass * t;
    }
    const r = w.radius;
    // Normal force this substep (impulse over time), summed for the step's average wheel load.
    w.loadSum += c.lambda / (h * h);
    const slip = (p.vx - svx) * tx + (p.vy - svy) * ty + w.spin * r;
    const k = p.invMass + (r * r) / w.inertia + wa * (1 - t) + wb * t;
    if (k === 0) continue;
    let impulse = -slip / k;
    const normalImpulse = c.lambda / h;
    const cap = (p.friction ?? 1) * normalImpulse;
    if (impulse > cap) impulse = cap;
    else if (impulse < -cap) impulse = -cap;
    p.vx += impulse * p.invMass * tx;
    p.vy += impulse * p.invMass * ty;
    w.spin += (r * impulse) / w.inertia;
    if (j) {
      j.a.vx -= impulse * wa * tx;
      j.a.vy -= impulse * wa * ty;
      j.b.vx -= impulse * wb * tx;
      j.b.vy -= impulse * wb * ty;
    }
  }
}

/** Turn each wheel by its spin, for drawing spokes, and settle its load over the step's substeps. */
export function advanceWheelAngles(particles, dt, substeps = 1) {
  for (let i = 0; i < particles.length; i++) {
    const w = particles[i].wheel;
    if (!w) continue;
    w.angle -= w.spin * dt;
    w.load += (w.loadSum / substeps - w.load) * 0.25;
    w.loadSum = 0;
  }
}
