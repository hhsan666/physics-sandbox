// The player's design: nodes on the blueprint grid, members of a material drawn between two nodes,
// and parts (wheels, balloons) mounted on a node. Anchors and payload mounts come from the contract
// and cannot be moved or deleted. A blueprint knows its own price and serialises to plain JSON.

import { MATERIALS, NODE_PARTS, memberCost } from '../parts/materials.js';

export const GRID_STEP = 0.5;

export class Blueprint {
  constructor() {
    this.nodes = [];
    this.members = [];
    this.parts = [];
    this.nextId = 1;
  }

  static fromContract(contract) {
    const bp = new Blueprint();
    for (const a of contract.anchors ?? []) bp.addNode(a[0], a[1], { anchor: true });
    for (const m of contract.mounts ?? []) bp.addNode(m.x, m.y, { mount: m.kind, mass: m.mass });
    // A condemned building already standing on the site: locked, free and not the player's.
    const pb = contract.prebuilt;
    if (pb) {
      const ids = pb.nodes.map(([x, y], i) => bp.addNode(x, y, { locked: true, old: true, mass: i === pb.nodes.length - 1 ? pb.capMass : undefined }).id);
      for (const [a, b] of pb.members) bp.members.push({ id: bp.nextId++, a: ids[a], b: ids[b], material: pb.material, locked: true });
    }
    return bp;
  }

  static fromJSON(data) {
    const bp = new Blueprint();
    bp.nodes = data.nodes.map((n) => ({ ...n }));
    bp.members = data.members.map((m) => ({ ...m }));
    bp.parts = (data.parts ?? []).map((p) => ({ ...p }));
    bp.nextId = data.nextId;
    return bp;
  }

  toJSON() {
    return { nodes: this.nodes, members: this.members, parts: this.parts, nextId: this.nextId };
  }

  clone() {
    return Blueprint.fromJSON(JSON.parse(JSON.stringify(this.toJSON())));
  }

  node(id) {
    return this.nodes.find((n) => n.id === id) ?? null;
  }

  addNode(x, y, extra = {}) {
    const n = { id: this.nextId++, x, y, anchor: false, ...extra };
    this.nodes.push(n);
    return n;
  }

  /** The node within `radius` of (x, y), nearest first, or null. */
  nodeNear(x, y, radius = 0.3) {
    let best = null;
    let bestD = radius * radius;
    for (const n of this.nodes) {
      const d = (n.x - x) ** 2 + (n.y - y) ** 2;
      if (d <= bestD) {
        best = n;
        bestD = d;
      }
    }
    return best;
  }

  memberBetween(a, b) {
    return this.members.find((m) => (m.a === a && m.b === b) || (m.a === b && m.b === a)) ?? null;
  }

  length(member) {
    const a = this.node(member.a);
    const b = this.node(member.b);
    return Math.hypot(b.x - a.x, b.y - a.y);
  }

  /** Why a member of this material cannot join these nodes, or null when it can. */
  memberProblem(a, b, materialId) {
    const mat = MATERIALS[materialId];
    if (!mat) return 'not a member part';
    if (a.id === b.id) return 'same node';
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > mat.maxLength + 1e-6) return `too long (max ${mat.maxLength} m)`;
    if (mat.minLength && len < mat.minLength - 1e-6) return `too short (min ${mat.minLength} m)`;
    if (len < 0.45) return 'too short';
    if (this.memberBetween(a.id, b.id)) return 'already joined';
    if (a.anchor && b.anchor) return 'anchors are fixed already';
    return null;
  }

  addMember(aId, bId, material) {
    const m = { id: this.nextId++, a: aId, b: bId, material };
    this.members.push(m);
    return m;
  }

  removeMember(id) {
    this.members = this.members.filter((m) => m.id !== id || m.locked);
    this.pruneLooseNodes();
  }

  /** Delete a node with its members and parts; anchors, mounts and locked buildings stay. */
  removeNode(id) {
    const n = this.node(id);
    if (!n || n.anchor || n.mount || n.locked) return false;
    this.members = this.members.filter((m) => m.a !== id && m.b !== id);
    this.parts = this.parts.filter((p) => p.node !== id);
    this.nodes = this.nodes.filter((x) => x.id !== id);
    this.pruneLooseNodes();
    return true;
  }

  /** Nodes no member, part or contract needs are dropped. */
  pruneLooseNodes() {
    const used = new Set();
    for (const m of this.members) {
      used.add(m.a);
      used.add(m.b);
    }
    for (const p of this.parts) used.add(p.node);
    this.nodes = this.nodes.filter((n) => n.anchor || n.mount || n.locked || used.has(n.id));
  }

  partOn(nodeId) {
    return this.parts.find((p) => p.node === nodeId) ?? null;
  }

  attachPart(nodeId, part) {
    const n = this.node(nodeId);
    if (!n || n.anchor || this.partOn(nodeId)) return null;
    const p = { id: this.nextId++, node: nodeId, part };
    this.parts.push(p);
    return p;
  }

  removePart(id) {
    this.parts = this.parts.filter((p) => p.id !== id);
    this.pruneLooseNodes();
  }

  /** Total price and a breakdown by material or part id. */
  cost(upgrades = null) {
    const byPart = {};
    let total = 0;
    for (const m of this.members) {
      if (m.locked) continue;
      const c = memberCost(m.material, this.length(m), upgrades);
      byPart[m.material] = (byPart[m.material] ?? 0) + c;
      total += c;
    }
    for (const p of this.parts) {
      const c = NODE_PARTS[p.part]?.cost ?? 0;
      byPart[p.part] = (byPart[p.part] ?? 0) + c;
      total += c;
    }
    return { total, byPart };
  }

  /** How many of each tool the design uses. */
  counts() {
    const c = {};
    for (const m of this.members) if (!m.locked) c[m.material] = (c[m.material] ?? 0) + 1;
    for (const p of this.parts) c[p.part] = (c[p.part] ?? 0) + 1;
    return c;
  }
}
