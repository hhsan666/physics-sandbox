// The Driftmark Skyport campaign: five contracts from five clients, each a gap, a tower or a flight
// with anchors, a budget, the parts the guild allows and three star goals, then the free yard
// sandbox. Rock is described as counter-clockwise polygons in metres (y up).

/** A floating island whose east cliff edge is at x = edge (land to the west). */
export function westIsland(edge, top = 0, far = -36, depth = 11) {
  return [
    far, top - depth * 0.7,
    edge - 9, top - depth,
    edge - 2.6, top - depth * 0.78,
    edge + 0.35, top - depth * 0.42,
    edge + 0.55, top - 2.3,
    edge + 0.15, top - 0.9,
    edge, top,
    far, top,
  ];
}

/** A floating island whose west cliff edge is at x = edge (land to the east). */
export function eastIsland(edge, top = 0, far = 46, depth = 11) {
  return [
    edge, top,
    edge - 0.15, top - 0.9,
    edge - 0.55, top - 2.3,
    edge - 0.35, top - depth * 0.42,
    edge + 2.6, top - depth * 0.78,
    edge + 9, top - depth,
    far, top - depth * 0.7,
    far, top,
  ];
}

/** A rock pillar floating in the gap, its flat top at (cx, top). */
export function rockPillar(cx, top, halfWidth = 1.1, depth = 7) {
  return [
    cx - halfWidth * 0.5, top - depth,
    cx + halfWidth * 0.6, top - depth * 0.8,
    cx + halfWidth, top - depth * 0.35,
    cx + halfWidth, top,
    cx - halfWidth, top,
    cx - halfWidth * 1.05, top - depth * 0.4,
  ];
}

const CROSSING_TOOLS = ['wood', 'steel', 'rope', 'rubber', 'road'];
const ALL_TOOLS = ['wood', 'steel', 'rope', 'rubber', 'road', 'ironroad', 'wheel', 'balloon', 'thruster', 'piston', 'charge'];

export const CONTRACTS = [
  {
    id: 'gull-gap', index: 1, title: 'Gull Gap Crossing', client: 'brine', kind: 'crossing',
    summary: 'Bridge a 10 m gap for the salt ferry tram.',
    terrain: [westIsland(0), eastIsland(10)],
    anchors: [[0, 0], [10, 0], [0.45, -2.4], [9.55, -2.4]],
    vehicle: { type: 'ferryTram', x: -7.5, y: 0 },
    goalX: 15, budget: 1100, tools: CROSSING_TOOLS,
    stars: [
      { id: 'deliver', text: 'Tram reaches the east dock', crates: 1 },
      { id: 'budget', text: 'Spend at most $850', limit: 850 },
      { id: 'stress', text: 'Peak stress below 85%', limit: 0.85 },
    ],
    camera: { x: 5, y: 0.5, zoom: 38 }, build: { minX: -1.5, maxX: 11.5, minY: -6, maxY: 6 },
    wind: 0, seed: 101,
  },
  {
    id: 'teacup', index: 2, title: 'Teacup Viaduct', client: 'kettle', kind: 'crossing',
    summary: 'Cross 16 m with three crates of tea, using the old pillar.',
    terrain: [westIsland(0), eastIsland(16), rockPillar(8, -4.2)],
    anchors: [[0, 0], [16, 0], [0.45, -2.4], [15.55, -2.4], [7.3, -4.2], [8.7, -4.2]],
    vehicle: { type: 'teaTram', x: -7.5, y: 0 },
    goalX: 21, budget: 2000, tools: CROSSING_TOOLS,
    stars: [
      { id: 'deliver', text: 'Wagon reaches the tea house', crates: 1 },
      { id: 'cargo', text: 'Deliver all 3 tea crates', crates: 3 },
      { id: 'budget', text: 'Spend at most $1,500', limit: 1500 },
    ],
    camera: { x: 8, y: 0, zoom: 30 }, build: { minX: -1.5, maxX: 17.5, minY: -8, maxY: 6 },
    wind: 0, seed: 202,
  },
  {
    id: 'gullpoint', index: 3, title: 'Lamp of Gullpoint', client: 'hobb', kind: 'tower',
    summary: 'Hold the 220 kg lamp 9 m up through the gale for 15 s.',
    terrain: [[-40, -9, -12, -12, 12, -12, 40, -9, 40, 0, -40, 0]],
    anchors: [[-3, 0], [-1, 0], [1, 0], [3, 0]],
    mounts: [{ x: 0, y: 9, kind: 'lamp', mass: 220 }],
    holdSeconds: 15, minHeight: 7.5, budget: 1600, tools: ['wood', 'steel', 'rope', 'rubber'],
    stars: [
      { id: 'hold', text: 'Lamp stays above 7.5 m for 15 s' },
      { id: 'budget', text: 'Spend at most $1,200', limit: 1200 },
      { id: 'sway', text: 'Lamp sways less than 0.6 m', limit: 0.6 },
    ],
    camera: { x: 0, y: 4.5, zoom: 34 }, build: { minX: -6, maxX: 6, minY: 0, maxY: 11 },
    wind: 260, seed: 303,
  },
  {
    id: 'probe', index: 4, title: 'Probe to Far Shelf', client: 'quill', kind: 'flight',
    summary: 'Fly the weather probe 28 m east with balloons and thrusters.',
    terrain: [westIsland(0), eastIsland(28, -2)],
    anchors: [],
    mounts: [{ x: -5.5, y: 0.75, kind: 'pod', mass: 55 }, { x: -4, y: 0.75, kind: 'pod', mass: 55 }],
    goalX: 29, budget: 1400, tools: ['wood', 'steel', 'rope', 'wheel', 'balloon', 'thruster'],
    stars: [
      { id: 'land', text: 'Probe reaches Far Shelf' },
      { id: 'budget', text: 'Spend at most $1,000', limit: 1000 },
      { id: 'intact', text: 'No member snaps', limit: 0 },
    ],
    camera: { x: 10, y: 3, zoom: 22 }, build: { minX: -9, maxX: -0.5, minY: 0, maxY: 6 },
    wind: 0, seed: 404,
  },
  {
    id: 'ironhorn', index: 5, title: 'The Ironhorn Crossing', client: 'fennick', kind: 'crossing',
    summary: 'Carry the 1.3 t steam engine over an 18 m gap.',
    terrain: [westIsland(0), eastIsland(18)],
    // The old rope spires stand behind the track: scenery with anchors on top, no collision.
    scenery: [[-5.6, 0, -2.4, 0, -3.3, 6, -4.5, 6], [20.4, 0, 23.6, 0, 22.5, 6, 21.3, 6]],
    anchors: [[0, 0], [18, 0], [0.45, -2.4], [17.55, -2.4], [-3.9, 5.8], [21.9, 5.8]],
    vehicle: { type: 'ironEngine', x: -9, y: 0 },
    goalX: 24, budget: 4200, tools: [...CROSSING_TOOLS, 'ironroad'],
    stars: [
      { id: 'deliver', text: 'Engine reaches the far yard', crates: 0 },
      { id: 'budget', text: 'Spend at most $3,400', limit: 3400 },
      { id: 'stress', text: 'Peak stress below 90%', limit: 0.9 },
    ],
    camera: { x: 9, y: 1.5, zoom: 26 }, build: { minX: -5.5, maxX: 23.5, minY: -8, maxY: 7 },
    wind: 0, seed: 505,
  },
];

/** The condemned mill of Cinder Reach: an X-braced timber tower with a heavy cap, free on the ground. */
function oldMill() {
  // The feet stand 0.15 m up: exactly resting on the ground, with no overlap to spring out of.
  const levels = [[0.15, 2], [2.5, 2], [5, 1.5], [7.5, 1.5], [9.5, 1]];
  const cx = 3;
  const nodes = [];
  const members = [];
  levels.forEach(([y, half]) => nodes.push([cx - half, y], [cx + half, y]));
  nodes.push([cx, 11]); // the cap's ridge
  const idx = (lvl, side) => lvl * 2 + side;
  for (let l = 0; l < levels.length; l++) {
    members.push([idx(l, 0), idx(l, 1)]);
    if (l === 0) continue;
    members.push([idx(l - 1, 0), idx(l, 0)], [idx(l - 1, 1), idx(l, 1)]);
    members.push([idx(l - 1, 0), idx(l, 1)], [idx(l - 1, 1), idx(l, 0)]);
  }
  const top = levels.length - 1;
  members.push([idx(top, 0), nodes.length - 1], [idx(top, 1), nodes.length - 1]);
  return { nodes, members, material: 'oldwood', capMass: 140 };
}

const CINDER = [
  {
    id: 'old-mill', index: 6, world: 2, title: 'Old Mill Demolition', client: 'ashby', kind: 'demolition',
    summary: 'Bring the condemned mill down, away from the cottage.',
    terrain: [[-40, -10, 40, -10, 40, 0, -40, 0]],
    anchors: [[10, 0], [12, 0]],
    prebuilt: oldMill(),
    targetHeight: 3, budget: 420, tools: ['charge', 'rope'],
    stars: [
      { id: 'down', text: 'Mill top below 3 m' },
      { id: 'charges', text: 'Use at most 3 charges', limit: 3 },
      { id: 'side', text: 'Topple it away from the cottage' },
    ],
    camera: { x: 3, y: 4.5, zoom: 34 }, build: { minX: -2, maxX: 13, minY: 0, maxY: 12 },
    wind: 0, seed: 606,
  },
  {
    id: 'ashfall', index: 7, world: 2, title: 'Ashfall Span', client: 'ashby', kind: 'crossing',
    summary: 'Twenty metres of ash and two old pillars for the Ironhorn.',
    terrain: [westIsland(0), eastIsland(20), rockPillar(7, -3.5, 1.0, 6), rockPillar(13, -3.5, 1.0, 6)],
    anchors: [[0, 0], [20, 0], [0.45, -2.4], [19.55, -2.4], [6.5, -3.5], [7.5, -3.5], [12.5, -3.5], [13.5, -3.5]],
    vehicle: { type: 'ironEngine', x: -9, y: 0 },
    goalX: 26, budget: 5200, tools: ['wood', 'steel', 'rope', 'road', 'ironroad', 'piston'],
    stars: [
      { id: 'deliver', text: 'Engine reaches the smelter', crates: 0 },
      { id: 'budget', text: 'Spend at most $4,300', limit: 4300 },
      { id: 'stress', text: 'Peak stress below 90%', limit: 0.9 },
    ],
    camera: { x: 10, y: 0.5, zoom: 25 }, build: { minX: -1.5, maxX: 21.5, minY: -8, maxY: 6 },
    wind: 0, seed: 707,
    lines: {
      intro: 'Twenty metres of ash and two old pillars. The Ironhorn hauls my coal to the smelter, so build for her weight.',
      build: 'Planks are for carts. The Ironhorn wants iron under her wheels.',
      start: 'Steam up! Send her across!',
      crisis: 'The planks are giving under her! Brace it, quick!',
      win: 'Coal at the smelter! The furnaces eat tonight.',
      lose: 'Into the ash with her. We dig her out at dawn.',
    },
  },
  {
    id: 'ember-bell', index: 8, world: 2, title: 'The Ember Bell', client: 'tolly', kind: 'tower',
    summary: 'Hang the 300 kg bell 10.5 m up and ring it through the gale.',
    terrain: [[-40, -9, -12, -12, 12, -12, 40, -9, 40, 0, -40, 0]],
    anchors: [[-3, 0], [-1, 0], [1, 0], [3, 0]],
    mounts: [{ x: 0, y: 10.5, kind: 'lamp', mass: 300 }], mountStyle: 'bell',
    holdSeconds: 15, minHeight: 9, budget: 2400, tools: ['wood', 'steel', 'rope', 'rubber'],
    stars: [
      { id: 'hold', text: 'Bell stays above 9 m for 15 s' },
      { id: 'budget', text: 'Spend at most $1,900', limit: 1900 },
      { id: 'sway', text: 'Bell sways less than 0.6 m', limit: 0.6 },
    ],
    camera: { x: 0, y: 5.2, zoom: 31 }, build: { minX: -6, maxX: 6, minY: 0, maxY: 12.5 },
    wind: 300, seed: 808,
  },
  {
    id: 'rover-ridge', index: 9, world: 2, title: 'Rover over the Ridge', client: 'fennick', kind: 'flight',
    summary: 'Build a rover that carries the gauge pod up the ridge and over the crack.',
    terrain: [
      [-40, -8, 4, -8, 4, 0, -40, 0],
      [4, -8, 14, -8, 14, 1.5, 8, 1.5, 4, 0],
      [16, -8, 46, -8, 46, 0, 16, 0],
    ],
    anchors: [],
    mounts: [{ x: -6, y: 0.75, kind: 'pod', mass: 55 }, { x: -4.5, y: 0.75, kind: 'pod', mass: 55 }],
    goalX: 24, budget: 1600, tools: ['wood', 'steel', 'rubber', 'wheel', 'piston', 'thruster'],
    stars: [
      { id: 'land', text: 'Pod reaches the gauge station' },
      { id: 'budget', text: 'Spend at most $1,100', limit: 1100 },
      { id: 'intact', text: 'No member snaps', limit: 0 },
    ],
    camera: { x: 9, y: 2, zoom: 24 }, build: { minX: -9, maxX: -1, minY: 0, maxY: 4 },
    wind: 0, seed: 909,
    lines: {
      intro: 'Our gauge pod has to go up the ridge and over the crack. Build us a rover, apprentice!',
      build: 'Big wheels and a long base. The ridge is steeper than it looks.',
      win: 'Over the crack! Pell owes me another week of chores.',
      lose: 'It is in the crack. Again! Again!',
    },
  },
  {
    id: 'kite-courier', index: 10, world: 2, title: 'Kite Courier', client: 'quill', kind: 'flight',
    summary: 'Carry the sample pod 34 m against the headwind.',
    terrain: [westIsland(0), eastIsland(34, -1)],
    anchors: [],
    mounts: [{ x: -5.5, y: 0.75, kind: 'pod', mass: 55 }, { x: -4, y: 0.75, kind: 'pod', mass: 55 }],
    goalX: 35, budget: 1700, tools: ['wood', 'steel', 'rope', 'balloon', 'thruster', 'piston'],
    stars: [
      { id: 'land', text: 'Pod reaches the far rock' },
      { id: 'budget', text: 'Spend at most $1,250', limit: 1250 },
      { id: 'intact', text: 'No member snaps', limit: 0 },
    ],
    camera: { x: 13, y: 3, zoom: 19 }, build: { minX: -9, maxX: -0.5, minY: 0, maxY: 6 },
    wind: 140, windDir: -1, seed: 1010,
    lines: {
      intro: 'My sample pod must reach the far rock, thirty-four metres into the headwind. Balloons, thrusters, kites!',
      build: 'The wind pushes back. Lift first, then thrust.',
    },
  },
];
for (const c of CONTRACTS) c.world = 1;
CONTRACTS.push(...CINDER);

export const WORLDS = [
  { id: 1, name: 'Driftmark Skyport', theme: 'sky' },
  { id: 2, name: 'Cinder Reach', theme: 'ember' },
];

export function worldOf(contract) {
  return WORLDS.find((w) => w.id === (contract.world ?? 1)) ?? WORLDS[0];
}

export const SANDBOX = {
  id: 'free-yard', index: 0, title: 'The Free Yard', client: 'ada', kind: 'crossing', sandbox: true,
  summary: 'Every part, no budget. Spawn a tram and break things.',
  terrain: [westIsland(0), eastIsland(14), rockPillar(7, -5.5, 1.2, 6)],
  anchors: [[0, 0], [14, 0], [0.45, -2.4], [13.55, -2.4], [7, -5.5]],
  vehicle: { type: 'teaTram', x: -7.5, y: 0 },
  goalX: 19, budget: Infinity,
  tools: ALL_TOOLS,
  stars: [
    { id: 'deliver', text: 'Tram reaches the far side', crates: 1 },
    { id: 'cargo', text: 'Deliver every crate', crates: 3 },
    { id: 'stress', text: 'Peak stress below 85%', limit: 0.85 },
  ],
  camera: { x: 7, y: 0.5, zoom: 32 }, build: { minX: -6, maxX: 20, minY: -9, maxY: 8 },
  wind: 0, seed: 919, world: 1,
};

export const WORLD_NAME = 'Driftmark Skyport';

export function contractById(id) {
  if (id === SANDBOX.id) return SANDBOX;
  return CONTRACTS.find((c) => c.id === id) ?? null;
}
