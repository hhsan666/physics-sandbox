// Screenshot scenes are played, not staged. A ShotPlayer feeds the game the keys, clicks, wheel
// notches and pointer moves a player makes, one frame at a time at 60 frames a second, from a
// fresh start; nothing is set behind the game's back. Whatever the last frame shows is what a
// person pressing the same keys at the same moments would see.

import { TOOL_KEYS } from '../parts/materials.js';

const FRAME = 1 / 60;

/** Stands in for the keyboard and mouse: events are queued by the script, drained by the game. */
export class ScriptedInput {
  constructor() {
    this.mouse = { x: -100, y: -100, inside: true };
    this.events = [];
    this.held = new Set();
  }

  drain() {
    const out = this.events;
    this.events = [];
    return out;
  }

  isHeld(code) {
    return this.held.has(code);
  }
}

export class ShotPlayer {
  constructor(app) {
    this.app = app;
    this.input = new ScriptedInput();
    app.input = this.input;
    this.frameCount = 0;
  }

  /** Let n frames pass. */
  frames(n = 1) {
    for (let i = 0; i < n; i++) {
      this.app.update(FRAME);
      this.frameCount++;
    }
  }

  key(code, ctrl = false) {
    this.input.events.push({ type: 'key', code, key: code, ctrl, shift: false });
    this.frames(1);
  }

  /** Move the pointer over a world point, as the player's hand would. */
  moveWorld(x, y) {
    const cam = this.app.camera;
    this.input.mouse = { x: cam.sx(x), y: cam.sy(y), inside: true };
    this.frames(1);
  }

  click(button = 'left') {
    const m = this.input.mouse;
    this.input.events.push({ type: button === 'right' ? 'rightclick' : 'click', x: m.x, y: m.y, shift: false });
    this.frames(1);
  }

  clickWorld(x, y, button = 'left') {
    this.moveWorld(x, y);
    this.click(button);
  }

  /** Right-click open sky: ends a chain of members without deleting anything. */
  cancelChain() {
    this.input.mouse = { x: 40, y: 160, inside: true };
    this.frames(1);
    this.click('right');
  }

  /** Click an on-screen button by its id, where the last drawn frame put it. */
  clickButton(id) {
    this.app.render();
    const hit = this.app.ui.hits.find((h) => h.id === id);
    if (!hit) throw new Error(`no button ${id} on screen`);
    this.input.mouse = { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2, inside: true };
    this.frames(1);
    this.click();
  }

  wheel(delta, notches = 1) {
    for (let i = 0; i < notches; i++) {
      this.input.events.push({ type: 'wheel', delta, x: this.input.mouse.x, y: this.input.mouse.y });
      this.frames(1);
    }
  }

  /** Draw members one by one: [[ax, ay], [bx, by], tool]. */
  drawMembers(members) {
    let tool = null;
    for (const [a, b, t] of members) {
      if (t !== tool) {
        this.key(TOOL_KEYS[t]);
        tool = t;
      }
      this.clickWorld(a[0], a[1]);
      this.clickWorld(b[0], b[1]);
      this.cancelChain();
    }
  }

  /** Mount a part (wheel, balloon, charge) on the node at a world point. */
  mount(x, y, tool) {
    this.key(TOOL_KEYS[tool]);
    this.clickWorld(x, y);
  }

  /** Let frames pass until the condition holds (or give up after `max`). */
  until(condition, max = 60 * 60) {
    for (let i = 0; i < max && !condition(this.app); i++) this.frames(1);
    return condition(this.app);
  }

  /** Run a test to its results, answering a Crisis Call with `choiceKey` after `delay` frames. */
  testToResults(choiceKey = null, delay = 30) {
    this.key('Space');
    let seen = 0;
    for (let i = 0; i < 60 * 80 && this.app.screen === 'test'; i++) {
      const crisis = this.app.run?.crisis.active;
      seen = crisis ? seen + 1 : 0;
      if (crisis && choiceKey && seen === delay) this.key(choiceKey);
      else this.frames(1);
    }
    return this.app.screen === 'results';
  }
}

/** A Warren truss as the member list a player clicks in: deck, then diagonals, then top chord. */
export function warrenMembers(x0, x1, panels, h, deck = 'road', chord = 'wood', web = 'wood') {
  const dx = (x1 - x0) / panels;
  const out = [];
  for (let i = 0; i < panels; i++) out.push([[x0 + i * dx, 0], [x0 + (i + 1) * dx, 0], deck]);
  for (let i = 0; i < panels; i++) {
    const top = [x0 + (i + 0.5) * dx, h];
    out.push([[x0 + i * dx, 0], top, web], [top, [x0 + (i + 1) * dx, 0], web]);
  }
  for (let i = 0; i < panels - 1; i++) out.push([[x0 + (i + 0.5) * dx, h], [x0 + (i + 1.5) * dx, h], chord]);
  return out;
}
