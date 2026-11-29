// External forces: gravity, balloon lift, air drag, thrusters burning fuel and the gusting gale
// that sweeps the Driftmark islands. Gusts are a seeded sum of slow waves, so the same contract
// always blows the same way.

import { SeededRandom } from '../core/rng.js';

/** Horizontal wind that rises and falls in gusts; force per particle scales with its exposure. */
export class GustField {
  constructor(seed, strength = 0, direction = 1) {
    const rng = new SeededRandom(seed);
    this.strength = strength; // newtons on a fully exposed node at full gust
    this.direction = direction;
    this.waves = [];
    for (let i = 0; i < 4; i++) {
      this.waves.push({ freq: rng.range(0.08, 0.55) * (i + 1), phase: rng.range(0, Math.PI * 2), amp: rng.range(0.4, 1) / (i + 1) });
    }
  }

  /** Gust factor in [0, 1] at time t. */
  factorAt(t) {
    if (this.strength === 0) return 0;
    let s = 0;
    let norm = 0;
    for (const w of this.waves) {
      s += Math.sin(t * w.freq * Math.PI * 2 + w.phase) * w.amp;
      norm += w.amp;
    }
    return Math.max(0, Math.min(1, 0.45 + 0.55 * (s / norm)));
  }

  forceAt(t, y) {
    const lift = Math.max(0, Math.min(1.6, 0.6 + y * 0.08));
    return this.direction * this.strength * this.factorAt(t) * lift;
  }
}

/** Thinner air: a balloon's lift fades from full at 7 m up to nothing at 13 m. */
export function liftFalloff(y) {
  return Math.max(0, Math.min(1, (13 - y) / 6));
}

/** Integrate gravity, lift, wind, accumulated forces and drag into each particle's velocity. */
export function integrateForces(world, h) {
  const g = world.gravity;
  const gust = world.wind;
  const t = world.time;
  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (p.invMass === 0 || !p.alive) continue;
    let fx = p.fx;
    let fy = p.fy + (p.lift > 0 ? p.lift * liftFalloff(p.y) : 0);
    if (gust && gust.strength > 0) fx += gust.forceAt(t, p.y) * (p.kind === 'balloon' ? 3 : 1);
    if (p.airDrag > 0) {
      // Bluff bodies (balloons) feel drag as a force, not a per-kilogram fade.
      fx -= p.airDrag * p.vx;
      fy -= p.airDrag * p.vy;
    }
    p.vx += fx * p.invMass * h;
    p.vy += (fy * p.invMass - g) * h;
    const drag = 1 - Math.min(0.5, p.drag * h);
    p.vx *= drag;
    p.vy *= drag;
  }
}

/** Thrusters push their two nodes toward b while fuel lasts. */
export function applyThrusters(joints, dt) {
  let burning = 0;
  for (let i = 0; i < joints.length; i++) {
    const j = joints[i];
    if (j.thrust <= 0 || j.broken || j.fuel <= 0) continue;
    j.fuel = Math.max(0, j.fuel - dt);
    const dx = j.b.x - j.a.x;
    const dy = j.b.y - j.a.y;
    const len = Math.hypot(dx, dy) || 1;
    const f = j.thrust * 0.5;
    j.a.fx += (dx / len) * f;
    j.a.fy += (dy / len) * f;
    j.b.fx += (dx / len) * f;
    j.b.fy += (dy / len) * f;
    burning++;
  }
  return burning;
}

export function clearForces(particles) {
  for (let i = 0; i < particles.length; i++) {
    particles[i].fx = 0;
    particles[i].fy = 0;
  }
}
