// The blueprint editor: snap the pointer to the 0.5 m grid, chain members from node to node,
// refuse ones that are too long or outside the build zone, mount wheels and balloons on nodes,
// delete with the right button, and keep undo and redo stacks of whole blueprints.

import { closestOnSegment } from '../core/vec2.js';
import { MATERIALS, NODE_PARTS, memberCost } from '../parts/materials.js';
import { Blueprint, GRID_STEP } from './blueprint.js';

export class BlueprintEditor {
  constructor(contract, blueprint = null, upgrades = new Set()) {
    this.contract = contract;
    this.blueprint = blueprint ?? Blueprint.fromContract(contract);
    this.upgrades = upgrades;
    this.tool = contract.tools[0];
    this.snapOn = true;
    this.cursor = { x: 0, y: 0 };
    this.start = null; // node the member being drawn starts from: {id} or {x, y} for a new node
    this.hoverNode = null;
    this.hoverMember = null;
    this.undoStack = [];
    this.redoStack = [];
    this.message = null;
    this.messageTime = 0;
  }

  selectTool(id) {
    if (!this.contract.tools.includes(id)) return false;
    this.tool = id;
    if (NODE_PARTS[id]) this.start = null;
    return true;
  }

  isMemberTool() {
    return Boolean(MATERIALS[this.tool]);
  }

  inZone(x, y) {
    const z = this.contract.build;
    return x >= z.minX - 1e-6 && x <= z.maxX + 1e-6 && y >= z.minY - 1e-6 && y <= z.maxY + 1e-6;
  }

  pointer(wx, wy) {
    const x = this.snapOn ? Math.round(wx / GRID_STEP) * GRID_STEP : wx;
    const y = this.snapOn ? Math.round(wy / GRID_STEP) * GRID_STEP : wy;
    this.cursor = { x, y, rawX: wx, rawY: wy };
    this.hoverNode = this.blueprint.nodeNear(wx, wy, 0.32);
    this.hoverMember = this.hoverNode ? null : this.memberNear(wx, wy, 0.22);
  }

  memberNear(x, y, radius) {
    let best = null;
    let bestD = radius * radius;
    for (const m of this.blueprint.members) {
      const a = this.blueprint.node(m.a);
      const b = this.blueprint.node(m.b);
      const q = closestOnSegment(x, y, a.x, a.y, b.x, b.y);
      if (q.d2 < bestD) {
        best = m;
        bestD = q.d2;
      }
    }
    return best;
  }

  /** The point a member would end at: a hovered node, else the snapped cursor. */
  target() {
    if (this.hoverNode) return { id: this.hoverNode.id, x: this.hoverNode.x, y: this.hoverNode.y };
    return { id: null, x: this.cursor.x, y: this.cursor.y };
  }

  /** What placing now would do: a member's ends, length, price and any problem. */
  preview() {
    if (!this.isMemberTool() || !this.start) return null;
    const a = this.start;
    const b = this.target();
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const mat = MATERIALS[this.tool];
    let problem = null;
    if (!this.inZone(b.x, b.y)) problem = 'outside the build zone';
    else {
      const na = a.id ? this.blueprint.node(a.id) : { id: -1, x: a.x, y: a.y };
      const nb = b.id ? this.blueprint.node(b.id) : { id: -2, x: b.x, y: b.y };
      problem = this.blueprint.memberProblem(na, nb, this.tool);
    }
    return { a, b, length: len, cost: memberCost(this.tool, len, this.upgrades), problem, material: mat };
  }

  snapshot() {
    this.undoStack.push(JSON.stringify(this.blueprint.toJSON()));
    if (this.undoStack.length > 120) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  undo() {
    const s = this.undoStack.pop();
    if (!s) return false;
    this.redoStack.push(JSON.stringify(this.blueprint.toJSON()));
    this.blueprint = Blueprint.fromJSON(JSON.parse(s));
    this.start = null;
    return true;
  }

  redo() {
    const s = this.redoStack.pop();
    if (!s) return false;
    this.undoStack.push(JSON.stringify(this.blueprint.toJSON()));
    this.blueprint = Blueprint.fromJSON(JSON.parse(s));
    this.start = null;
    return true;
  }

  say(msg, time) {
    this.message = msg;
    this.messageTime = time;
  }

  /** Left click: start, extend or finish a member, or mount a node part. Returns an event name. */
  click(time = 0) {
    const t = this.target();
    if (NODE_PARTS[this.tool]) {
      if (!this.hoverNode) {
        this.say(`Click a node to mount the ${NODE_PARTS[this.tool].short.toLowerCase()}`, time);
        return 'refused';
      }
      if (this.hoverNode.anchor) {
        this.say('Anchors are bolted to rock: pick a free node', time);
        return 'refused';
      }
      if (this.blueprint.partOn(this.hoverNode.id)) {
        this.say('That node already carries a part', time);
        return 'refused';
      }
      this.snapshot();
      this.blueprint.attachPart(this.hoverNode.id, this.tool);
      return 'mounted';
    }
    if (!this.start) {
      if (!this.inZone(t.x, t.y)) {
        this.say('Build inside the dashed zone', time);
        return 'refused';
      }
      this.start = t;
      return 'started';
    }
    const p = this.preview();
    if (p.problem) {
      this.say(`Can't place: ${p.problem}`, time);
      return 'refused';
    }
    this.snapshot();
    const a = p.a.id ? this.blueprint.node(p.a.id) : this.blueprint.nodeNear(p.a.x, p.a.y, 0.01) ?? this.blueprint.addNode(p.a.x, p.a.y);
    const b = p.b.id ? this.blueprint.node(p.b.id) : this.blueprint.nodeNear(p.b.x, p.b.y, 0.01) ?? this.blueprint.addNode(p.b.x, p.b.y);
    this.blueprint.addMember(a.id, b.id, this.tool);
    this.start = { id: b.id, x: b.x, y: b.y };
    return 'placed';
  }

  /** Right click: cancel the chain, else delete what is under the pointer. */
  rightClick(time = 0) {
    if (this.start) {
      this.start = null;
      return 'cancelled';
    }
    if (this.hoverNode) {
      const part = this.blueprint.partOn(this.hoverNode.id);
      if (part) {
        this.snapshot();
        this.blueprint.removePart(part.id);
        return 'deleted';
      }
      if (this.hoverNode.anchor || this.hoverNode.mount || this.hoverNode.locked) {
        this.say('Anchors, mounts and old buildings stay put', time);
        return 'refused';
      }
      this.snapshot();
      this.blueprint.removeNode(this.hoverNode.id);
      this.hoverNode = null;
      return 'deleted';
    }
    if (this.hoverMember) {
      if (this.hoverMember.locked) {
        this.say('The old building only comes down with charges', time);
        return 'refused';
      }
      this.snapshot();
      this.blueprint.removeMember(this.hoverMember.id);
      this.hoverMember = null;
      return 'deleted';
    }
    return 'none';
  }

  clearAll() {
    this.snapshot();
    this.blueprint = Blueprint.fromContract(this.contract);
    this.start = null;
  }

  load(blueprint) {
    this.snapshot();
    this.blueprint = blueprint.clone();
    this.start = null;
  }
}
