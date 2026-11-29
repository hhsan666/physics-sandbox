// The client's vehicles and cargo, built from the same particles and joints as the player's
// structures: a chassis box on motorised wheel hubs, a cargo bed that crates rest on (a surface),
// and crates that are stiff boxes of four corners free to slide, tip and fly off.

import { WheelState } from '../physics/particle.js';
import { MATERIALS } from './materials.js';

/** Vehicle catalogue: dimensions in metres, masses in kilograms, speed in metres per second. */
export const VEHICLES = {
  ferryTram: {
    key: 'ferryTram', name: 'Ferry Tram', length: 3.2, height: 0.9, wheelRadius: 0.45, wheels: 2, chassisMass: 420,
    wheelMass: 50, torque: 1100, speed: 3.6, crates: 2, crateMass: 70, paint: '#2f7f8f', trim: '#f2c14e',
  },
  teaTram: {
    key: 'teaTram', name: 'Kettle Wagon', length: 3.8, height: 0.95, wheelRadius: 0.45, wheels: 3, chassisMass: 520,
    wheelMass: 50, torque: 1100, speed: 3.6, crates: 3, crateMass: 80, paint: '#8a3b5c', trim: '#f6d38a',
  },
  ironEngine: {
    key: 'ironEngine', name: 'Ironhorn Engine', length: 4.4, height: 1.2, wheelRadius: 0.55, wheels: 3, chassisMass: 1300,
    wheelMass: 70, torque: 2600, speed: 3.2, crates: 2, crateMass: 120, paint: '#30343f', trim: '#e0663a',
  },
};

const RIGID = { ...MATERIALS.steel, id: 'frame', tension: Infinity, compression: Infinity, ea: 8e6 };
/** Clearance between the cargo bed and a crate's underside when it is loaded. */
const SURFACE_GAP = 0.2;
const CRATE = { ...MATERIALS.steel, id: 'crate', tension: Infinity, compression: Infinity, ea: 6e6, surface: true };

/** Build a vehicle with its cargo on the world; returns handles for tracking and drawing. */
export function spawnVehicle(world, spec, x, y, body = 100) {
  const L = spec.length;
  const H = spec.height;
  const r = spec.wheelRadius;
  const baseY = y + r + 0.15;
  const corner = spec.chassisMass / 4;
  const mk = (px, py, mass, kind) => {
    const p = world.createParticle(px, py, mass, kind);
    p.body = body;
    p.hitsSurfaces = true;
    p.radius = 0.18;
    p.friction = 0.5;
    p.tag = 'vehicle';
    return p;
  };
  const bl = mk(x - L / 2, baseY, corner, 'chassis');
  const br = mk(x + L / 2, baseY, corner, 'chassis');
  const tl = mk(x - L / 2, baseY + H, corner, 'chassis');
  const tr = mk(x + L / 2, baseY + H, corner, 'chassis');
  // The top corners sit level with the cargo bed: the bed surface carries the crates, so these
  // corners only meet rock (overlapping the crates they would fling them off at spawn).
  tl.hitsSurfaces = false;
  tr.hitsSurfaces = false;
  const frame = [];
  const link = (a, b, surface = false) => {
    const j = world.connect(a, b, RIGID, { breakable: false, body, surface, damping: 8, halfThickness: 0.06 });
    frame.push(j);
    return j;
  };
  link(bl, br);
  const bed = link(tl, tr, true);
  link(bl, tl);
  link(br, tr);
  link(bl, tr);
  link(br, tl);
  // Bumper posts at both ends of the bed keep the crates aboard until the wagon tips.
  const postL = mk(x - L / 2, baseY + H + 0.55, 6, 'chassis');
  const postR = mk(x + L / 2, baseY + H + 0.55, 6, 'chassis');
  postL.hitsSurfaces = false;
  postR.hitsSurfaces = false;
  link(tl, postL, true);
  link(tr, postR, true);
  link(postL, bl);
  link(postR, br);
  const wheels = [];
  const spin = spec.speed / r;
  for (let i = 0; i < spec.wheels; i++) {
    const f = spec.wheels === 1 ? 0.5 : i / (spec.wheels - 1);
    const wx = x - L / 2 + 0.25 + (L - 0.5) * f;
    const hub = mk(wx, y + r + 0.02, spec.wheelMass, 'wheel');
    hub.radius = r;
    hub.friction = 1.1;
    hub.wheel = new WheelState(r, spec.wheelMass, spec.torque, spin);
    hub.wheel.motorOn = false;
    link(hub, bl);
    link(hub, br);
    link(hub, f < 0.5 ? tl : tr);
    wheels.push(hub);
  }
  const crates = [];
  const n = spec.crates;
  const gap = 0.18;
  const margin = 0.34; // clear of the bumper posts' surfaces
  const cw = Math.min(1.0, (L - 2 * margin - gap * (n - 1)) / n);
  for (let i = 0; i < n; i++) {
    const cx = x - L / 2 + margin + cw / 2 + i * (cw + gap);
    crates.push(spawnCrate(world, cx, baseY + H + SURFACE_GAP + cw * 0.4, cw, cw * 0.8, spec.crateMass, body + 1 + i));
  }
  return { spec, body, chassis: [bl, br, tl, tr], posts: [postL, postR], wheels, crates, frame, bed };
}

/** A crate: four corner particles held square by stiff edges (its edges are surfaces too). */
export function spawnCrate(world, cx, cy, w, h, mass, body) {
  const m = mass / 4;
  const pts = [
    [cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2],
  ].map(([px, py]) => {
    const p = world.createParticle(px, py, m, 'cargo');
    p.body = body;
    p.radius = 0.07;
    p.hitsSurfaces = true;
    p.friction = 0.75;
    p.tag = 'crate';
    return p;
  });
  const edges = [];
  for (let i = 0; i < 4; i++) edges.push(world.connect(pts[i], pts[(i + 1) % 4], CRATE, { breakable: false, body, damping: 10, halfThickness: 0.03 }));
  world.connect(pts[0], pts[2], { ...CRATE, surface: false }, { breakable: false, body, surface: false, damping: 10 });
  world.connect(pts[1], pts[3], { ...CRATE, surface: false }, { breakable: false, body, surface: false, damping: 10 });
  return { corners: pts, edges, body, width: w, height: h, mass, label: null };
}

/** Centre of a list of particles. */
export function centroid(parts) {
  let x = 0;
  let y = 0;
  for (const p of parts) {
    x += p.x;
    y += p.y;
  }
  return { x: x / parts.length, y: y / parts.length };
}

/** Switch the drive on or off, optionally scaling the cruising speed. */
export function setThrottle(vehicle, on, speedScale = 1) {
  for (const w of vehicle.wheels) {
    w.wheel.motorOn = on;
    w.wheel.targetSpin = (vehicle.spec.speed * speedScale) / w.wheel.radius;
  }
}
