// The build toolbar along the bottom of the screen: one slot per part the contract allows, each
// with its key, icon, name, price and how many the design uses, the selected slot raised. Below
// it runs the strip of control keys. In a test the bar stays visible, dimmed.

import { MATERIALS, NODE_PARTS, TOOL_ORDER, toolInfo } from '../parts/materials.js';
import { BRASS, INK, PAPER, bodyFont, headFont } from '../render/palette.js';
import { VIEW_H, VIEW_W } from '../render/camera.js';
import { keyCap, roundRect } from '../ui/widgets.js';

export const TOOLBAR_H = 66;
export const KEYSTRIP_H = 24;
export const TOOLBAR_Y = VIEW_H - TOOLBAR_H - KEYSTRIP_H;

export function toolsFor(contract) {
  return TOOL_ORDER.filter((id) => contract.tools.includes(id));
}

export function priceLabel(id) {
  const m = MATERIALS[id];
  if (m) return m.flatCost ? `$${m.flatCost}` : `$${m.costPerMetre}/m`;
  const p = NODE_PARTS[id];
  return p ? `$${p.cost}` : '';
}

/** Draw the toolbar; returns the slot rectangles for hit testing. */
export function drawToolbar(ctx, ui, contract, selected, counts, opts = {}) {
  const tools = toolsFor(contract);
  const y = TOOLBAR_Y;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.78;
  const bar = ctx.createLinearGradient(0, y, 0, y + TOOLBAR_H);
  bar.addColorStop(0, '#3b2c3f');
  bar.addColorStop(1, '#241b28');
  ctx.fillStyle = bar;
  ctx.fillRect(0, y, VIEW_W, TOOLBAR_H);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, y, VIEW_W, 2);
  ctx.fillStyle = PAPER;
  ctx.font = headFont(11);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.title ?? 'PARTS', 12, y + 8);
  ctx.fillStyle = 'rgba(251,243,228,0.6)';
  ctx.font = bodyFont(10, 700);
  ctx.fillText(opts.subtitle ?? `${tools.length} types`, 12, y + 24);
  const slotW = Math.min(96, (VIEW_W - 250) / tools.length);
  const x0 = 96;
  tools.forEach((id, i) => {
    const info = toolInfo(id);
    const x = x0 + i * slotW;
    const sel = id === selected;
    const sy = sel ? y + 3 : y + 7;
    const hover = ui.register(`tool:${id}`, x + 2, y + 4, slotW - 4, TOOLBAR_H - 8, id);
    roundRect(ctx, x + 2, sy, slotW - 4, TOOLBAR_H - 10, 8);
    ctx.fillStyle = sel ? '#fbf3e4' : hover ? 'rgba(251,243,228,0.22)' : 'rgba(251,243,228,0.1)';
    ctx.fill();
    ctx.strokeStyle = sel ? BRASS : 'rgba(251,243,228,0.25)';
    ctx.lineWidth = sel ? 3 : 1;
    ctx.stroke();
    drawToolIcon(ctx, id, x + 22, sy + 22, sel);
    ctx.fillStyle = sel ? INK : PAPER;
    ctx.font = headFont(10);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(info.short, x + 40, sy + 7);
    ctx.font = bodyFont(10, 700);
    ctx.fillStyle = sel ? '#6b4a1a' : BRASS;
    ctx.fillText(priceLabel(id), x + 40, sy + 21);
    const n = counts[id] ?? 0;
    ctx.fillStyle = sel ? '#3a5b7a' : 'rgba(251,243,228,0.75)';
    ctx.fillText(`×${n}`, x + 40, sy + 35);
    // Key number badge.
    ctx.fillStyle = sel ? BRASS : 'rgba(0,0,0,0.45)';
    roundRect(ctx, x + 6, sy + 38, 14, 14, 3);
    ctx.fill();
    ctx.fillStyle = sel ? INK : PAPER;
    ctx.font = bodyFont(10, 900);
    ctx.textAlign = 'center';
    ctx.fillText(info.key, x + 13, sy + 40);
  });
  ctx.restore();
  drawKeyStrip(ctx, opts.keys ?? DEFAULT_KEYS);
}

export const DEFAULT_KEYS = [
  ['1-9', 'part'], ['LMB', 'place'], ['RMB', 'delete'], ['Ctrl+Z', 'undo'], ['Ctrl+Y', 'redo'],
  ['G', 'grid'], ['SPACE', 'test'], ['S', 'slow-mo'], ['P', 'pause'], ['R', 'reset'], ['ESC', 'menu'],
];

export function drawKeyStrip(ctx, keys) {
  const y = VIEW_H - KEYSTRIP_H;
  ctx.fillStyle = '#17121a';
  ctx.fillRect(0, y, VIEW_W, KEYSTRIP_H);
  let x = 10;
  for (const [k, label] of keys) {
    const w = keyCap(ctx, x, y + 3, k, 10);
    ctx.fillStyle = 'rgba(251,243,228,0.85)';
    ctx.font = bodyFont(10, 700);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w + 4, y + KEYSTRIP_H / 2 + 1);
    x += w + ctx.measureText(label).width + 14;
  }
}

/** Small pictogram of a part, centred at (cx, cy). */
export function drawToolIcon(ctx, id, cx, cy, selected = false) {
  const m = MATERIALS[id];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  if (m && !m.thrust) {
    ctx.rotate(-0.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = m.rope ? 6 : id === 'road' || id === 'ironroad' ? 12 : 10;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.strokeStyle = m.color;
    ctx.lineWidth -= 4;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.strokeStyle = m.dark;
    ctx.lineWidth = 1.5;
    if (m.rope) ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (id === 'thruster') {
    ctx.fillStyle = INK;
    ctx.fillRect(-11, -6, 20, 12);
    ctx.fillStyle = m.color;
    ctx.fillRect(-9, -4, 16, 8);
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath();
    ctx.moveTo(-11, -4);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-11, 4);
    ctx.fill();
  } else if (id === 'wheel') {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a04a';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'balloon') {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a03d';
    ctx.beginPath();
    ctx.ellipse(0, -2, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(0, 15);
    ctx.stroke();
  }
  ctx.restore();
}
