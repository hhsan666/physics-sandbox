// The simulation: a fixed 60 Hz step split into 10 substeps (600 Hz). Each substep integrates
// forces, solves every joint once (XPBD), resolves contacts with rock and moving surfaces, derives
// velocities from the corrected positions and runs the rolling and damping passes. After the step
// the fracture monitor grades and breaks members.

import { DistanceJoint, dampJoint, sampleJointForce, settleJointForce, solveDistanceJoint } from './constraints.js';
import { ContactBuffer, SpatialGrid, TerrainShape, collideParticleSurface, collideParticleTerrain } from './collision.js';
import { FractureMonitor } from './fracture.js';
import { applyThrusters, clearForces, integrateForces } from './forces.js';
import { drivePistons } from './actuators.js';
import { Particle } from './particle.js';
import { advanceWheelAngles, driveWheelMotors, resolveRollingContacts } from './wheels.js';

export const STEP_SECONDS = 1 / 60;
export const SUBSTEPS = 10;
export const SIM_HZ = Math.round(SUBSTEPS / STEP_SECONDS);
const MAX_SPEED = 45;

export class PhysicsWorld {
  constructor(options = {}) {
    this.gravity = options.gravity ?? 9.81;
    this.substeps = options.substeps ?? SUBSTEPS;
    this.particles = [];
    this.joints = [];
    this.surfaces = [];
    this.terrain = [];
    this.grid = new SpatialGrid(2);
    this.contacts = new ContactBuffer();
    this.fracture = new FractureMonitor(this);
    this.wind = null;
    this.time = 0;
    this.steps = 0;
    this.nextParticleId = 1;
    this.killFloor = options.killFloor ?? -40;
    this.thrustersBurning = 0;
    this.blasts = [];
  }

  addTerrain(points, style) {
    const shape = new TerrainShape(points, style);
    this.terrain.push(shape);
    for (const e of shape.edges) this.grid.insertEdge(e);
    return shape;
  }

  createParticle(x, y, mass, kind) {
    const p = new Particle(this.nextParticleId++, x, y, mass, kind);
    this.particles.push(p);
    return p;
  }

  addParticle(p) {
    this.particles.push(p);
    return p;
  }

  connect(a, b, material, options) {
    return this.addJoint(new DistanceJoint(a, b, material, options));
  }

  addJoint(j) {
    this.joints.push(j);
    if (j.surface) this.surfaces.push(j);
    return j;
  }

  removeJoint(j) {
    j.broken = true;
    const i = this.joints.indexOf(j);
    if (i >= 0) this.joints.splice(i, 1);
    const s = this.surfaces.indexOf(j);
    if (s >= 0) this.surfaces.splice(s, 1);
  }

  /** Advance one fixed step of STEP_SECONDS. */
  step(dt = STEP_SECONDS) {
    const n = this.substeps;
    const h = dt / n;
    const h2 = h * h;
    const particles = this.particles;
    const joints = this.joints;
    this.thrustersBurning = applyThrusters(joints, dt);
    drivePistons(joints, dt);
    for (let s = 0; s < n; s++) {
      integrateForces(this, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.px = p.x;
        p.py = p.y;
        if (p.invMass === 0 || !p.alive) continue;
        p.x += p.vx * h;
        p.y += p.vy * h;
        p.contactCount = 0;
      }
      driveWheelMotors(particles, h);
      for (let i = 0; i < joints.length; i++) solveDistanceJoint(joints[i], h2);
      this.solveContacts();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.invMass === 0 || !p.alive) continue;
        p.vx = (p.x - p.px) / h;
        p.vy = (p.y - p.py) / h;
        // A deep correction would turn into an absurd velocity: cap it so debris stays believable.
        const v2 = p.vx * p.vx + p.vy * p.vy;
        if (v2 > MAX_SPEED * MAX_SPEED) {
          const k = MAX_SPEED / Math.sqrt(v2);
          p.vx *= k;
          p.vy *= k;
        }
      }
      resolveRollingContacts(this.contacts, h);
      for (let i = 0; i < joints.length; i++) {
        dampJoint(joints[i], h);
        sampleJointForce(joints[i], h2);
      }
      this.time += h;
    }
    for (let i = 0; i < joints.length; i++) settleJointForce(joints[i]);
    clearForces(particles);
    advanceWheelAngles(particles, dt, n);
    this.cullFallen();
    this.steps++;
    return this.fracture.update(dt);
  }

  solveContacts() {
    const contacts = this.contacts;
    contacts.clear();
    const particles = this.particles;
    const surfaces = this.surfaces;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!p.collides || p.invMass === 0 || !p.alive) continue;
      collideParticleTerrain(p, this.grid, contacts);
      if (!p.hitsSurfaces) continue;
      for (let k = 0; k < surfaces.length; k++) collideParticleSurface(p, surfaces[k], contacts);
    }
  }

  /**
   * Particles that fell through the cloud sea leave the simulation, and so do the joints that held
   * them: a lost particle must never turn into an anchor for what still hangs from it.
   */
  cullFallen() {
    let lost = 0;
    for (const p of this.particles) {
      if (p.alive && p.y < this.killFloor) {
        p.alive = false;
        lost++;
      }
    }
    if (lost === 0) return;
    this.particles = this.particles.filter((p) => p.alive);
    const keep = (j) => j.a.alive && j.b.alive;
    for (const j of this.joints) if (!keep(j)) j.broken = true;
    this.joints = this.joints.filter(keep);
    this.surfaces = this.surfaces.filter(keep);
    this.lostParticles = (this.lostParticles ?? 0) + lost;
  }

  /** Counts for the HUD: bodies, joints, contacts and the simulation rate. */
  stats() {
    let alive = 0;
    for (const p of this.particles) if (p.alive) alive++;
    return { bodies: alive, joints: this.joints.length, contacts: this.contacts.count, hz: SIM_HZ, steps: this.steps };
  }
}
