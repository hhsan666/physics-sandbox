// The force overlay of a test: the members carrying the most stress get arrows along their axis,
// pointing out for a pull (tension) and in for a push (compression), and a tag with the force in
// kilonewtons; every loaded wheel shows the weight it puts on the deck as a downward arrow.

import { INK, PAPER, bodyFont, headFont, stressColor } from './palette.js';

const MAX_TAGS = 2;

/** The part of the screen the HUD panels leave clear: tags are only placed where they can be read. */
const CLEAR = { x0: 330, x1: 850, y0: 120, y1: 458 };

function onClearScreen(x, y) {
  return x > CLEAR.x0 && x < CLEAR.x1 && y > CLEAR.y0 && y < CLEAR.y1;
}

/** The vehicle's outline on screen, so tags can keep clear of the star of the scene. */
function vehicleBox(cam, vehicle) {
  if (!vehicle) return null;
  const pts = [...vehicle.chassis, ...vehicle.posts, ...vehicle.crates.flatMap((c) => c.corners)].filter((p) => p.alive);
  if (!pts.length) return null;
  const xs = pts.map((p) => cam.sx(p.x));
  const ys = pts.map((p) => cam.sy(p.y));
  return { x0: Math.min(...xs) - 12, x1: Math.max(...xs) + 12, y0: Math.min(...ys) - 40, y1: Math.max(...ys) + 30 };
}

export function drawForceOverlay(ctx, cam, rig, opts = {}) {
  const members = rig.memberList.filter((j) => {
    if (j.broken || j.stub || j.stress < 0.5 || !Number.isFinite(j.force)) return false;
    return onClearScreen(cam.sx(j.midX()), cam.sy(j.midY()));
  });
  members.sort((a, b) => b.stress - a.stress);
  const shown = members.slice(0, opts.max ?? MAX_TAGS);
  const box = vehicleBox(cam, rig.vehicle);
  // Tags already placed; the vehicle's box counts as one so nothing is written over it.
  const placed = box ? [{ box }] : [];
  for (const j of shown) drawMemberForce(ctx, cam, j, placed);
  // Fresh snaps: the force each member carried at the instant it broke.
  if (opts.run) {
    const now = opts.run.time;
    const recent = opts.run.world.fracture.events.filter((e) => !e.stub && Math.abs(e.force) >= 100 && now - e.time < 1.6 && onClearScreen(cam.sx(e.x), cam.sy(e.y)));
    for (const e of recent.slice(-3)) drawSnapForce(ctx, cam, e, placed);
  }
  if (rig.vehicle) {
    drawWeight(ctx, cam, rig.vehicle);
    for (const w of rig.vehicle.wheels) if (w.alive && w.wheel.grounded && w.wheel.load > 200) drawWheelLoad(ctx, cam, w);
  }
  for (const w of rig.wheels) if (w.alive && w.wheel.grounded && w.wheel.load > 200) drawWheelLoad(ctx, cam, w);
}

function overlaps(placed, tx, ty, w, h) {
  return placed.some((p) => {
    const b = p.box ?? { x0: p.x, x1: p.x + p.w, y0: p.y, y1: p.y + p.h };
    return tx < b.x1 && tx + w > b.x0 && ty < b.y1 && ty + h > b.y0;
  });
}

/**
 * A free spot for a w x h tag near (tx, ty): where it wants to be, else beside the vehicle (right,
 * then left), else stepped down; null when none stays on the clear part of the screen.
 */
function findSpot(placed, tx, ty, w, h) {
  const box = placed.find((p) => p.box)?.box;
  const tries = [[tx, ty]];
  if (box) tries.push([box.x1 + 6, ty], [box.x0 - w - 6, ty], [box.x1 + 6, ty - 26], [box.x0 - w - 6, ty - 26]);
  for (let k = 1; k <= 3; k++) tries.push([tx, ty + 26 * k], [tx, ty - 26 * k]);
  for (const [x, y] of tries) {
    if (x < CLEAR.x0 - 20 || x + w > CLEAR.x1 + 20 || y < CLEAR.y0 || y + h > CLEAR.y1 + 14) continue;
    if (!overlaps(placed, x, y, w, h)) return { x, y };
  }
  return null;
}

/** A red tag where a member just snapped: which way it was loaded and how hard. */
function drawSnapForce(ctx, cam, e, placed) {
  const x = cam.sx(e.x);
  const y = cam.sy(e.y);
  const str = `SNAP · ${e.force >= 0 ? 'PULL' : 'PUSH'} ${(Math.abs(e.force) / 1000).toFixed(1)} kN`;
  ctx.save();
  ctx.font = headFont(11);
  const w = ctx.measureText(str).width + 16;
  const spot = findSpot(placed, Math.min(x + 14, CLEAR.x1 - w), y + 10, w, 22);
  if (!spot) {
    ctx.restore();
    return;
  }
  const tx = spot.x;
  const ty = spot.y;
  placed.push({ x: tx, y: ty, w, h: 22 });
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tx, ty + 10);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(tx - 2, ty - 2, w + 4, 24, 7);
  ctx.fill();
  ctx.fillStyle = '#ff5a4a';
  ctx.beginPath();
  ctx.roundRect(tx, ty, w, 20, 6);
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, tx + 8, ty + 10.5);
  ctx.restore();
}

/** The vehicle's weight, cargo included, as a heavy arrow from its centre of mass. */
function drawWeight(ctx, cam, vehicle) {
  const parts = [...vehicle.chassis, ...vehicle.wheels, ...vehicle.crates.flatMap((c) => c.corners)].filter((p) => p.alive);
  if (!parts.length) return;
  let m = 0;
  let x = 0;
  let y = 0;
  for (const p of parts) {
    m += p.mass;
    x += p.x * p.mass;
    y += p.y * p.mass;
  }
  const sx = cam.sx(x / m);
  const sy = cam.sy(y / m);
  if (!onClearScreen(sx, sy)) return;
  const kn = (m * 9.81) / 1000;
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = INK;
  ctx.fillRect(sx - 6, sy, 12, 50);
  arrowHead(ctx, sx, sy + 72, Math.PI / 2, 22);
  ctx.fillStyle = '#8fe3ff';
  ctx.fillRect(sx - 3, sy + 2, 6, 48);
  arrowHead(ctx, sx, sy + 67, Math.PI / 2, 15);
  ctx.globalAlpha = 1;
  ctx.font = headFont(12);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  const str = `WEIGHT ${kn.toFixed(1)} kN`;
  ctx.strokeText(str, sx + 14, sy + 66);
  ctx.fillStyle = '#8fe3ff';
  ctx.fillText(str, sx + 14, sy + 66);
  ctx.restore();
}

function arrowHead(ctx, x, y, angle, size) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - Math.cos(angle - 0.5) * size, y - Math.sin(angle - 0.5) * size);
  ctx.lineTo(x - Math.cos(angle + 0.5) * size, y - Math.sin(angle + 0.5) * size);
  ctx.closePath();
  ctx.fill();
}

function drawMemberForce(ctx, cam, j, placed) {
  const ax = cam.sx(j.a.x);
  const ay = cam.sy(j.a.y);
  const bx = cam.sx(j.b.x);
  const by = cam.sy(j.b.y);
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 18) return;
  const ux = (bx - ax) / len;
  const uy = (by - ay) / len;
  const pull = j.force >= 0;
  const color = stressColor(j.stress);
  const reach = Math.min(len * 0.42, 46);
  ctx.save();
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    // A pull stretches outward from the middle; a push squeezes in toward it.
    const x0 = mx + ux * s * (pull ? 8 : reach);
    const y0 = my + uy * s * (pull ? 8 : reach);
    const x1 = mx + ux * s * (pull ? reach : 8);
    const y1 = my + uy * s * (pull ? reach : 8);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.fillStyle = INK;
    arrowHead(ctx, x1 + (x1 - x0) / Math.hypot(x1 - x0, y1 - y0 || 1) * 3, y1 + (y1 - y0) / Math.hypot(x1 - x0, y1 - y0 || 1) * 3, Math.atan2(y1 - y0, x1 - x0), 12);
    ctx.fillStyle = color;
    arrowHead(ctx, x1, y1, Math.atan2(y1 - y0, x1 - x0), 9);
  }
  // Tag beside the member, nudged away from tags already placed and from the vehicle.
  const label = `${pull ? 'PULL' : 'PUSH'} ${(Math.abs(j.force) / 1000).toFixed(1)} kN`;
  ctx.font = headFont(11);
  const w = ctx.measureText(label).width + 44;
  const spot = findSpot(placed, mx - w / 2, my - 30, w, 22);
  if (!spot) {
    ctx.restore();
    return;
  }
  const tx = spot.x;
  const ty = spot.y;
  placed.push({ x: tx, y: ty, w, h: 22 });
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(tx - 2, ty - 2, w + 4, 24, 7);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(tx, ty, w, 20, 6);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, tx + 7, ty + 10.5);
  ctx.font = bodyFont(9, 900);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(j.stress * 100)}%`, tx + w - 5, ty + 10.5);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(mx, ty + 20);
  ctx.lineTo(mx, my - 4);
  ctx.stroke();
  ctx.restore();
}

function drawWheelLoad(ctx, cam, hub) {
  const r = hub.wheel.radius * cam.zoom;
  const x = cam.sx(hub.x);
  const y = cam.sy(hub.y) + r;
  const kn = hub.wheel.load / 1000;
  const h = Math.min(46, 14 + kn * 5);
  ctx.save();
  ctx.fillStyle = INK;
  ctx.fillRect(x - 4, y + 2, 8, h);
  arrowHead(ctx, x, y + h + 14, Math.PI / 2, 14);
  ctx.fillStyle = '#ffcf5a';
  ctx.fillRect(x - 2, y + 3, 4, h);
  arrowHead(ctx, x, y + h + 11, Math.PI / 2, 10);
  ctx.font = headFont(10);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  const str = `${kn.toFixed(1)} kN`;
  ctx.strokeText(str, x + 7, y + h * 0.6);
  ctx.fillStyle = PAPER;
  ctx.fillText(str, x + 7, y + h * 0.6);
  ctx.restore();
}
