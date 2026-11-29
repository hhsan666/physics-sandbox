// The building materials of the Driftmark guild. Each member a player draws is one of these: its
// weight per metre, its axial stiffness, how much pull (tension) and push (compression) it carries
// before it snaps, how long it may be, and what it costs. Ropes carry only tension; road decks are
// surfaces wheels roll on; thrusters push along their own length.

/** Axial stiffness EA in newtons; compliance per metre is 1 / EA (XPBD). */
export const MATERIALS = {
  wood: {
    id: 'wood', name: 'Driftwood Beam', short: 'WOOD', key: '1',
    density: 7, ea: 3.2e5, tension: 16000, compression: 12500, maxStrain: 0.25,
    maxLength: 4.0, costPerMetre: 15, splits: true, rope: false, surface: false,
    color: '#c58a4c', light: '#e2b07a', dark: '#6e4320', sound: 'wood',
    blurb: 'Cheap and light. Splinters under heavy push.',
  },
  steel: {
    id: 'steel', name: 'Cloudsteel Girder', short: 'STEEL', key: '2',
    density: 16, ea: 1.4e6, tension: 42000, compression: 36000, maxStrain: 0.2,
    maxLength: 5.0, costPerMetre: 40, splits: true, rope: false, surface: false,
    color: '#8ea4ba', light: '#cddbe8', dark: '#3e4f61', sound: 'metal',
    blurb: 'Stiff and strong, but heavy and pricey.',
  },
  rope: {
    id: 'rope', name: 'Kelp Rope', short: 'ROPE', key: '3',
    density: 1.2, ea: 1.6e5, tension: 16000, compression: 0, maxStrain: 0.35,
    maxLength: 10.0, costPerMetre: 8, splits: true, rope: true, surface: false,
    color: '#d9c38c', light: '#f3e4b8', dark: '#7c6a3c', sound: 'rope',
    blurb: 'Pulls only. Goes slack when pushed.',
  },
  rubber: {
    id: 'rubber', name: 'Sap Rubber', short: 'RUBBER', key: '4',
    density: 3, ea: 1.4e4, tension: 8000, compression: 5000, maxStrain: 0.9,
    maxLength: 3.5, costPerMetre: 18, splits: true, rope: false, surface: false,
    color: '#c2465a', light: '#e97c8c', dark: '#5f1a27', sound: 'rubber',
    blurb: 'Springy shock absorber. Stretches far.',
  },
  road: {
    id: 'road', name: 'Plank Road', short: 'ROAD', key: '5',
    density: 11, ea: 4.5e5, tension: 18000, compression: 14000, maxStrain: 0.25,
    maxLength: 3.0, costPerMetre: 25, splits: true, rope: false, surface: true,
    color: '#a8763f', light: '#d6a468', dark: '#563716', sound: 'wood',
    blurb: 'Deck for wheels. Must be held up.',
  },
  ironroad: {
    id: 'ironroad', name: 'Iron Deck', short: 'IRON DECK', key: '6',
    density: 24, ea: 1.8e6, tension: 52000, compression: 44000, maxStrain: 0.2,
    maxLength: 3.5, costPerMetre: 55, splits: true, rope: false, surface: true,
    color: '#6f7f8f', light: '#aab8c6', dark: '#2d3742', sound: 'metal',
    blurb: 'Heavy-duty deck for engines.',
  },
  thruster: {
    id: 'thruster', name: 'Ember Thruster', short: 'THRUSTER', key: '9',
    density: 20, ea: 1.2e6, tension: 30000, compression: 26000, maxStrain: 0.2,
    maxLength: 1.6, minLength: 0.8, costPerMetre: 0, flatCost: 160, thrust: 5200, fuel: 5.0,
    splits: false, rope: false, surface: false,
    color: '#d0602a', light: '#ffb35c', dark: '#5a2410', sound: 'metal',
    blurb: 'Pushes along its length for 5 s of fuel.',
  },
};

/** Parts placed on a node rather than drawn between two. */
export const NODE_PARTS = {
  wheel: {
    id: 'wheel', name: 'Cog Wheel', short: 'WHEEL', key: '7', cost: 120,
    radius: 0.5, mass: 45, torque: 900, spin: 9, friction: 1.0,
    color: '#3b3f47', light: '#8a919c', blurb: 'Motorised. Rolls on road and rock.',
  },
  balloon: {
    id: 'balloon', name: 'Puffcap Balloon', short: 'BALLOON', key: '8', cost: 90,
    radius: 0.95, mass: 3, lift: 1650, tether: 2.6, ropeMaterial: 'rope',
    color: '#f2a03d', light: '#ffd27a', blurb: 'Lifts 165 kg. Pops if yanked.',
  },
};

/** Toolbar order: members first, then node parts. */
export const TOOL_ORDER = ['wood', 'steel', 'rope', 'rubber', 'road', 'ironroad', 'wheel', 'balloon', 'thruster'];

export function toolInfo(id) {
  return MATERIALS[id] ?? NODE_PARTS[id] ?? null;
}

/** Price of a member of the given material and length, in guild dollars. */
export function memberCost(materialId, length, upgrades = null) {
  const m = MATERIALS[materialId];
  if (!m) return 0;
  let cost = m.flatCost ?? m.costPerMetre * length;
  if (upgrades?.has?.('bamboo') && materialId === 'wood') cost *= 0.8;
  if (upgrades?.has?.('kelpweave') && materialId === 'rope') cost *= 0.7;
  return Math.round(cost);
}

/** Strength multiplier the guild upgrades give a material. */
export function strengthBonus(materialId, upgrades = null) {
  let k = 1;
  if (upgrades?.has?.('rivets')) k *= 1.15;
  if (upgrades?.has?.('stormrope') && materialId === 'rope') k *= 1.3;
  return k;
}
