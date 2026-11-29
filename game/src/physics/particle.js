// Point masses: the nodes of a build, the hubs of its wheels, the corners of a cargo crate and the
// gas bag of a balloon are all Particles. Positions are metres with y pointing up.

export const PARTICLE_KIND = Object.freeze({
  NODE: 'node',
  WHEEL: 'wheel',
  CARGO: 'cargo',
  BALLOON: 'balloon',
  CHASSIS: 'chassis',
});

export class Particle {
  constructor(id, x, y, mass, kind = PARTICLE_KIND.NODE) {
    this.id = id;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.px = x; // position at the start of the current substep
    this.py = y;
    this.vx = 0;
    this.vy = 0;
    this.mass = 0;
    this.invMass = 0;
    this.setMass(mass);
    this.radius = 0.14;
    this.body = 0; // particles never collide with surfaces of their own body
    this.friction = 0.7;
    this.collides = true;
    this.hitsSurfaces = false; // also collide with dynamic road/bed/crate surfaces
    this.pinned = false;
    this.lift = 0; // constant upward force in newtons (balloons)
    this.drag = 0.02; // linear air drag per second
    this.airDrag = 0; // drag force per m/s for bluff bodies such as balloons
    this.fx = 0; // external force accumulated for the next step
    this.fy = 0;
    this.wheel = null; // WheelState when this particle is a wheel hub
    this.alive = true;
    this.tag = null; // game-side label: 'anchor', 'crate', 'tram', ...
    this.contactCount = 0;
  }

  setMass(mass) {
    this.mass = mass;
    this.invMass = mass > 0 && !this.pinned ? 1 / mass : 0;
  }

  addMass(dm) {
    this.setMass(Math.max(0.5, this.mass + dm));
  }

  pin() {
    this.pinned = true;
    this.invMass = 0;
    this.vx = 0;
    this.vy = 0;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }
}

/** Rolling state of a wheel hub: radius, angle, spin rate and an optional motor. */
export class WheelState {
  constructor(radius, mass, torque = 0, targetSpin = 0) {
    this.radius = radius;
    this.angle = 0;
    this.spin = 0; // rad/s, positive rolls the wheel to the right (clockwise on screen)
    this.inertia = 0.5 * mass * radius * radius;
    this.torque = torque;
    this.targetSpin = targetSpin;
    this.motorOn = torque > 0;
    this.grounded = false;
    this.load = 0; // smoothed contact force in newtons, for the force overlay
    this.loadSum = 0;
  }
}
