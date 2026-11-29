// The guild's sample designs, one per contract, that a stuck apprentice can load (K) and pull
// apart. They are written with the same blueprint calls the editor makes: trusses, towers and a
// balloon-and-thruster probe rig.

import { Blueprint } from '../build/blueprint.js';

function at(bp, x, y) {
  return bp.nodeNear(x, y, 0.05) ?? bp.addNode(x, y);
}

function join(bp, a, b, material) {
  if (!bp.memberBetween(a.id, b.id)) bp.addMember(a.id, b.id, material);
}

/** A Warren truss: a deck of panels with a top chord at height h and diagonals between. */
export function warrenTruss(bp, x0, x1, panels, h, deck = 'road', chord = 'wood', web = 'wood', y = 0) {
  const dx = (x1 - x0) / panels;
  const bottom = [];
  const top = [];
  for (let i = 0; i <= panels; i++) bottom.push(at(bp, x0 + i * dx, y));
  for (let i = 0; i < panels; i++) top.push(at(bp, x0 + (i + 0.5) * dx, y + h));
  for (let i = 0; i < panels; i++) join(bp, bottom[i], bottom[i + 1], deck);
  for (let i = 0; i < panels; i++) {
    join(bp, bottom[i], top[i], web);
    join(bp, top[i], bottom[i + 1], web);
  }
  for (let i = 0; i < panels - 1; i++) join(bp, top[i], top[i + 1], chord);
  return { bottom, top };
}

/** Struts from deck nodes down to an anchor below (knee braces). */
function knees(bp, anchor, nodes, material = 'wood') {
  const a = at(bp, anchor[0], anchor[1]);
  for (const n of nodes) join(bp, a, n, material);
}

export const SAMPLE_DESIGNS = {
  'gull-gap': (bp) => {
    warrenTruss(bp, 0, 10, 4, 2, 'road', 'wood', 'wood');
  },
  teacup: (bp) => {
    const left = warrenTruss(bp, 0, 7.5, 3, 2, 'road', 'wood', 'wood');
    const mid = warrenTruss(bp, 7.5, 8.5, 1, 1.5, 'road', 'wood', 'wood');
    const right = warrenTruss(bp, 8.5, 16, 3, 2, 'road', 'wood', 'wood');
    join(bp, left.top.at(-1), mid.top[0], 'wood');
    join(bp, mid.top[0], right.top[0], 'wood');
    knees(bp, [7.3, -4.2], [left.bottom.at(-1), left.bottom.at(-2)], 'wood');
    knees(bp, [8.7, -4.2], [right.bottom[0], right.bottom[1]], 'wood');
  },
  gullpoint: (bp) => {
    const levels = [0, 2.25, 4.5, 6.75, 9];
    const half = [3, 2.25, 1.5, 1, 0.5];
    let prev = [at(bp, -3, 0), at(bp, 3, 0)];
    const inner = [at(bp, -1, 0), at(bp, 1, 0)];
    for (let i = 1; i < levels.length; i++) {
      const l = at(bp, -half[i], levels[i]);
      const r = at(bp, half[i], levels[i]);
      join(bp, prev[0], l, 'wood');
      join(bp, prev[1], r, 'wood');
      join(bp, l, r, 'wood');
      join(bp, prev[0], r, 'wood');
      join(bp, prev[1], l, 'wood');
      prev = [l, r];
    }
    const lamp = bp.nodes.find((n) => n.mount === 'lamp');
    join(bp, prev[0], lamp, 'steel');
    join(bp, prev[1], lamp, 'steel');
    join(bp, inner[0], at(bp, -half[1], levels[1]), 'rope');
    join(bp, inner[1], at(bp, half[1], levels[1]), 'rope');
  },
  probe: (bp) => {
    const [p0, p1] = bp.nodes.filter((n) => n.mount === 'pod');
    const top0 = at(bp, -5.5, 2.25);
    const top1 = at(bp, -4, 2.25);
    join(bp, p0, top0, 'wood');
    join(bp, p1, top1, 'wood');
    join(bp, top0, top1, 'wood');
    join(bp, p0, top1, 'wood');
    const tail = at(bp, -6.5, 1.25);
    join(bp, p0, tail, 'wood');
    join(bp, top0, tail, 'wood');
    bp.addMember(tail.id, at(bp, -5.5, 1.25).id, 'thruster');
    join(bp, at(bp, -5.5, 1.25), p0, 'wood');
    join(bp, at(bp, -5.5, 1.25), top0, 'wood');
    bp.attachPart(top0.id, 'balloon');
    bp.attachPart(top1.id, 'balloon');
  },
  ironhorn: (bp) => {
    const t = warrenTruss(bp, 0, 18, 6, 2.5, 'ironroad', 'steel', 'steel');
    for (const n of [t.top[1], t.top[2]]) join(bp, at(bp, -3.9, 5.8), n, 'rope');
    for (const n of [t.top[3], t.top[4]]) join(bp, at(bp, 21.9, 5.8), n, 'rope');
    knees(bp, [0.45, -2.4], [t.bottom[1]], 'steel');
    knees(bp, [17.55, -2.4], [t.bottom[5]], 'steel');
  },
  'free-yard': (bp) => {
    const left = warrenTruss(bp, 0, 7, 3, 2, 'road', 'steel', 'wood');
    const right = warrenTruss(bp, 7, 14, 3, 2, 'road', 'steel', 'wood');
    join(bp, left.top.at(-1), right.top[0], 'steel');
    knees(bp, [7, -5.5], [left.bottom.at(-1)], 'wood');
  },
};

export function sampleBlueprint(contract) {
  const bp = Blueprint.fromContract(contract);
  SAMPLE_DESIGNS[contract.id]?.(bp);
  return bp;
}
