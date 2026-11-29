// The guild ledger: best stars, best score and cheapest passing design per contract, the upgrades
// earned on the results screen, and the saved blueprints. Kept in localStorage when the browser
// allows it, in memory otherwise.

import { CONTRACTS } from './contracts.js';

const KEY = 'girder-gale-ledger-v1';

/** Upgrades the results screen offers after a passed contract. */
export const UPGRADES = [
  { id: 'rivets', name: 'Riveted Joints', text: '+15% strength for every member', tag: 'STRENGTH' },
  { id: 'bamboo', name: 'Bamboo Ribs', text: 'Wood costs 20% less', tag: 'BUDGET' },
  { id: 'stormrope', name: 'Storm Rope', text: 'Rope holds 30% more pull', tag: 'ROPE' },
  { id: 'kelpweave', name: 'Kelp Weave', text: 'Rope costs 30% less', tag: 'BUDGET' },
  { id: 'grant', name: 'Guild Grant', text: '+$150 budget on every contract', tag: 'BUDGET' },
];

export class Ledger {
  constructor(storage = null) {
    this.storage = storage;
    this.data = { records: {}, upgrades: [], blueprints: {}, unlocked: 1 };
    this.load();
  }

  load() {
    try {
      const raw = this.storage?.getItem(KEY);
      if (raw) this.data = { ...this.data, ...JSON.parse(raw) };
    } catch {
      // A blocked or corrupt store starts a fresh ledger.
    }
  }

  save() {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // Private windows may refuse storage: the ledger still lives for this session.
    }
  }

  record(id) {
    return this.data.records[id] ?? null;
  }

  /** Store a finished run; returns whether it beat the previous best. */
  submit(contractId, result, cost) {
    const old = this.data.records[contractId];
    const better = !old || result.stars > old.stars || (result.stars === old.stars && result.total > old.score);
    if (better) this.data.records[contractId] = { stars: result.stars, score: result.total, grade: result.grade, cost };
    if (result.passed) {
      const index = CONTRACTS.findIndex((c) => c.id === contractId);
      if (index >= 0) this.data.unlocked = Math.max(this.data.unlocked, Math.min(CONTRACTS.length, index + 2));
    }
    this.save();
    return better;
  }

  totalStars() {
    return Object.values(this.data.records).reduce((s, r) => s + (r.stars ?? 0), 0);
  }

  upgrades() {
    return new Set(this.data.upgrades);
  }

  addUpgrade(id) {
    if (!this.data.upgrades.includes(id)) this.data.upgrades.push(id);
    this.save();
  }

  /** Three upgrades not yet owned, chosen by a seed so the offer is stable for a result. */
  offer(seed) {
    const owned = new Set(this.data.upgrades);
    const pool = UPGRADES.filter((u) => !owned.has(u.id));
    const out = [];
    let s = seed >>> 0;
    while (out.length < 3 && pool.length) {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0;
      out.push(pool.splice(s % pool.length, 1)[0]);
    }
    return out;
  }

  saveBlueprint(id, bp) {
    this.data.blueprints[id] = bp.toJSON();
    this.save();
  }

  blueprint(id) {
    return this.data.blueprints[id] ?? null;
  }
}
