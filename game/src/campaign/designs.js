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
    // Five 2 m panels, 2.5 m deep: every node on the 0.5 m grid, and it carries the ferry tram
    // with room to spare (peak near 89%), no Crisis Call needed.
    warrenTruss(bp, 0, 10, 5, 2.5, 'road', 'wood', 'wood');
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
    // Seven 2 m panels with a steel top chord, propped from the pillar through a knee node.
    warrenTruss(bp, 0, 14, 7, 2.5, 'road', 'steel', 'wood');
    const knee = at(bp, 7, -3);
    join(bp, at(bp, 7, -5.5), knee, 'steel');
    join(bp, knee, at(bp, 6, 0), 'steel');
    join(bp, knee, at(bp, 8, 0), 'steel');
  },
};

Object.assign(SAMPLE_DESIGNS, {
  'old-mill': (bp) => {
    // Charges on the east foot and the east knee, and a rope that drags the top east.
    const foot = bp.nodeNear(5, 0.15, 0.1);
    const knee = bp.nodeNear(5, 2.5, 0.1);
    bp.attachPart(foot.id, 'charge');
    bp.attachPart(knee.id, 'charge');
    join(bp, bp.nodeNear(4.5, 5, 0.1), bp.nodeNear(10, 0, 0.1), 'rope');
  },
  ashfall: (bp) => {
    const t = warrenTruss(bp, 0, 20, 8, 3, 'ironroad', 'steel', 'steel');
    knees(bp, [7.5, -3.5], [t.bottom[3]], 'steel');
    knees(bp, [12.5, -3.5], [t.bottom[5]], 'steel');
    knees(bp, [6.5, -3.5], [t.bottom[2]], 'steel');
    knees(bp, [13.5, -3.5], [t.bottom[6]], 'steel');
  },
  'ember-bell': (bp) => {
    const levels = [0, 2.5, 5, 7.5, 10.5];
    const half = [3, 2.5, 2, 1.5, 1];
    let prev = [at(bp, -3, 0), at(bp, 3, 0)];
    for (let i = 1; i < levels.length; i++) {
      const l = at(bp, -half[i], levels[i]);
      const r = at(bp, half[i], levels[i]);
      const mat = i <= 2 ? 'steel' : 'wood';
      join(bp, prev[0], l, mat);
      join(bp, prev[1], r, mat);
      join(bp, l, r, 'wood');
      join(bp, prev[0], r, 'wood');
      join(bp, prev[1], l, 'wood');
      prev = [l, r];
    }
    const bell = bp.nodes.find((n) => n.mount === 'lamp');
    join(bp, prev[0], bell, 'steel');
    join(bp, prev[1], bell, 'steel');
    join(bp, at(bp, -1, 0), at(bp, -2.5, 2.5), 'rope');
    join(bp, at(bp, 1, 0), at(bp, 2.5, 2.5), 'rope');
  },
  'rover-ridge': (bp) => {
    const [p0, p1] = bp.nodes.filter((n) => n.mount === 'pod');
    const w0 = at(bp, -7.5, 0.5);
    const w1 = at(bp, -3, 0.5);
    join(bp, w0, p0, 'steel');
    join(bp, p1, w1, 'steel');
    join(bp, w0, w1, 'steel');
    join(bp, w0, p1, 'wood');
    join(bp, p0, w1, 'wood');
    // The pods sit almost level with the axles, so a roof node braced to both wheels keeps the
    // frame from folding flat (a flat frame lets the pod flip under the axle line and drag).
    const roof = at(bp, -5.5, 2);
    join(bp, p0, roof, 'wood');
    join(bp, p1, roof, 'wood');
    join(bp, w0, roof, 'wood');
    join(bp, w1, roof, 'wood');
    bp.attachPart(w0.id, 'wheel');
    bp.attachPart(w1.id, 'wheel');
  },
  'kite-courier': (bp) => {
    const [p0, p1] = bp.nodes.filter((n) => n.mount === 'pod');
    const top0 = at(bp, -5.5, 2.5);
    const top1 = at(bp, -4, 2.5);
    join(bp, p0, top0, 'wood');
    join(bp, p1, top1, 'wood');
    join(bp, top0, top1, 'wood');
    join(bp, p0, top1, 'wood');
    const tail = at(bp, -6.5, 1.5);
    const nose = at(bp, -5.5, 1.5);
    join(bp, p0, tail, 'wood');
    join(bp, top0, tail, 'wood');
    bp.addMember(tail.id, nose.id, 'thruster');
    join(bp, nose, p0, 'wood');
    join(bp, nose, top0, 'wood');
    const tail2 = at(bp, -5, 3.5);
    const nose2 = at(bp, -4, 3.5);
    join(bp, top0, tail2, 'wood');
    join(bp, top1, nose2, 'wood');
    bp.addMember(tail2.id, nose2.id, 'thruster');
    join(bp, tail2, top1, 'wood');
    bp.attachPart(top0.id, 'balloon');
    bp.attachPart(top1.id, 'balloon');
    bp.attachPart(tail2.id, 'balloon');
  },
});

export function sampleBlueprint(contract) {
  const bp = Blueprint.fromContract(contract);
  SAMPLE_DESIGNS[contract.id]?.(bp);
  return bp;
}
