// Parts that act on their own: steam pistons change the rest length of their joint toward a
// target (extended or retracted) at a fixed rate, and blast charges, when their fuse runs out,
// throw everything near them outward and shatter the members closest to the blast.

/** Move every piston's rest length toward its commanded length; compliance follows the length. */
export function drivePistons(joints, dt) {
  for (let i = 0; i < joints.length; i++) {
    const j = joints[i];
    const p = j.piston;
    if (!p || j.broken) continue;
    const target = p.base * (1 + (p.extended ? p.stroke : 0));
    const gap = target - j.rest;
    if (gap === 0) continue;
    const step = p.rate * dt;
    j.rest += Math.abs(gap) <= step ? gap : Math.sign(gap) * step;
    j.compliance = j.rest / j.ea;
  }
}

/** Command every piston of the world out (true) or in (false). */
export function setPistons(joints, extended) {
  let n = 0;
  for (const j of joints) {
    if (!j.piston || j.broken) continue;
    j.piston.extended = extended;
    n++;
  }
  return n;
}

/**
 * Detonate a charge at (x, y): an outward impulse on every particle within `radius`, falling off
 * with distance; members within `shatter` metres break at once, and those within `weaken` metres
 * keep a tenth of their strength. Returns the blast record for effects and the run's log.
 */
export function detonate(world, x, y, spec) {
  let thrown = 0;
  for (const p of world.particles) {
    if (!p.alive || p.invMass === 0) continue;
    const dx = p.x - x;
    const dy = p.y - y;
    const d = Math.hypot(dx, dy);
    if (d > spec.radius) continue;
    const fall = (1 - d / spec.radius) ** 2;
    const nx = d > 1e-6 ? dx / d : 0;
    const ny = d > 1e-6 ? dy / d : 1;
    const dv = Math.min(24, (spec.impulse * fall) / Math.max(2, p.mass));
    p.vx += nx * dv;
    p.vy += ny * dv + dv * 0.25;
    thrown++;
  }
  const shattered = [];
  for (const j of [...world.joints]) {
    if (j.broken || !j.breakable || j.stub) continue;
    const d = Math.hypot(j.midX() - x, j.midY() - y);
    if (d <= spec.shatter) shattered.push(j);
    else if (d <= spec.weaken) {
      j.tensionLimit *= 0.1;
      j.compressionLimit *= 0.1;
      j.scorched = true;
    }
  }
  for (const j of shattered) world.fracture.snap(j);
  const blast = { x, y, time: world.time, thrown, shattered: shattered.length };
  world.blasts.push(blast);
  return blast;
}
