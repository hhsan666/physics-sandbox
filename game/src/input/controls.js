// Keyboard and mouse. Pointer positions are converted from the letterboxed canvas to the 1024 x
// 640 logical screen; presses are queued as events the game handles once per frame, so input
// never lands in the middle of a physics step.

import { VIEW_H, VIEW_W } from '../render/camera.js';

export class InputController {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouse = { x: -100, y: -100, inside: false };
    this.events = [];
    this.held = new Set();
    this.dragging = false;
    this.dragStart = null;
    this.attach();
  }

  toLogical(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * VIEW_W, y: ((clientY - r.top) / r.height) * VIEW_H };
  }

  attach() {
    const c = this.canvas;
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('mousemove', (e) => {
      const p = this.toLogical(e.clientX, e.clientY);
      if (this.dragging && this.dragStart) this.events.push({ type: 'drag', dx: p.x - this.mouse.x, dy: p.y - this.mouse.y });
      this.mouse = { ...p, inside: true };
    });
    c.addEventListener('mouseleave', () => {
      this.mouse.inside = false;
    });
    c.addEventListener('mousedown', (e) => {
      const p = this.toLogical(e.clientX, e.clientY);
      this.mouse = { ...p, inside: true };
      if (e.button === 1) {
        this.dragging = true;
        this.dragStart = p;
        e.preventDefault();
        return;
      }
      this.events.push({ type: e.button === 2 ? 'rightclick' : 'click', x: p.x, y: p.y, shift: e.shiftKey });
    });
    window.addEventListener('mouseup', () => {
      this.dragging = false;
      this.dragStart = null;
    });
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.events.push({ type: 'wheel', delta: Math.sign(e.deltaY), x: this.mouse.x, y: this.mouse.y });
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.repeat && !e.code.startsWith('Arrow')) return;
      this.held.add(e.code);
      this.events.push({ type: 'key', code: e.code, key: e.key, ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey });
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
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
