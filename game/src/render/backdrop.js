// The sky behind every scene: a sunset gradient, the sun's glow, far floating islands and a
// drifting airship at two parallax depths, puffy clouds, and the cloud sea that swallows whatever
// falls off the islands. Layout is seeded per contract so each gap has its own skyline.

import { SeededRandom } from '../core/rng.js';
import { INK, SKY_LOW, SKY_MID, SKY_TOP } from './palette.js';
import { VIEW_H, VIEW_W } from './camera.js';

/** Sky colours per world: Driftmark's sunset, Cinder Reach's ember dusk. */
const SKIES = {
  sky: { top: SKY_TOP, mid: SKY_MID, low: SKY_LOW, floor: '#f3b98c', sun: [255, 244, 214], island: ['#7d9fc0', '#8aa9cc'], cloud: '#fff8ef' },
  ember: { top: '#2a1d3c', mid: '#7e3b52', low: '#e9824a', floor: '#f2a65a', sun: [255, 196, 140], island: ['#6a4a64', '#7a5672'], cloud: '#f0d6cc' },
};

export class Backdrop {
  constructor(seed = 1, theme = 'sky') {
    this.theme = theme;
    this.sky = SKIES[theme] ?? SKIES.sky;
    const rng = new SeededRandom(seed * 7 + 3);
    this.farIslands = [];
    for (let i = 0; i < 7; i++) {
      this.farIslands.push({ x: rng.range(-900, 1900), y: rng.range(80, 300), w: rng.range(70, 190), depth: rng.range(0.08, 0.22), tint: rng.range(0, 1) });
    }
    this.clouds = [];
    for (let i = 0; i < 14; i++) {
      this.clouds.push({ x: rng.range(-1200, 2400), y: rng.range(30, 360), s: rng.range(0.6, 1.8), depth: rng.range(0.15, 0.5), puffs: rng.int(4, 7), seed: rng.int(1, 9999) });
    }
    this.ship = { x: rng.range(0, 900), y: rng.range(70, 150), depth: 0.12, flip: rng.chance(0.5) };
    this.birds = [];
    for (let i = 0; i < 5; i++) this.birds.push({ x: rng.range(100, 900), y: rng.range(60, 220), phase: rng.range(0, 6) });
  }

  draw(ctx, cam, time = 0) {
    const sk = this.sky;
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, sk.top);
    g.addColorStop(0.45, sk.mid);
    g.addColorStop(0.82, sk.low);
    g.addColorStop(1, sk.floor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Sun and its glow.
    const sx = VIEW_W * 0.8;
    const sy = VIEW_H * 0.3;
    const [r, gg, b] = sk.sun;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 300);
    glow.addColorStop(0, `rgba(${r}, ${gg}, ${b}, 0.95)`);
    glow.addColorStop(0.18, `rgba(${r}, ${Math.round(gg * 0.9)}, ${Math.round(b * 0.75)}, 0.55)`);
    glow.addColorStop(1, `rgba(${r}, ${Math.round(gg * 0.85)}, ${Math.round(b * 0.7)}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    ctx.arc(sx, sy, 34, 0, Math.PI * 2);
    ctx.fill();

    const pan = (depth) => -cam.x * cam.zoom * depth;
    for (const isl of this.farIslands) this.drawFarIsland(ctx, isl.x + pan(isl.depth), isl.y, isl.w, isl.tint);
    this.drawAirship(ctx, this.ship.x + pan(this.ship.depth) + time * 4, this.ship.y, this.ship.flip);
    for (const b of this.birds) this.drawBird(ctx, b.x + pan(0.3) + time * 9, b.y + Math.sin(time * 1.3 + b.phase) * 6, time + b.phase);
    for (const c of this.clouds) {
      const x = ((c.x + pan(c.depth) + time * 6 * c.depth) % 3200 + 3200) % 3200 - 900;
      this.drawCloud(ctx, x, c.y, c.s, c.puffs, c.seed, 0.75);
    }
  }

  drawFarIsland(ctx, x, y, w, tint) {
    // A far island in haze: a flat green top, a jagged rocky underside and a hanging tip.
    ctx.save();
    w *= 0.62;
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = this.sky.island[tint > 0.5 ? 0 : 1];
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x + w * 0.42, y + w * 0.12);
    ctx.lineTo(x + w * 0.3, y + w * 0.2);
    ctx.lineTo(x + w * 0.12, y + w * 0.38);
    ctx.lineTo(x + w * 0.02, y + w * 0.3);
    ctx.lineTo(x - w * 0.08, y + w * 0.46);
    ctx.lineTo(x - w * 0.2, y + w * 0.24);
    ctx.lineTo(x - w * 0.36, y + w * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a6cf95';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 5, 0, Math.PI, 0);
    ctx.fill();
    // A few trees on top.
    ctx.fillStyle = '#7fae76';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + i * w * 0.22, y - 6 - (i === 0 ? 3 : 0), 5 + (i === 0 ? 2 : 0), 0, Math.PI * 2);
      ctx.fill();
    }
    // A tiny lighthouse or hut on some far islands.
    if (tint > 0.35) {
      ctx.fillStyle = '#6c8bad';
      ctx.fillRect(x - 4, y - 16, 8, 14);
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 16);
      ctx.lineTo(x, y - 24);
      ctx.lineTo(x + 6, y - 16);
      ctx.fill();
    }
    ctx.restore();
  }

  drawAirship(ctx, x, y, flip) {
    const wx = ((x % 1500) + 1500) % 1500 - 200;
    ctx.save();
    ctx.translate(wx, y);
    if (flip) ctx.scale(-1, 1);
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#c98b6a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a5694d';
    ctx.fillRect(-14, 14, 28, 8);
    ctx.strokeStyle = '#7a4c39';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, 10);
    ctx.lineTo(-12, 15);
    ctx.moveTo(20, 10);
    ctx.lineTo(12, 15);
    ctx.stroke();
    ctx.fillStyle = '#a5694d';
    ctx.beginPath();
    ctx.moveTo(-44, 0);
    ctx.lineTo(-58, -12);
    ctx.lineTo(-58, 12);
    ctx.fill();
    ctx.restore();
  }

  drawBird(ctx, x, y, t) {
    const wx = ((x % 1300) + 1300) % 1300 - 100;
    const flap = Math.sin(t * 6) * 4;
    ctx.strokeStyle = 'rgba(40, 40, 60, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx - 8, y - flap);
    ctx.quadraticCurveTo(wx - 3, y - 4, wx, y);
    ctx.quadraticCurveTo(wx + 3, y - 4, wx + 8, y - flap);
    ctx.stroke();
  }

  drawCloud(ctx, x, y, s, puffs, seed, alpha) {
    const rng = new SeededRandom(seed);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.sky.cloud;
    for (let i = 0; i < puffs; i++) {
      const px = x + (i - puffs / 2) * 26 * s + rng.range(-6, 6);
      const py = y + rng.range(-10, 6) * s;
      ctx.beginPath();
      ctx.arc(px, py, rng.range(18, 32) * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(214, 196, 220, 0.5)';
    ctx.fillRect(x - puffs * 13 * s, y + 8 * s, puffs * 26 * s, 6 * s);
    ctx.restore();
  }

  /** The cloud sea drawn in front of the islands' roots, at a world height. */
  drawCloudSea(ctx, cam, seaY = -9, time = 0) {
    const top = cam.sy(seaY);
    if (top > VIEW_H + 40) return;
    const ember = this.theme === 'ember';
    const g = ctx.createLinearGradient(0, top - 30, 0, VIEW_H);
    g.addColorStop(0, ember ? 'rgba(240, 160, 110, 0)' : 'rgba(255, 246, 236, 0)');
    g.addColorStop(0.25, ember ? 'rgba(226, 170, 150, 0.85)' : 'rgba(255, 240, 230, 0.85)');
    g.addColorStop(1, ember ? 'rgba(200, 110, 90, 0.98)' : 'rgba(244, 214, 214, 0.98)');
    ctx.fillStyle = g;
    ctx.fillRect(0, top - 30, VIEW_W, VIEW_H - top + 30);
    ctx.fillStyle = ember ? 'rgba(236, 196, 180, 0.92)' : 'rgba(255, 250, 244, 0.92)';
    for (let i = -1; i < 14; i++) {
      const x = ((i * 90 - cam.x * cam.zoom * 0.6 + time * 8) % 1260 + 1260) % 1260 - 120;
      ctx.beginPath();
      ctx.arc(x, top + 10 + Math.sin(i * 1.7) * 8, 46 + (i % 3) * 10, Math.PI, 0);
      ctx.fill();
    }
  }
}

/** A thin ink rule used by several layers. */
export function inkLine(ctx, x0, y0, x1, y1, w = 2) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
