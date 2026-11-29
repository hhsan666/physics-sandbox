// The Crisis Call: the first time a member passes 90% stress during a test, time slows to a crawl
// and the player gets one emergency decision, each with a price and a collapse risk worked out
// from the stress, the sag and the distance still to go. The choice changes the simulation.

import { DistanceJoint } from '../physics/constraints.js';
import { MATERIALS } from '../parts/materials.js';
import { setThrottle } from '../parts/vehicles.js';

export const CRISIS_TRIGGER = 0.9;
const DECISION_SECONDS = 7;

export class CrisisDirector {
  constructor(run) {
    this.run = run;
    this.active = null;
    this.used = false;
    this.choice = null;
    this.spent = 0;
  }

  watch() {
    const kind = this.run.contract.kind;
    if (this.used || this.active || kind === 'flight' || kind === 'demolition') return;
    const hot = this.run.hottestMember();
    if (hot && hot.stress >= CRISIS_TRIGGER) this.open(hot);
  }

  open(member) {
    const run = this.run;
    const c = run.contract;
    const sag = Math.abs(Math.atan2(member.b.y - member.a.y, member.b.x - member.a.x) * 180 / Math.PI);
    const tilt = Math.round(Math.min(sag, 180 - sag));
    let remaining = 0;
    if (c.kind === 'crossing' && run.vehicleCenter) remaining = Math.max(0, c.goalX - run.vehicleCenter.x);
    if (c.kind === 'tower') remaining = Math.max(0, c.holdSeconds - run.holdTime);
    const s = member.stress;
    const risk = (base) => Math.round(Math.max(4, Math.min(96, base + (s - CRISIS_TRIGGER) * 160 + remaining * 1.6)));
    const options = [{ key: '1', id: 'brace', label: 'Clamp 3 steel braces', price: 40, risk: risk(6), tag: 'SAFE' }];
    if (c.kind === 'crossing') {
      options.push({ key: '2', id: 'dump', label: 'Dump the rear crate', price: 0, risk: risk(30), tag: 'RISKY' });
      options.push({ key: '3', id: 'throttle', label: 'Full throttle!', price: 0, risk: risk(52), tag: 'GAMBLE' });
    } else {
      options.push({ key: '2', id: 'guy', label: 'Tie a guy rope', price: 25, risk: risk(28), tag: 'RISKY' });
      options.push({ key: '3', id: 'ride', label: 'Ride out the gust', price: 0, risk: risk(55), tag: 'GAMBLE' });
    }
    this.active = {
      member, options, opened: run.time, waited: 0, stress: s, tilt,
      headline: `${member.material.short} member at ${Math.round(s * 100)}% stress, tilted ${tilt}°`,
    };
    run.hooks.onCrisis?.(this.active);
  }

  /** Real (unscaled) seconds pass while the player decides; the clock runs out on a default. */
  wait(realDt) {
    if (!this.active) return;
    this.active.waited += realDt;
    if (this.active.waited >= DECISION_SECONDS) this.choose(this.run.contract.kind === 'crossing' ? 'throttle' : 'ride', true);
  }

  timeLeft() {
    return this.active ? Math.max(0, DECISION_SECONDS - this.active.waited) : 0;
  }

  choose(id, timedOut = false) {
    const a = this.active;
    if (!a) return;
    const option = a.options.find((o) => o.id === id) ?? a.options[a.options.length - 1];
    const run = this.run;
    const world = run.world;
    if (option.id === 'brace') {
      // Clamp braces onto the three hottest members still standing when the call is made: the one
      // that raised the alarm may already have snapped in the slow seconds before the decision.
      const hot = run.rig.memberList.filter((j) => !j.broken && !j.braced).sort((p, q) => q.stress - p.stress).slice(0, 3);
      for (const j of hot) {
        j.tensionLimit *= 1.8;
        j.compressionLimit *= 1.8;
        j.braced = true;
      }
    } else if (option.id === 'dump' && run.rig.vehicle) {
      const crates = run.rig.vehicle.crates.filter((_, i) => !run.lostCrates.has(i));
      crates.sort((p, q) => p.corners[0].x - q.corners[0].x);
      const rear = crates[0];
      if (rear) for (const p of rear.corners) { p.vx -= 3.2; p.vy += 3.4; }
    } else if (option.id === 'throttle' && run.rig.vehicle) {
      run.speedScale = 1.7;
      setThrottle(run.rig.vehicle, true, 1.7);
    } else if (option.id === 'guy' && run.rig.mounts.lamp) {
      const lamp = run.rig.mounts.lamp;
      let best = null;
      for (const p of world.particles) {
        if (p.tag !== 'anchor') continue;
        const d = Math.hypot(p.x - lamp.x, p.y - lamp.y);
        if (!best || d < best.d) best = { p, d };
      }
      if (best) world.addJoint(new DistanceJoint(lamp, best.p, MATERIALS.rope, { body: 0, rest: best.d * 0.995 }));
    }
    this.spent += option.price;
    this.choice = { id: option.id, label: option.label, risk: option.risk, price: option.price, time: run.time, timedOut, stress: a.stress };
    this.used = true;
    this.active = null;
    run.notes.push(`Crisis call at ${run.time.toFixed(1)} s: ${option.label}${timedOut ? ' (timed out)' : ''}`);
    run.hooks.onCrisisResolved?.(this.choice);
  }

  record() {
    return this.choice ? { ...this.choice } : null;
  }
}
