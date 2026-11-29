// Drawing the clients' machines: the tram or engine body laid over its chassis particles (cab,
// windows, chimney, trim and name board), wheels with turning spokes, stencilled cargo crates,
// the weather probe pod and the Gullpoint lamp with its beam.

import { INK, bodyFont, headFont } from './palette.js';

const CRATE_LABELS = { ferryTram: 'SALT', teaTram: 'TEA', ironEngine: 'COAL' };

function frameOf(cam, a, b) {
  const x0 = cam.sx(a.x);
  const y0 = cam.sy(a.y);
  const x1 = cam.sx(b.x);
  const y1 = cam.sy(b.y);
  return { x0, y0, ang: Math.atan2(y1 - y0, x1 - x0), len: Math.hypot(x1 - x0, y1 - y0) };
}

export function drawVehicle(ctx, cam, vehicle, time = 0) {
  const [bl, br, tl] = vehicle.chassis;
  if (!bl.alive && !br.alive) return;
  const spec = vehicle.spec;
  const f = frameOf(cam, bl, br);
  const z = cam.zoom;
  const L = f.len;
  const H = Math.hypot(cam.sx(tl.x) - cam.sx(bl.x), cam.sy(tl.y) - cam.sy(bl.y));
  ctx.save();
  ctx.translate(f.x0, f.y0);
  ctx.rotate(f.ang);
  ctx.lineJoin = 'round';
  // Undercarriage.
  ctx.fillStyle = '#2a2530';
  ctx.fillRect(-0.1 * z, -0.12 * z, L + 0.2 * z, 0.3 * z);
  // Body panel.
  const top = -H;
  ctx.fillStyle = INK;
  ctx.fillRect(-0.06 * z - 2, top - 2, L + 0.12 * z + 4, H - 0.05 * z + 4);
  ctx.fillStyle = spec.paint;
  ctx.fillRect(-0.06 * z, top, L + 0.12 * z, H - 0.05 * z);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-0.06 * z, top, L + 0.12 * z, H * 0.22);
  ctx.fillStyle = spec.trim;
  ctx.fillRect(-0.06 * z, top + H * 0.55, L + 0.12 * z, H * 0.12);
  // Rivet line.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let x = 0.15 * z; x < L; x += 0.35 * z) ctx.fillRect(x, top + H * 0.42, 2, 2);
  // Cab at the front (the right end) with a window and roof.
  const cabW = Math.min(1.1 * z, L * 0.3);
  ctx.fillStyle = INK;
  ctx.fillRect(L - cabW - 2, top - 0.75 * z - 2, cabW + 4, 0.78 * z + 2);
  ctx.fillStyle = spec.paint;
  ctx.fillRect(L - cabW, top - 0.75 * z, cabW, 0.78 * z);
  ctx.fillStyle = '#bfe3f0';
  ctx.fillRect(L - cabW + 0.14 * z, top - 0.6 * z, cabW - 0.28 * z, 0.4 * z);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillRect(L - cabW + 0.18 * z, top - 0.56 * z, 0.12 * z, 0.3 * z);
  ctx.fillStyle = spec.trim;
  ctx.fillRect(L - cabW - 0.12 * z, top - 0.86 * z, cabW + 0.24 * z, 0.14 * z);
  // Chimney with a brass band.
  const chX = spec.length > 4 ? L - cabW - 0.5 * z : L - cabW * 0.5;
  ctx.fillStyle = INK;
  ctx.fillRect(chX - 0.16 * z - 2, top - (spec.length > 4 ? 1.5 : 1.25) * z, 0.32 * z + 4, 0.5 * z);
  ctx.fillStyle = '#3b3440';
  ctx.fillRect(chX - 0.16 * z, top - (spec.length > 4 ? 1.48 : 1.23) * z, 0.32 * z, 0.48 * z);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(chX - 0.18 * z, top - (spec.length > 4 ? 1.12 : 0.9) * z, 0.36 * z, 0.08 * z);
  // Headlamp.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(L + 0.08 * z, top + H * 0.3, 0.12 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Name board.
  if (z > 18) {
    ctx.fillStyle = 'rgba(251,243,228,0.92)';
    ctx.font = bodyFont(Math.max(8, Math.round(z * 0.24)), 800);
    ctx.textBaseline = 'middle';
    ctx.fillText(spec.name.toUpperCase(), 0.12 * z, top + H * 0.3);
  }
  ctx.restore();
  for (const w of vehicle.wheels) if (w.alive) drawWheel(ctx, cam, w, 'spoked');
}

/** A wheel at its hub: tyre, rim and spokes turned by the wheel's angle. */
export function drawWheel(ctx, cam, hub, style = 'cog') {
  const r = hub.wheel.radius * cam.zoom;
  const x = cam.sx(hub.x);
  const y = cam.sy(hub.y);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-hub.wheel.angle);
  if (style === 'cog') {
    ctx.fillStyle = INK;
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.rotate((i / 10) * Math.PI * 2);
      ctx.fillRect(-r * 0.12, -r - 3, r * 0.24, r * 0.3);
      ctx.restore();
    }
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b3f47';
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = style === 'cog' ? '#b98a3e' : '#c9a04a';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a4020';
  ctx.lineWidth = Math.max(1.5, r * 0.1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCrate(ctx, cam, crate, label = 'CARGO') {
  const c = crate.corners;
  ctx.save();
  ctx.beginPath();
  c.forEach((p, i) => (i === 0 ? ctx.moveTo(cam.sx(p.x), cam.sy(p.y)) : ctx.lineTo(cam.sx(p.x), cam.sy(p.y))));
  ctx.closePath();
  ctx.fillStyle = '#c98f4f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  // Local frame from the bottom edge for planks and stencil.
  const x0 = cam.sx(c[0].x);
  const y0 = cam.sy(c[0].y);
  const ang = Math.atan2(cam.sy(c[1].y) - y0, cam.sx(c[1].x) - x0);
  const w = Math.hypot(cam.sx(c[1].x) - x0, cam.sy(c[1].y) - y0);
  const h = Math.hypot(cam.sx(c[3].x) - x0, cam.sy(c[3].y) - y0);
  ctx.translate(x0, y0);
  ctx.rotate(ang);
  ctx.strokeStyle = '#7a4f25';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -h / 3);
  ctx.lineTo(w, -h / 3);
  ctx.moveTo(0, (-2 * h) / 3);
  ctx.lineTo(w, (-2 * h) / 3);
  ctx.moveTo(2, -2);
  ctx.lineTo(w - 2, -h + 2);
  ctx.stroke();
  if (w > 22) {
    ctx.fillStyle = 'rgba(40, 20, 10, 0.75)';
    ctx.font = headFont(Math.round(h * 0.3));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, -h / 2);
  }
  ctx.restore();
}

/** The stencil on a vehicle's crates: what the client ships. */
export function crateLabel(vehicle) {
  return CRATE_LABELS[vehicle.spec.key] ?? 'CARGO';
}

/** The weather probe capsule between its two mount nodes. */
export function drawProbePod(ctx, cam, a, b, time = 0) {
  const f = frameOf(cam, a, b);
  const z = cam.zoom;
  ctx.save();
  ctx.translate(f.x0, f.y0);
  ctx.rotate(f.ang);
  const L = f.len;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(L / 2, -0.05 * z, L / 2 + 0.35 * z + 2, 0.42 * z + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f8f8a';
  ctx.beginPath();
  ctx.ellipse(L / 2, -0.05 * z, L / 2 + 0.35 * z, 0.42 * z, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e3b04b';
  ctx.fillRect(L * 0.15, -0.12 * z, L * 0.7, 0.12 * z);
  ctx.fillStyle = '#bfe3f0';
  ctx.beginPath();
  ctx.arc(L * 0.72, -0.18 * z, 0.16 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(L * 0.35, -0.45 * z);
  ctx.lineTo(L * 0.3, -0.95 * z);
  ctx.stroke();
  ctx.fillStyle = Math.sin(time * 8) > 0 ? '#ff5a4a' : '#7a2a24';
  ctx.beginPath();
  ctx.arc(L * 0.3, -0.98 * z, 0.08 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The Ember Bell: a bronze bell hung from a yoke, swinging with the gale. */
export function drawBell(ctx, cam, p, time = 0) {
  const x = cam.sx(p.x);
  const y = cam.sy(p.y);
  const z = cam.zoom;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = INK;
  ctx.fillRect(-0.6 * z - 2, -0.12 * z - 2, 1.2 * z + 4, 0.24 * z + 4);
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(-0.6 * z, -0.12 * z, 1.2 * z, 0.24 * z);
  ctx.rotate(Math.sin(time * 2.2) * 0.12);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-0.22 * z - 2, 0.05 * z);
  ctx.quadraticCurveTo(-0.3 * z - 2, 0.75 * z, -0.62 * z - 2, 1.0 * z + 2);
  ctx.lineTo(0.62 * z + 2, 1.0 * z + 2);
  ctx.quadraticCurveTo(0.3 * z + 2, 0.75 * z, 0.22 * z + 2, 0.05 * z);
  ctx.closePath();
  ctx.fill();
  const g = ctx.createLinearGradient(-0.6 * z, 0, 0.6 * z, 0);
  g.addColorStop(0, '#8a5a1e');
  g.addColorStop(0.45, '#e8b04a');
  g.addColorStop(1, '#7a4a16');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-0.22 * z, 0.08 * z);
  ctx.quadraticCurveTo(-0.3 * z, 0.75 * z, -0.6 * z, 0.98 * z);
  ctx.lineTo(0.6 * z, 0.98 * z);
  ctx.quadraticCurveTo(0.3 * z, 0.75 * z, 0.22 * z, 0.08 * z);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 1.08 * z, 0.12 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The Gullpoint lamp: brass housing, glass and, when lit, a sweeping beam. */
export function drawLamp(ctx, cam, p, lit = false, time = 0, style = 'lamp') {
  if (style === 'bell') {
    drawBell(ctx, cam, p, time);
    return;
  }
  const x = cam.sx(p.x);
  const y = cam.sy(p.y);
  const z = cam.zoom;
  if (lit) {
    const a = Math.sin(time * 0.9) * 0.5;
    ctx.save();
    ctx.translate(x, y - 0.35 * z);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, 9 * z, 0);
    g.addColorStop(0, 'rgba(255, 240, 170, 0.6)');
    g.addColorStop(1, 'rgba(255, 240, 170, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(9 * z, -1.6 * z);
    ctx.lineTo(9 * z, 1.6 * z);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = INK;
  ctx.fillRect(x - 0.42 * z - 2, y - 0.1 * z - 2, 0.84 * z + 4, 0.3 * z + 4);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(x - 0.42 * z, y - 0.1 * z, 0.84 * z, 0.3 * z);
  ctx.fillStyle = lit ? '#fff3b0' : '#cfe7ef';
  ctx.fillRect(x - 0.3 * z, y - 0.62 * z, 0.6 * z, 0.52 * z);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x - 0.3 * z, y - 0.62 * z, 0.6 * z, 0.52 * z);
  ctx.fillStyle = '#b0412e';
  ctx.beginPath();
  ctx.moveTo(x - 0.4 * z, y - 0.62 * z);
  ctx.lineTo(x, y - 0.95 * z);
  ctx.lineTo(x + 0.4 * z, y - 0.62 * z);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
