// Turns a contract and the player's blueprint into a live physics rig: rock from the contract,
// a particle per node (anchors pinned), a joint per member carrying its material's limits and half
// its weight on each end, wheels and balloons on their nodes, the payload mounts and the client's
// vehicle with its crates.

import { GustField } from '../physics/forces.js';
import { WheelState } from '../physics/particle.js';
import { PhysicsWorld } from '../physics/world.js';
import { MATERIALS, NODE_PARTS, strengthBonus } from '../parts/materials.js';
import { VEHICLES, spawnVehicle } from '../parts/vehicles.js';

const NODE_MASS = 2.5;
const POD_LINK = { ...MATERIALS.steel, id: 'pod', tension: Infinity, compression: Infinity, ea: 6e6 };

export function assembleRig(contract, blueprint, upgrades = new Set()) {
  const world = new PhysicsWorld({ killFloor: -42 });
  for (const poly of contract.terrain) world.addTerrain(poly, 'rock');
  if (contract.wind) world.wind = new GustField(contract.seed, contract.wind, contract.windDir ?? 1);

  const nodeMap = new Map();
  const mounts = { lamp: null, pod: [] };
  for (const n of blueprint.nodes) {
    const p = world.createParticle(n.x, n.y, n.mass ?? NODE_MASS, 'node');
    p.tag = n.anchor ? 'anchor' : n.old ? 'old' : n.mount ?? 'node';
    p.blueprintId = n.id;
    if (n.anchor) p.pin();
    if (n.mount === 'lamp') {
      p.radius = 0.35;
      mounts.lamp = p;
    }
    if (n.mount === 'pod') {
      p.radius = 0.32;
      mounts.pod.push(p);
    }
    nodeMap.set(n.id, p);
  }
  if (mounts.pod.length === 2) world.connect(mounts.pod[0], mounts.pod[1], POD_LINK, { breakable: false, body: 0, damping: 8 });

  const memberJoints = new Map();
  for (const m of blueprint.members) {
    const mat = MATERIALS[m.material];
    const a = nodeMap.get(m.a);
    const b = nodeMap.get(m.b);
    if (!mat || !a || !b) continue;
    const options = { memberId: m.id, strength: strengthBonus(m.material, upgrades), body: 0 };
    if (mat.thrust) {
      options.thrust = mat.thrust;
      options.fuel = mat.fuel;
    }
    const j = world.connect(a, b, mat, options);
    if (mat.stroke) j.piston = { base: j.rest, stroke: mat.stroke, rate: mat.rate, extended: false };
    if (m.locked) j.locked = true;
    const mass = mat.density * j.rest;
    a.addMass(mass / 2);
    b.addMass(mass / 2);
    memberJoints.set(m.id, j);
  }

  const wheels = [];
  const balloons = [];
  const charges = [];
  for (const part of blueprint.parts) {
    const p = nodeMap.get(part.node);
    if (!p) continue;
    if (part.part === 'charge') {
      // Charges go off one after another, 0.15 s apart, in the order they were placed.
      const spec = NODE_PARTS.charge;
      p.addMass(spec.mass);
      charges.push({ node: p, spec, fuse: spec.fuse + charges.length * 0.15, done: false });
      continue;
    }
    if (part.part === 'wheel') {
      const spec = NODE_PARTS.wheel;
      p.addMass(spec.mass);
      p.kind = 'wheel';
      p.radius = spec.radius;
      p.friction = spec.friction;
      p.hitsSurfaces = true;
      p.wheel = new WheelState(spec.radius, spec.mass, spec.torque, spec.spin);
      p.wheel.motorOn = false;
      wheels.push(p);
    } else if (part.part === 'balloon') {
      const spec = NODE_PARTS.balloon;
      const bag = world.createParticle(p.x, p.y + spec.tether, spec.mass, 'balloon');
      bag.lift = spec.lift;
      bag.radius = spec.radius * 0.8;
      bag.drag = 0.9;
      bag.airDrag = 28;
      bag.tag = 'balloon';
      const tether = world.connect(p, bag, MATERIALS.rope, { body: 0, strength: strengthBonus('rope', upgrades) });
      balloons.push({ bag, tether, node: p, popped: false });
    }
  }

  let vehicle = null;
  if (contract.vehicle) {
    const spec = VEHICLES[contract.vehicle.type];
    vehicle = spawnVehicle(world, spec, contract.vehicle.x, contract.vehicle.y);
  }

  const memberList = [...memberJoints.values()];
  return { world, contract, blueprint, nodeMap, memberJoints, memberList, wheels, balloons, charges, vehicle, mounts, upgrades };
}

/** Members of the rig still standing, including snapped ones, for the condition census. */
export function rigMembers(rig) {
  return rig.memberList;
}
