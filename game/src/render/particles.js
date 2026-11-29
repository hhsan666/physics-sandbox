// Visual effects that show force: wood splinters and steel sparks where a member snaps, dust
// puffs where something lands, chimney smoke, thruster flame and fading motion trails. Effects
// draw from their own seeded stream, so they never disturb the physics.

import { SeededRandom } from '../core/rng.js';
import { INK } from './palette.js';

export class EffectSystem {
  constructor(seed = 7) {
    this.rng = new SeededRandom(seed);
    this.items = [];
  }

  clear() {
    this.items.length = 0;
  }

  /** Burst of debris for a snapped member of the given material at a world point. */
  snapBurst(x, y, materialId, force = 10000) {
    const rng = this.rng;
    const power = Math.min(1.6, 0.6 + Math.abs(force) / 30000);
    const metal = materialId === 'steel' || materialId === 'ironroad' || materialId === 'thruster';
    const count = Math.round((metal ? 16 : 20) * power);
    for (let i = 0; i < count; i++) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(2, 9) * power;
      if (metal) {
        this.items.push({ kind: 'spark', x, y, vx: Math.cos(a) * s * 1.3, vy: Math.sin(a) * s * 1.3 + 2, life: rng.range(0.25, 0.6), age: 0 });
      } else {
        this.items.push({
          kind: 'splinter', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 3, life: rng.range(0.8, 1.6), age: 0,
          rot: rng.range(0, 6), spin: rng.range(-14, 14), len: rng.range(0.12, 0.34),
          color: materialId === 'rope' ? '#d9c38c' : materialId === 'rubber' ? '#c2465a' : rng.pick(['#c58a4c', '#e2b07a', '#a8763f']),
        });
      }
    }
    for (let i = 0; i < 4; i++) this.dust(x + rng.range(-0.3, 0.3), y + rng.range(-0.2, 0.2), 0.22 + rng.range(0, 0.18));
    this.items.push({ kind: 'ring', x, y, life: 0.25, age: 0, metal });
  }

  /** A blast charge going off: flash, fireball, shock ring, smoke and flying splinters. */
  explosion(x, y) {
    const rng = this.rng;
    this.items.push({ kind: 'flash', x, y, life: 0.3, age: 0 });
    this.items.push({ kind: 'shock', x, y, life: 0.45, age: 0 });
    for (let i = 0; i < 26; i++) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(2, 9);
      this.items.push({ kind: 'flame', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 2, life: rng.range(0.25, 0.6), age: 0, size: rng.range(0.25, 0.55) });
    }
    for (let i = 0; i < 16; i++) {
      this.items.push({ kind: 'smoke', x: x + rng.range(-0.6, 0.6), y: y + rng.range(-0.3, 0.6), vx: rng.range(-1.8, 1.8), vy: rng.range(0.6, 2.4), life: rng.range(1.4, 2.6), age: 0, size: rng.range(0.35, 0.7) });
    }
    for (let i = 0; i < 18; i++) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(4, 12);
      this.items.push({ kind: 'splinter', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s + 3, life: rng.range(0.8, 1.6), age: 0, rot: rng.range(0, 6), spin: rng.range(-18, 18), len: rng.range(0.15, 0.4), color: rng.pick(['#8d7a63', '#b9a68c', '#5a4a3a']) });
    }
  }

  dust(x, y, size = 0.7) {
    const rng = this.rng;
    this.items.push({ kind: 'dust', x, y, vx: rng.range(-1.2, 1.2), vy: rng.range(0.3, 1.4), life: rng.range(0.9, 1.8), age: 0, size: size * rng.range(0.8, 1.3) });
  }

  smoke(x, y) {
    const rng = this.rng;
    this.items.push({ kind: 'smoke', x, y, vx: rng.range(-0.4, 0.1), vy: rng.range(0.8, 1.4), life: rng.range(1.2, 2.2), age: 0, size: rng.range(0.18, 0.3) });
  }

  flame(x, y, dx, dy) {
    const rng = this.rng;
    this.items.push({ kind: 'flame', x, y, vx: dx * rng.range(5, 9) + rng.range(-0.6, 0.6), vy: dy * rng.range(5, 9) + rng.range(-0.6, 0.6), life: rng.range(0.15, 0.35), age: 0, size: rng.range(0.15, 0.3) });
  }

  update(dt, floorY = -60) {
    const items = this.items;
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i];
      p.age += dt;
      if (p.age >= p.life || p.y < floorY) {
        items.splice(i, 1);
        continue;
      }
      if (p.kind === 'ring' || p.kind === 'flash' || p.kind === 'shock') continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'splinter') {
        p.vy -= 9.8 * dt;
        p.rot += p.spin * dt;
      } else if (p.kind === 'spark') {
        p.vy -= 6 * dt;
      } else if (p.kind === 'dust' || p.kind === 'smoke') {
        p.vx *= 1 - 1.2 * dt;
        p.vy *= 1 - 0.8 * dt;
        p.size += dt * 0.5;
      }
    }
    if (items.length > 900) items.splice(0, items.length - 900);
  }

  draw(ctx, cam) {
    for (const p of this.items) {
      const t = p.age / p.life;
      const x = cam.sx(p.x);
      const y = cam.sy(p.y);
      switch (p.kind) {
        case 'splinter': {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = 1 - t * t;
          const l = p.len * cam.zoom;
          ctx.fillStyle = INK;
          ctx.fillRect(-l / 2 - 1, -2.5, l + 2, 5);
          ctx.fillStyle = p.color;
          ctx.fillRect(-l / 2, -1.5, l, 3);
          ctx.restore();
          break;
        }
        case 'spark': {
          ctx.strokeStyle = `rgba(255, ${Math.round(230 - t * 120)}, 90, ${1 - t})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - p.vx * 0.03 * cam.zoom, y + p.vy * 0.03 * cam.zoom);
          ctx.stroke();
          break;
        }
        case 'dust': {
          ctx.fillStyle = `rgba(222, 198, 160, ${0.4 * (1 - t)})`;
          ctx.beginPath();
          ctx.arc(x, y, p.size * cam.zoom, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'smoke': {
          ctx.fillStyle = `rgba(90, 84, 96, ${0.45 * (1 - t)})`;
          ctx.beginPath();
          ctx.arc(x, y, p.size * cam.zoom, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'flame': {
          ctx.fillStyle = t < 0.4 ? `rgba(255, 236, 150, ${1 - t})` : `rgba(255, 120, 40, ${1 - t})`;
          ctx.beginPath();
          ctx.arc(x, y, p.size * cam.zoom * (1 - t * 0.5), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'flash': {
          const r = (0.6 + t * 2.4) * cam.zoom;
          const g = ctx.createRadialGradient(x, y, 1, x, y, r);
          g.addColorStop(0, `rgba(255, 255, 230, ${1 - t})`);
          g.addColorStop(0.4, `rgba(255, 200, 90, ${0.8 * (1 - t)})`);
          g.addColorStop(1, 'rgba(255, 120, 40, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'shock': {
          ctx.strokeStyle = `rgba(255, 245, 220, ${0.85 * (1 - t)})`;
          ctx.lineWidth = 6 * (1 - t) + 1;
          ctx.beginPath();
          ctx.arc(x, y, (0.4 + t * 3.6) * cam.zoom, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'ring': {
          ctx.strokeStyle = p.metal ? `rgba(255, 230, 140, ${0.8 * (1 - t)})` : `rgba(255, 250, 235, ${0.6 * (1 - t)})`;
          ctx.lineWidth = 3 * (1 - t) + 1;
          ctx.beginPath();
          ctx.arc(x, y, (0.2 + t * 0.8) * cam.zoom, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        default:
          break;
      }
    }
  }
}

/** A fading dotted trail with an arrow head, for a moving vehicle or flying crate. */
export function drawTrail(ctx, cam, points, color = 'rgba(255,255,255,0.9)', width = 3) {
  if (points.length < 2) return;
  const n = points.length;
  for (let i = 1; i < n; i++) {
    const a = points[i - 1];
    const b = points[i];
    const t = i / n;
    ctx.strokeStyle = color.replace(/[\d.]+\)$/, `${(0.15 + 0.75 * t).toFixed(2)})`);
    ctx.lineWidth = width * (0.4 + 0.6 * t);
    ctx.lineCap = 'round';
    ctx.setLineDash(i % 2 === 0 ? [] : [6, 5]);
    ctx.beginPath();
    ctx.moveTo(cam.sx(a.x), cam.sy(a.y));
    ctx.lineTo(cam.sx(b.x), cam.sy(b.y));
    ctx.stroke();
  }
  ctx.setLineDash([]);
}
