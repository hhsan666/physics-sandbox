// Seeded pseudo-random numbers. Every random choice in the game (wind gusts, debris spray, client
// banter) draws from a SeededRandom so a run with the same seed plays out the same way twice.

/** Mulberry32 generator: small, fast and the same on every browser. */
export class SeededRandom {
  constructor(seed = 1) {
    this.state = (seed >>> 0) || 0x9e3779b9;
  }

  /** A float in [0, 1). */
  next() {
    let t = (this.state = (this.state + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min, max) {
    return min + (max - min) * this.next();
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  pick(list) {
    return list[Math.floor(this.next() * list.length) % list.length];
  }

  chance(p) {
    return this.next() < p;
  }

  /** An independent stream for a named subsystem, so effects never shift the physics draws. */
  fork(label) {
    return new SeededRandom(hashSeed(label) ^ Math.floor(this.next() * 4294967296));
  }
}

/** FNV-1a hash of a string to a 32-bit seed. */
export function hashSeed(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
