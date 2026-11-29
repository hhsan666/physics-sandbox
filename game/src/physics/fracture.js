// Stress and fracture. After every step the monitor turns each joint's force into a stress ratio
// (force over the material's tension or compression limit), smooths it, grades the member
// (intact, strained, cracked, snapped) and breaks the ones held past their limit. A snapped beam
// splits into two stubs that stay bolted to their nodes and flail free; snaps that follow each
// other within 0.45 s build a chain reaction.

import { DistanceJoint } from './constraints.js';
import { Particle } from './particle.js';

export const CONDITION = Object.freeze({ INTACT: 'intact', STRAINED: 'strained', CRACKED: 'cracked', SNAPPED: 'snapped' });

export const STRESS_STRAINED = 0.5;
export const STRESS_CRACKED = 0.8;
const CHAIN_WINDOW = 0.45;

/** The grade a member's smoothed stress earns it. */
export function memberCondition(j) {
  if (j.broken) return CONDITION.SNAPPED;
  if (j.stress >= STRESS_CRACKED || j.overload > 0) return CONDITION.CRACKED;
  if (j.stress >= STRESS_STRAINED) return CONDITION.STRAINED;
  return CONDITION.INTACT;
}

export class FractureMonitor {
  constructor(world) {
    this.world = world;
    this.events = []; // {time, x, y, material, memberId, chain, force}
    this.chain = 0;
    this.bestChain = 0;
    this.lastBreakTime = -10;
    this.listeners = [];
    this.peakStress = 0;
    this.pending = [];
  }

  onBreak(fn) {
    this.listeners.push(fn);
  }

  /** Grade every joint after a step of dt seconds and break the overloaded ones. */
  update(dt) {
    const pending = this.pending;
    pending.length = 0;
    let peak = 0;
    for (const j of this.world.joints) {
      if (j.broken) continue;
      // A stub keeps the stress it snapped at: the broken halves stay red as a record of the failure.
      if (j.stub) continue;
      const f = j.force;
      const limit = f >= 0 ? j.tensionLimit : j.compressionLimit;
      const ratio = limit === Infinity ? 0 : Math.abs(f) / limit;
      // Readings past twice the limit (a blast-weakened member) are shown as 200%.
      j.stress += (Math.min(2, ratio) - j.stress) * 0.3;
      if (!j.stub && j.breakable) {
        if (j.stress > j.peakStress) j.peakStress = j.stress;
        if (j.stress > peak) peak = j.stress;
      }
      if (!j.breakable) continue;
      if (ratio > 1) j.overload += dt;
      else j.overload = Math.max(0, j.overload - dt * 0.5);
      // Stretched past its limit it tears; a rope pushed together only goes slack, it never snaps.
      const strain = j.strain();
      const strained = (j.rope ? strain : Math.abs(strain)) > j.material.maxStrain;
      if (j.stress > 1 || ratio > 1.7 || j.overload > 0.07 || strained) pending.push(j);
    }
    this.peakStress = Math.max(this.peakStress, peak);
    for (const j of pending) this.snap(j);
    return peak;
  }

  /** Break a joint: record the event, keep the chain count and split a beam into two stubs. */
  snap(j) {
    if (j.broken) return;
    const world = this.world;
    const t = world.time;
    this.chain = t - this.lastBreakTime <= CHAIN_WINDOW ? this.chain + 1 : 1;
    this.lastBreakTime = t;
    this.bestChain = Math.max(this.bestChain, this.chain);
    const event = {
      time: t, x: j.midX(), y: j.midY(), material: j.material.id, memberId: j.memberId,
      chain: this.chain, force: j.force, stub: j.stub,
    };
    world.removeJoint(j);
    if (j.material.splits && !j.stub && j.rest > 0.5) splitIntoStubs(world, j);
    this.events.push(event);
    for (const fn of this.listeners) fn(event, j);
  }

  /** Count members by condition (stubs are pieces of snapped members and are not counted). */
  census(memberJoints) {
    const counts = { intact: 0, strained: 0, cracked: 0, snapped: 0 };
    for (const j of memberJoints) counts[memberCondition(j)]++;
    return counts;
  }
}

/** Replace a snapped joint by two half-length stubs hanging from its ends. */
export function splitIntoStubs(world, j) {
  const a = j.a;
  const b = j.b;
  const memberMass = j.material.density * j.rest;
  const share = memberMass * 0.25;
  const pieces = [];
  for (const [end, toward] of [[a, 0.47], [b, 0.53]]) {
    const x = a.x + (b.x - a.x) * toward;
    const y = a.y + (b.y - a.y) * toward;
    const tip = new Particle(world.nextParticleId++, x, y, share, 'node');
    tip.vx = a.vx + (b.vx - a.vx) * toward;
    tip.vy = a.vy + (b.vy - a.vy) * toward;
    tip.px = tip.x;
    tip.py = tip.y;
    tip.radius = 0.1;
    tip.body = j.body;
    tip.hitsSurfaces = false;
    tip.tag = 'stub';
    if (end.invMass > 0) end.addMass(-share);
    world.addParticle(tip);
    const stub = new DistanceJoint(end, tip, j.material, {
      stub: true, breakable: false, body: j.body, memberId: j.memberId, surface: j.surface,
      strength: j.tensionLimit / j.material.tension,
    });
    stub.stress = Math.max(0.95, Math.min(1, j.stress));
    world.addJoint(stub);
    pieces.push(stub);
  }
  return pieces;
}
