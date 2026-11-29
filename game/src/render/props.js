// Scene dressing that makes each contract a place: the client's station where the vehicle waits,
// the destination building past the goal, lanterns on posts at the cliff edges and bunting strung
// between them, a launch pad for the probe and a cottage beside the Gullpoint tower.

import { INK, PAPER, bodyFont, headFont } from './palette.js';

const DESTINATIONS = {
  'gull-gap': { name: 'EAST DOCK', roof: '#24476b', wall: '#e9dcc0' },
  teacup: { name: 'TEA HOUSE', roof: '#7b3a55', wall: '#f3e2c4' },
  ironhorn: { name: 'FAR YARD', roof: '#b8662e', wall: '#d9cdb8' },
  'free-yard': { name: 'GUILD YARD', roof: '#2c3e50', wall: '#e6dccb' },
  probe: { name: 'FAR SHELF STATION', roof: '#6b4f8a', wall: '#e8dfd0' },
  ashfall: { name: 'SMELTER', roof: '#7a2e1f', wall: '#d9b8a0' },
  'rover-ridge': { name: 'GAUGE STATION', roof: '#b8662e', wall: '#e6d2b8' },
  'kite-courier': { name: 'SAMPLE ROCK', roof: '#6b4f8a', wall: '#e0d4c4' },
};

/** Buildings beside a tower or a demolition site. */
const SIDE_HOUSES = {
  gullpoint: { x: -7.5, name: 'GULLPOINT', roof: '#3f5a2e', wall: '#efe4cc' },
  'ember-bell': { x: -7.5, name: 'BELL HALL', roof: '#3d3352', wall: '#e2d4c4' },
  'old-mill': { x: -5.5, name: 'COTTAGE', roof: '#7a2e1f', wall: '#efe0c8' },
};

export function drawProps(ctx, cam, contract, time = 0) {
  if (contract.vehicle) drawStation(ctx, cam, contract.vehicle.x - 4.6, contract.vehicle.y, contract);
  const dest = DESTINATIONS[contract.id];
  if (dest && contract.goalX !== undefined) drawBuilding(ctx, cam, contract.goalX + 3.2, contract.kind === 'flight' ? -2 : 0, dest);
  // Lanterns at the cliff edges, found as the anchors sitting on the surface.
  const edges = (contract.anchors ?? []).filter((a) => Math.abs(a[1] - (contract.kind === 'flight' ? -2 : 0)) < 0.01);
  for (const [ax, ay] of edges) drawLanternPost(ctx, cam, ax + (ax <= 0 ? -1.2 : 1.2), ay, time);
  if (edges.length >= 2) {
    const sorted = [...edges].sort((p, q) => p[0] - q[0]);
    drawBunting(ctx, cam, sorted[0][0] - 1.2, sorted[0][1] + 2.1, sorted[0][0] - 4.2, sorted[0][1] + 2.1);
    const last = sorted.at(-1);
    drawBunting(ctx, cam, last[0] + 1.2, last[1] + 2.1, last[0] + 4.2, last[1] + 2.1);
  }
  if (contract.kind === 'flight') drawLaunchPad(ctx, cam, (contract.mounts[0].x + contract.mounts[1].x) / 2, 0);
  const side = SIDE_HOUSES[contract.id];
  if (side) drawBuilding(ctx, cam, side.x, 0, side);
}

function drawStation(ctx, cam, x, y, contract) {
  const z = cam.zoom;
  const px = cam.sx(x);
  const py = cam.sy(y);
  ctx.save();
  // Platform and roof on two posts.
  ctx.fillStyle = INK;
  ctx.fillRect(px - 1.8 * z, py - 0.35 * z, 3.6 * z, 0.35 * z);
  ctx.fillStyle = '#9a6a3c';
  ctx.fillRect(px - 1.75 * z, py - 0.31 * z, 3.5 * z, 0.27 * z);
  for (const dx of [-1.5, 1.5]) {
    ctx.fillStyle = INK;
    ctx.fillRect(px + dx * z - 0.09 * z, py - 2.6 * z, 0.18 * z, 2.3 * z);
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(px - 2.1 * z, py - 2.5 * z);
  ctx.lineTo(px, py - 3.3 * z);
  ctx.lineTo(px + 2.1 * z, py - 2.5 * z);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = contract.client === 'kettle' ? '#7b3a55' : contract.client === 'fennick' ? '#b8662e' : '#24476b';
  ctx.beginPath();
  ctx.moveTo(px - 1.95 * z, py - 2.56 * z);
  ctx.lineTo(px, py - 3.16 * z);
  ctx.lineTo(px + 1.95 * z, py - 2.56 * z);
  ctx.closePath();
  ctx.fill();
  // Sign board.
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(px - 1.2 * z, py - 2.35 * z, 2.4 * z, 0.5 * z);
  ctx.strokeRect(px - 1.2 * z, py - 2.35 * z, 2.4 * z, 0.5 * z);
  ctx.fillStyle = INK;
  ctx.font = headFont(Math.max(7, Math.round(z * 0.26)));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEPARTURES', px, py - 2.1 * z);
  // Waiting crates on the platform.
  for (const dx of [-1.1, -0.45]) {
    ctx.fillStyle = INK;
    ctx.fillRect(px + dx * z - 1, py - 0.95 * z - 1, 0.55 * z + 2, 0.55 * z + 2);
    ctx.fillStyle = '#c98f4f';
    ctx.fillRect(px + dx * z, py - 0.95 * z, 0.55 * z, 0.55 * z);
  }
  ctx.restore();
}

function drawBuilding(ctx, cam, x, y, style) {
  const z = cam.zoom;
  const px = cam.sx(x);
  const py = cam.sy(y);
  ctx.save();
  ctx.fillStyle = INK;
  ctx.fillRect(px - 1.6 * z - 2, py - 2.4 * z - 2, 3.2 * z + 4, 2.4 * z + 2);
  ctx.fillStyle = style.wall;
  ctx.fillRect(px - 1.6 * z, py - 2.4 * z, 3.2 * z, 2.4 * z);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(px - 2.0 * z, py - 2.3 * z);
  ctx.lineTo(px, py - 3.7 * z);
  ctx.lineTo(px + 2.0 * z, py - 2.3 * z);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = style.roof;
  ctx.beginPath();
  ctx.moveTo(px - 1.85 * z, py - 2.38 * z);
  ctx.lineTo(px, py - 3.55 * z);
  ctx.lineTo(px + 1.85 * z, py - 2.38 * z);
  ctx.closePath();
  ctx.fill();
  // Door, round window and a warm light.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(px - 0.35 * z, py - 1.2 * z, 0.7 * z, 1.2 * z);
  ctx.fillStyle = '#ffe08a';
  ctx.beginPath();
  ctx.arc(px, py - 1.85 * z, 0.3 * z, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe08a';
  ctx.fillRect(px + 0.65 * z, py - 1.6 * z, 0.55 * z, 0.5 * z);
  ctx.strokeRect(px + 0.65 * z, py - 1.6 * z, 0.55 * z, 0.5 * z);
  ctx.font = headFont(Math.max(7, Math.round(z * 0.24)));
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(style.name, px, py - 2.62 * z);
  ctx.restore();
}

function drawLanternPost(ctx, cam, x, y, time) {
  const z = cam.zoom;
  const px = cam.sx(x);
  const py = cam.sy(y);
  ctx.save();
  ctx.fillStyle = INK;
  ctx.fillRect(px - 0.07 * z, py - 2.2 * z, 0.14 * z, 2.2 * z);
  ctx.fillRect(px - 0.07 * z, py - 2.2 * z, 0.5 * z, 0.1 * z);
  const glow = ctx.createRadialGradient(px + 0.42 * z, py - 1.85 * z, 1, px + 0.42 * z, py - 1.85 * z, 0.9 * z);
  glow.addColorStop(0, `rgba(255, 220, 130, ${0.55 + 0.1 * Math.sin(time * 3)})`);
  glow.addColorStop(1, 'rgba(255, 220, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(px - 0.6 * z, py - 2.9 * z, 2 * z, 2 * z);
  ctx.fillStyle = INK;
  ctx.fillRect(px + 0.28 * z, py - 2.08 * z, 0.3 * z, 0.42 * z);
  ctx.fillStyle = '#ffd36b';
  ctx.fillRect(px + 0.32 * z, py - 2.03 * z, 0.22 * z, 0.32 * z);
  ctx.restore();
}

function drawBunting(ctx, cam, x0, y0, x1, y1) {
  const ax = cam.sx(x0);
  const ay = cam.sy(y0);
  const bx = cam.sx(x1);
  const by = cam.sy(y1);
  const sag = 0.5 * cam.zoom;
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by);
  ctx.stroke();
  const colors = ['#e73c3c', '#ffcf5a', '#2f8f8a', '#8fe3ff', '#f3861c'];
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t + sag * 4 * t * (1 - t) * 0.5;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x - 0.16 * cam.zoom, y);
    ctx.lineTo(x + 0.16 * cam.zoom, y);
    ctx.lineTo(x, y + 0.34 * cam.zoom);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawLaunchPad(ctx, cam, x, y) {
  const z = cam.zoom;
  const px = cam.sx(x);
  const py = cam.sy(y);
  ctx.save();
  ctx.fillStyle = INK;
  ctx.fillRect(px - 2.4 * z, py - 0.22 * z, 4.8 * z, 0.22 * z);
  ctx.fillStyle = '#e3b04b';
  for (let i = 0; i < 6; i++) ctx.fillRect(px - 2.3 * z + i * 0.8 * z, py - 0.18 * z, 0.4 * z, 0.14 * z);
  ctx.font = bodyFont(Math.max(7, Math.round(z * 0.3)), 900);
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'center';
  ctx.fillText('LAUNCH PAD', px, py + 0.55 * z);
  ctx.restore();
}
