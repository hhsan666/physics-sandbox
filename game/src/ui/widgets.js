// Immediate-mode canvas widgets shared by every screen: inked panels, outlined titles, bars,
// star rows, key caps and buttons. Buttons register their rectangles each frame so a click can be
// matched to the button under the pointer.

import { BRASS, INK, PANEL, PAPER, bodyFont, headFont } from '../render/palette.js';

export class UiLayer {
  constructor() {
    this.hits = [];
    this.hover = null;
    this.mouse = { x: -1, y: -1 };
  }

  beginFrame(mouse) {
    this.hits.length = 0;
    this.mouse = mouse;
  }

  register(id, x, y, w, h, data = null) {
    this.hits.push({ id, x, y, w, h, data });
    return this.mouse.x >= x && this.mouse.x <= x + w && this.mouse.y >= y && this.mouse.y <= y + h;
  }

  hitAt(px, py) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) return h;
    }
    return null;
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A dark rounded panel with a brass hairline, optionally titled. */
export function panel(ctx, x, y, w, h, title = null, opts = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, opts.radius ?? 10);
  ctx.fillStyle = opts.fill ?? PANEL;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, opts.radius ?? 10);
  ctx.strokeStyle = opts.border ?? 'rgba(227, 176, 75, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = opts.titleColor ?? BRASS;
    ctx.font = headFont(opts.titleSize ?? 12, 900);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 10, y + 7);
  }
}

/** Text with an ink outline: readable over sky, rock and smoke. */
export function outlinedText(ctx, text, x, y, font, fill = PAPER, outline = INK, width = 4, align = 'left', baseline = 'alphabetic') {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = width;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function text(ctx, str, x, y, size = 12, color = PAPER, weight = 600, align = 'left', baseline = 'alphabetic') {
  ctx.font = bodyFont(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y);
}

/** A horizontal meter; value and max in the same unit. */
export function meter(ctx, x, y, w, h, value, max, color, back = 'rgba(255,255,255,0.12)') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = back;
  ctx.fill();
  const f = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  if (f > 0) {
    roundRect(ctx, x, y, Math.max(h, w * f), h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** A five-point star. */
export function star(ctx, cx, cy, r, filled, color = BRASS) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? color : 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, r * 0.18);
  ctx.stroke();
}

export function stars(ctx, x, y, r, count, total = 3, gap = 2.3) {
  for (let i = 0; i < total; i++) star(ctx, x + i * r * gap, y, r, i < count);
}

/** A keyboard key cap with its label, returns the width used. */
export function keyCap(ctx, x, y, label, size = 11) {
  ctx.font = bodyFont(size, 800);
  const w = Math.max(size + 8, ctx.measureText(label).width + 10);
  roundRect(ctx, x, y, w, size + 8, 4);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + (size + 8) / 2 + 0.5);
  return w;
}

/** A clickable button; returns whether the pointer is over it. */
export function button(ctx, ui, id, x, y, w, h, label, opts = {}) {
  const hover = ui.register(id, x, y, w, h, opts.data ?? null);
  roundRect(ctx, x, y, w, h, opts.radius ?? 8);
  ctx.fillStyle = opts.fill ?? (hover ? '#ffd476' : BRASS);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = opts.color ?? INK;
  ctx.font = headFont(opts.size ?? 14, 900);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  return hover;
}

/** Word-wrap a string to lines no wider than maxW at the current font. */
export function wrap(ctx, str, maxW) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** A speech bubble with a tail pointing left toward a portrait. */
export function speechBubble(ctx, x, y, w, str, size = 13) {
  ctx.font = bodyFont(size, 700);
  const lines = wrap(ctx, str, w - 20);
  const h = lines.length * (size + 4) + 14;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 1, y + 14);
  ctx.lineTo(x - 10, y + 20);
  ctx.lineTo(x + 1, y + 26);
  ctx.closePath();
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + 14);
  ctx.lineTo(x - 10, y + 20);
  ctx.lineTo(x, y + 26);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x + 10, y + 8 + i * (size + 4)));
  return h;
}
