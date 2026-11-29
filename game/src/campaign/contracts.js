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
      { id: 'land', text: 'Probe lands on Far Shelf' },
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

export const SANDBOX = {
  id: 'free-yard', index: 0, title: 'The Free Yard', client: 'ada', kind: 'crossing', sandbox: true,
  summary: 'Every part, no budget. Spawn a tram and break things.',
  terrain: [westIsland(0), eastIsland(14), rockPillar(7, -5.5, 1.2, 6)],
  anchors: [[0, 0], [14, 0], [0.45, -2.4], [13.55, -2.4], [7, -5.5]],
  vehicle: { type: 'teaTram', x: -7.5, y: 0 },
  goalX: 19, budget: Infinity,
  tools: ['wood', 'steel', 'rope', 'rubber', 'road', 'ironroad', 'wheel', 'balloon', 'thruster'],
  stars: [
    { id: 'deliver', text: 'Tram reaches the far side', crates: 1 },
    { id: 'cargo', text: 'Deliver every crate', crates: 3 },
    { id: 'stress', text: 'Peak stress below 85%', limit: 0.85 },
  ],
  camera: { x: 7, y: 0.5, zoom: 32 }, build: { minX: -6, maxX: 20, minY: -9, maxY: 8 },
  wind: 0, seed: 909,
};

export const WORLD_NAME = 'Driftmark Skyport';

export function contractById(id) {
  if (id === SANDBOX.id) return SANDBOX;
  return CONTRACTS.find((c) => c.id === id) ?? null;
}
