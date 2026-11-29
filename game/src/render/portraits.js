// Portraits of the Driftmark clients, drawn in the game's ink-and-flat-colour style: a heron
// captain, a tortoise tea merchant, a badger mayor, an owl scholar, the fennec twins and the hare
// guildmaster. Each is built from a few shapes inside a round brass frame.

import { INK } from './palette.js';

export function drawPortrait(ctx, client, cx, cy, size) {
  const r = size / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f6e7c8';
  ctx.fill();
  ctx.clip();
  const bg = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  bg.addColorStop(0, '#9fd0ec');
  bg.addColorStop(1, '#f7d9a8');
  ctx.fillStyle = bg;
  ctx.fillRect(cx - r, cy - r, size, size);
  ctx.translate(cx, cy);
  ctx.scale(r / 50, r / 50);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  // Shoulders in the client's coat.
  ctx.fillStyle = client.coat;
  ctx.beginPath();
  ctx.ellipse(0, 52, 42, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = client.accent;
  ctx.fillRect(-4, 30, 8, 22);
  const draw = FACES[client.species] ?? FACES.hare;
  draw(ctx, client);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1, 0, Math.PI * 2);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function eye(ctx, x, y, s = 4) {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, y, s + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x + 0.8, y, s * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function blob(ctx, color, x, y, rx, ry, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

const FACES = {
  heron(ctx, c) {
    blob(ctx, '#e8eef2', 0, 6, 20, 26);
    ctx.fillStyle = '#e9a23b';
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(46, 12);
    ctx.lineTo(10, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    eye(ctx, 4, -2, 4);
    // Captain's cap.
    ctx.fillStyle = c.coat;
    ctx.beginPath();
    ctx.ellipse(-2, -20, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f2f2ea';
    ctx.fillRect(-20, -26, 36, 7);
    ctx.strokeRect(-20, -26, 36, 7);
    ctx.fillStyle = '#e3b04b';
    ctx.beginPath();
    ctx.arc(-2, -22, 3.5, 0, Math.PI * 2);
    ctx.fill();
  },
  tortoise(ctx, c) {
    blob(ctx, '#6f9a4c', 0, 4, 24, 22);
    eye(ctx, -9, 0, 3.5);
    eye(ctx, 9, 0, 3.5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-9, 0, 7, 0, Math.PI * 2);
    ctx.arc(9, 0, 7, 0, Math.PI * 2);
    ctx.moveTo(-2, 0);
    ctx.lineTo(2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 12, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // Shawl and bun.
    ctx.lineWidth = 3;
    blob(ctx, c.coat, 0, -20, 16, 8);
    blob(ctx, '#dcd3c6', 0, -28, 8, 6);
  },
  badger(ctx, c) {
    blob(ctx, '#f0f0f0', 0, 6, 22, 24);
    ctx.fillStyle = '#2b2b30';
    ctx.beginPath();
    ctx.ellipse(-10, 2, 6, 16, 0.2, 0, Math.PI * 2);
    ctx.ellipse(10, 2, 6, 16, -0.2, 0, Math.PI * 2);
    ctx.fill();
    eye(ctx, -9, 0, 3.5);
    eye(ctx, 9, 0, 3.5);
    blob(ctx, INK, 0, 16, 5, 4);
    // Top hat.
    ctx.fillStyle = '#26262e';
    ctx.fillRect(-16, -44, 32, 26);
    ctx.strokeRect(-16, -44, 32, 26);
    ctx.fillRect(-24, -20, 48, 6);
    ctx.strokeRect(-24, -20, 48, 6);
    ctx.fillStyle = c.accent;
    ctx.fillRect(-16, -26, 32, 5);
  },
  owl(ctx, c) {
    blob(ctx, '#9a7652', 0, 4, 26, 28);
    blob(ctx, '#e8d3b0', 0, 10, 16, 16);
    // Goggles.
    ctx.fillStyle = '#e3b04b';
    ctx.beginPath();
    ctx.arc(-10, -4, 10, 0, Math.PI * 2);
    ctx.arc(10, -4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    eye(ctx, -10, -4, 5);
    eye(ctx, 10, -4, 5);
    ctx.fillStyle = '#e9a23b';
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(4, 6);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9a7652';
    ctx.beginPath();
    ctx.moveTo(-22, -18);
    ctx.lineTo(-14, -34);
    ctx.lineTo(-8, -20);
    ctx.moveTo(22, -18);
    ctx.lineTo(14, -34);
    ctx.lineTo(8, -20);
    ctx.fill();
    ctx.stroke();
  },
  fennec(ctx, c) {
    // Two faces side by side: the twins.
    for (const [dx, s] of [[-17, 0.72], [17, 0.72]]) {
      ctx.save();
      ctx.translate(dx, 6);
      ctx.scale(s, s);
      ctx.fillStyle = '#e6b27a';
      ctx.beginPath();
      ctx.moveTo(-20, -8);
      ctx.lineTo(-30, -44);
      ctx.lineTo(-6, -18);
      ctx.moveTo(20, -8);
      ctx.lineTo(30, -44);
      ctx.lineTo(6, -18);
      ctx.fill();
      ctx.stroke();
      blob(ctx, '#e6b27a', 0, 2, 20, 18);
      blob(ctx, '#fff1dc', 0, 10, 10, 8);
      eye(ctx, -8, -2, 3.5);
      eye(ctx, 8, -2, 3.5);
      blob(ctx, INK, 0, 9, 3.5, 2.5);
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(0, -18, 18, 9, 0, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  },
  salamander(ctx, c) {
    blob(ctx, '#e0622f', 0, 4, 26, 21);
    ctx.fillStyle = '#ffb347';
    for (const [x, y] of [[-12, -8], [10, -12], [14, 6], [-16, 8]]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    eye(ctx, -10, -4, 4.5);
    eye(ctx, 10, -4, 4.5);
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 8, 12, 0.25, Math.PI - 0.25);
    ctx.stroke();
    // Hard hat with a lamp.
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.ellipse(0, -18, 22, 12, 0, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-26, -19, 52, 5);
    ctx.strokeRect(-26, -19, 52, 5);
    blob(ctx, '#fff3b0', 0, -26, 5, 4);
  },
  mole(ctx, c) {
    blob(ctx, '#5a4a5f', 0, 6, 24, 24);
    blob(ctx, '#f0b8c0', 0, 12, 8, 6);
    blob(ctx, INK, -9, -2, 3, 3);
    blob(ctx, INK, 9, -2, 3, 3);
    // Round spectacles and a bell-ringer's cap.
    ctx.strokeStyle = '#e8b04a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-9, -2, 6.5, 0, Math.PI * 2);
    ctx.arc(9, -2, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    blob(ctx, c.coat, 0, -22, 18, 8);
    blob(ctx, c.accent, 0, -31, 4, 4);
  },
  hare(ctx, c) {
    blob(ctx, '#d8c9b6', -9, -30, 6, 18, -0.15);
    blob(ctx, '#d8c9b6', 9, -30, 6, 18, 0.15);
    blob(ctx, '#d8c9b6', 0, 4, 20, 22);
    eye(ctx, -8, 0, 3.5);
    eye(ctx, 8, 0, 3.5);
    blob(ctx, '#d98a8a', 0, 10, 3.5, 2.5);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-20, -10);
    ctx.lineTo(20, -10);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    blob(ctx, '#bfe3f0', -9, -10, 6, 5);
    blob(ctx, '#bfe3f0', 9, -10, 6, 5);
  },
};
