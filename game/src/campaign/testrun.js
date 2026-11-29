// One test of a design: steps the rig at the fixed rate, lets the structure settle before the
// client's vehicle drives, tracks progress, cargo, stress, sway and every snap on a timeline, and
// decides when the run is won or lost. The results screen and the graph read its summary.

import { STEP_SECONDS } from '../physics/world.js';
import { memberCondition } from '../physics/fracture.js';
import { centroid, setThrottle } from '../parts/vehicles.js';
import { detonate, setPistons } from '../physics/actuators.js';
import { CrisisDirector } from './crisis.js';

const SETTLE_SECONDS = 0.9;
const SAMPLE_EVERY = 0.1;

export class TestRun {
  constructor(rig, hooks = {}) {
    this.rig = rig;
    this.world = rig.world;
    this.contract = rig.contract;
    this.hooks = hooks;
    this.time = 0;
    this.state = 'settling'; // settling, running, won, lost
    this.endTimer = 0;
    this.finished = false;
    this.outcome = null;
    this.timeline = [];
    this.trail = [];
    this.path = [];
    this.crateTrails = new Map();
    this.nextSample = 0;
    this.peakStress = 0;
    this.maxSway = 0;
    this.holdTime = 0;
    this.maxDistance = 0;
    this.cratesLost = 0;
    this.lostCrates = new Set();
    this.airborne = 0;
    this.airborneShown = false;
    this.notes = [];
    this.speedScale = 1;
    this.crisis = new CrisisDirector(this);
    this.callouts = [];
    this.world.fracture.onBreak((event) => this.onSnap(event));
    const lamp = rig.mounts.lamp;
    this.lampStart = lamp ? { x: lamp.x, y: lamp.y } : null;
  }

  onSnap(event) {
    this.hooks.onSnap?.(event);
    if (event.chain >= 2) this.callout(`CHAIN SNAP ×${event.chain}!`, 'chain');
    else if (!event.stub) this.callout('SNAP!', 'snap');
  }

  callout(text, kind) {
    this.callouts.push({ text, kind, time: this.time });
    this.hooks.onCallout?.(text, kind);
  }

  /** Charges go off when their fuse, counted from the start of the run, burns down. */
  lightFuses() {
    if (this.state !== 'running' && this.state !== 'won' && this.state !== 'lost') return;
    for (const c of this.rig.charges) {
      if (c.done || !c.node.alive || this.time < SETTLE_SECONDS + c.fuse) continue;
      c.done = true;
      const blast = detonate(this.world, c.node.x, c.node.y, c.spec);
      this.callout(this.rig.charges.filter((k) => k.done).length > 1 ? `BOOM ×${this.rig.charges.filter((k) => k.done).length}!` : 'BOOM!', 'blast');
      this.hooks.onBlast?.(blast);
    }
  }

  /** The X key: send every steam piston out, or bring them back in. */
  togglePistons() {
    this.pistonsOut = !this.pistonsOut;
    const n = setPistons(this.world.joints, this.pistonsOut);
    if (n > 0) this.callout(this.pistonsOut ? 'PISTONS OUT!' : 'PISTONS IN', 'air');
    return n;
  }

  /** Height of the tallest standing piece of a condemned building, for a demolition. */
  oldHeight() {
    let top = -Infinity;
    for (const p of this.world.particles) if (p.alive && p.tag === 'old' && p.y > top) top = p.y;
    return top === -Infinity ? 0 : top;
  }

  /** Step the simulation by one fixed step. */
  step() {
    if (this.finished) return;
    const dt = STEP_SECONDS;
    const rig = this.rig;
    if (this.state === 'settling' && this.time >= SETTLE_SECONDS) {
      this.state = 'running';
      if (rig.vehicle) setThrottle(rig.vehicle, true, this.speedScale);
      for (const w of rig.wheels) w.wheel.motorOn = true;
      this.hooks.onStart?.();
    }
    this.lightFuses();
    const peak = this.world.step(dt);
    this.time += dt;
    if (peak > this.peakStress && this.state !== 'settling') this.peakStress = peak;
    this.track(dt);
    if (this.state === 'running') this.crisis.watch(dt);
    if (this.time >= this.nextSample) {
      this.sample();
      this.nextSample += SAMPLE_EVERY;
    }
    if (this.state === 'won' || this.state === 'lost') {
      this.endTimer += dt;
      if (this.endTimer >= (this.state === 'won' ? 1.6 : 2.6)) this.finish();
    }
  }

  track(dt) {
    const c = this.contract;
    const rig = this.rig;
    if (rig.vehicle) {
      const v = rig.vehicle;
      const alive = v.chassis.filter((p) => p.alive);
      const center = alive.length ? centroid(alive) : { x: this.trail.at(-1)?.x ?? 0, y: -50 };
      this.vehicleCenter = center;
      this.maxDistance = Math.max(this.maxDistance, center.x - c.vehicle.x);
      if (this.trail.length === 0 || this.time - this.trail.at(-1).t > 0.05) this.trail.push({ x: center.x, y: center.y, t: this.time });
      if (this.trail.length > 160) this.trail.shift();
      this.recordPath(center);
      const grounded = v.wheels.some((w) => w.alive && w.wheel.grounded);
      this.airborne = grounded ? 0 : this.airborne + dt;
      if (this.airborne > 0.35 && !this.airborneShown && this.state === 'running' && center.y > -30) {
        this.airborneShown = true;
        this.callout('AIRBORNE!', 'air');
      }
      v.crates.forEach((crate, i) => {
        const cc = centroid(crate.corners.filter((p) => p.alive).length ? crate.corners.filter((p) => p.alive) : crate.corners);
        let tr = this.crateTrails.get(i);
        if (!tr) this.crateTrails.set(i, (tr = []));
        if (tr.length === 0 || this.time - tr.at(-1).t > 0.05) tr.push({ x: cc.x, y: cc.y, t: this.time });
        if (tr.length > 60) tr.shift();
        if (!this.lostCrates.has(i) && (cc.y < -3.5 || !crate.corners[0].alive)) {
          this.lostCrates.add(i);
          this.cratesLost++;
          if (this.state === 'running') this.callout('CRATE OVERBOARD!', 'lost');
        }
      });
      if (this.state === 'running') {
        if (center.x >= c.goalX && center.y > -2) this.win('delivered');
        else if (center.y < -6) this.lose('fell');
        else if (this.time > 45) this.lose('stuck');
      }
    }
    if (c.kind === 'tower' && rig.mounts.lamp) {
      const lamp = rig.mounts.lamp;
      if (this.state === 'running') {
        const sway = Math.abs(lamp.x - this.lampStart.x);
        this.maxSway = Math.max(this.maxSway, sway);
        if (lamp.y >= c.minHeight && lamp.alive) {
          this.holdTime += dt;
          if (this.holdTime >= c.holdSeconds) this.win('held');
        } else this.lose('toppled');
      }
    }
    if (c.kind === 'demolition') {
      const h = this.oldHeight();
      this.towerHeight = h;
      const olds = this.world.particles.filter((p) => p.alive && p.tag === 'old');
      const mid = olds.length ? centroid(olds) : { x: this.oldStartX ?? 0, y: 0 };
      if (this.oldStartX === undefined) this.oldStartX = mid.x;
      this.vehicleCenter = { x: mid.x, y: h };
      this.recordPath({ x: mid.x, y: h });
      if (this.state === 'running') {
        this.downTime = h < c.targetHeight ? (this.downTime ?? 0) + dt : 0;
        if (this.downTime > 0.5) this.win('demolished');
        else if (this.time > 12) this.lose('still standing');
      }
    }
    if (c.kind === 'flight' && rig.mounts.pod.length) {
      const pod = centroid(rig.mounts.pod);
      this.vehicleCenter = pod;
      this.maxDistance = Math.max(this.maxDistance, pod.x - c.mounts[0].x);
      if (this.trail.length === 0 || this.time - this.trail.at(-1).t > 0.05) this.trail.push({ x: pod.x, y: pod.y, t: this.time });
      if (this.trail.length > 240) this.trail.shift();
      this.recordPath(pod);
      if (this.state === 'running') {
        if (pod.x >= c.goalX && pod.y > -3) this.win('landed');
        else if (pod.y < -8) this.lose('fell');
        else if (pod.y > 26 || pod.x > c.goalX + 30) this.lose('drifted off');
        else if (this.time > 30) this.lose('stuck');
      }
    }
  }

  /** The whole route of the payload, every 0.1 s, kept for the next attempt's ghost trail. */
  recordPath(p) {
    if (p.y < -30) return;
    if (this.path.length === 0 || this.time - this.path.at(-1).t >= 0.1) this.path.push({ x: p.x, y: p.y, t: this.time });
    if (this.path.length > 600) this.path.shift();
  }

  win(reason) {
    if (this.state !== 'running') return;
    this.state = 'won';
    this.outcome = reason;
    if (this.rig.vehicle) setThrottle(this.rig.vehicle, false);
    const shout = { held: 'LAMP HELD!', landed: 'TOUCHDOWN!', demolished: 'DEMOLISHED!' };
    this.callout(shout[reason] ?? 'DELIVERED!', 'win');
    this.hooks.onWin?.(reason);
  }

  lose(reason) {
    if (this.state !== 'running') return;
    this.state = 'lost';
    this.outcome = reason;
    this.hooks.onLose?.(reason);
  }

  finish() {
    this.finished = true;
    this.hooks.onFinish?.(this.summary());
  }

  sample() {
    let load = 0;
    for (const j of this.rig.memberList) if (!j.broken) load += Math.abs(j.force);
    const peakNow = this.currentPeak();
    this.timeline.push({
      t: this.time, peak: peakNow, load: load / 1000,
      x: this.vehicleCenter?.x ?? 0, y: this.vehicleCenter?.y ?? 0,
      lamp: this.rig.mounts.lamp ? this.rig.mounts.lamp.y : null,
    });
  }

  currentPeak() {
    let peak = 0;
    for (const j of this.rig.memberList) if (!j.broken && j.stress > peak) peak = j.stress;
    return peak;
  }

  /**
   * The payload's state machine as the HUD lists it: every state it can be in, and the one it is in
   * now. A crossing vehicle waits, rolls, tips, flies, falls, arrives or is lost; the lamp settles,
   * holds, sways, leans, is held or topples; the probe sits on its pad, climbs, cruises, descends,
   * arrives or is lost.
   */
  stateMachine() {
    const c = this.contract;
    const done = this.state === 'won' ? 'won' : this.state === 'lost' ? 'lost' : null;
    if (c.kind === 'tower') {
      const states = ['SETTLING', 'HOLDING', 'SWAYING', 'LEANING', 'HELD', 'TOPPLED'];
      let current = 'SETTLING';
      if (done) current = done === 'won' ? 'HELD' : 'TOPPLED';
      else if (this.state === 'running') {
        const lamp = this.rig.mounts.lamp;
        const sway = lamp ? Math.abs(lamp.x - this.lampStart.x) : 0;
        current = sway > 0.6 ? 'LEANING' : sway > 0.2 ? 'SWAYING' : 'HOLDING';
      }
      return { label: c.mountStyle === 'bell' ? 'BELL' : 'LAMP', states, current };
    }
    if (c.kind === 'demolition') {
      const states = ['STANDING', 'FUSE LIT', 'BLAST', 'TOPPLING', 'DOWN', 'STILL UP'];
      let current = 'STANDING';
      const fired = this.rig.charges.filter((k) => k.done).length;
      const lastBlast = this.world.blasts.at(-1);
      if (done) current = done === 'won' ? 'DOWN' : 'STILL UP';
      else if (this.state === 'running') {
        if (lastBlast && this.world.time - lastBlast.time < 0.35) current = 'BLAST';
        else if (fired > 0) current = 'TOPPLING';
        else current = 'FUSE LIT';
      }
      return { label: 'OLD MILL', states, current };
    }
    if (c.kind === 'flight') {
      const states = ['ON PAD', 'CLIMBING', 'CRUISING', 'DESCENDING', 'ARRIVED', 'LOST'];
      let current = 'ON PAD';
      if (done) current = done === 'won' ? 'ARRIVED' : 'LOST';
      else if (this.state === 'running') {
        const vy = (this.rig.mounts.pod[0].vy + this.rig.mounts.pod[1].vy) / 2;
        current = vy > 0.6 ? 'CLIMBING' : vy < -0.6 ? 'DESCENDING' : 'CRUISING';
      }
      return { label: 'PROBE', states, current };
    }
    const states = ['WAITING', 'ROLLING', 'TIPPING', 'AIRBORNE', 'FALLING', 'ARRIVED', 'LOST'];
    let current = 'WAITING';
    const v = this.rig.vehicle;
    if (done) current = done === 'won' ? 'ARRIVED' : this.outcome === 'fell' ? 'FALLING' : 'LOST';
    else if (this.state === 'running' && v) {
      const [bl, br] = v.chassis;
      const tilt = Math.abs((Math.atan2(br.y - bl.y, br.x - bl.x) * 180) / Math.PI);
      const vy = (bl.vy + br.vy) / 2;
      if (this.airborne > 0.2) current = vy < -3 && (this.vehicleCenter?.y ?? 0) < -0.5 ? 'FALLING' : 'AIRBORNE';
      else current = tilt > 12 ? 'TIPPING' : 'ROLLING';
    }
    return { label: v ? v.spec.name.toUpperCase() : 'VEHICLE', states, current };
  }

  /** The member under the most stress right now. */
  hottestMember() {
    let best = null;
    for (const j of this.rig.memberList) if (!j.broken && (!best || j.stress > best.stress)) best = j;
    return best;
  }

  census() {
    const counts = { intact: 0, strained: 0, cracked: 0, snapped: 0 };
    for (const j of this.rig.memberList) counts[memberCondition(j)]++;
    return counts;
  }

  /** Crates that reached the far side (on the vehicle or on the ground there). */
  cratesDelivered() {
    const v = this.rig.vehicle;
    if (!v) return 0;
    let n = 0;
    v.crates.forEach((crate, i) => {
      if (this.lostCrates.has(i)) return;
      const cc = centroid(crate.corners);
      if (cc.x >= this.contract.goalX - v.spec.length && cc.y > -2) n++;
    });
    return n;
  }

  summary() {
    const breaks = this.world.fracture.events.filter((e) => !e.stub);
    return {
      contract: this.contract,
      won: this.state === 'won',
      outcome: this.outcome,
      time: this.time,
      peakStress: this.peakStress,
      maxSway: this.maxSway,
      holdTime: this.holdTime,
      distance: this.maxDistance,
      crates: this.rig.vehicle ? this.rig.vehicle.crates.length : 0,
      delivered: this.cratesDelivered(),
      breaks,
      bestChain: this.world.fracture.bestChain,
      timeline: this.timeline,
      trail: this.trail,
      path: this.path,
      crisis: this.crisis.record(),
      census: this.census(),
      notes: this.notes,
      charges: this.rig.charges.length,
      towerHeight: this.towerHeight ?? null,
      fellAway: this.contract.kind === 'demolition' ? (this.vehicleCenter?.x ?? 0) - (this.oldStartX ?? 0) > 0.5 : null,
    };
  }
}
