// The run chart on the results screen (and the live strip in a test): peak member stress over
// time against the 80% and 100% lines, the vehicle's progress as a second line, and a marker for
// every snap, the crisis call and the finish.

import { BRASS, INK, PAPER, bodyFont, headFont, stressColor } from '../render/palette.js';
import { roundRect } from './widgets.js';

export function drawRunGraph(ctx, x, y, w, h, summary, opts = {}) {
  const tl = summary.timeline;
  const tMax = Math.max(4, tl.length ? tl.at(-1).t : 4);
  const yMax = 1.25;
  const px = (t) => x + 34 + ((w - 46) * t) / tMax;
  const py = (s) => y + h - 22 - ((h - 40) * Math.min(yMax, s)) / yMax;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(14, 10, 18, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(227,176,75,0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = BRASS;
  ctx.font = headFont(opts.titleSize ?? 12);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.title ?? 'PEAK STRESS OVER TIME', x + 10, y + 7);
  // Grid and limit lines.
  ctx.font = bodyFont(9, 700);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const s of [0, 0.5, 1]) {
    ctx.strokeStyle = s === 1 ? 'rgba(231,60,60,0.85)' : 'rgba(255,255,255,0.12)';
    ctx.setLineDash(s === 1 ? [6, 4] : []);
    ctx.lineWidth = s === 1 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(px(0), py(s));
    ctx.lineTo(px(tMax), py(s));
    ctx.stroke();
    ctx.fillStyle = s === 1 ? '#ff8a7a' : 'rgba(251,243,228,0.6)';
    ctx.fillText(`${Math.round(s * 100)}%`, x + 30, py(s));
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(243,134,28,0.6)';
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(px(0), py(0.8));
  ctx.lineTo(px(tMax), py(0.8));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(251,243,228,0.6)';
  for (let t = 0; t <= tMax; t += tMax > 12 ? 4 : 2) ctx.fillText(`${t}s`, px(t), y + h - 18);
  if (tl.length < 2) return;
  // Stress area, coloured by its own level.
  for (let i = 1; i < tl.length; i++) {
    const a = tl[i - 1];
    const b = tl[i];
    ctx.fillStyle = stressColor((a.peak + b.peak) / 2, 0.5);
    ctx.beginPath();
    ctx.moveTo(px(a.t), py(0));
    ctx.lineTo(px(a.t), py(a.peak));
    ctx.lineTo(px(b.t), py(b.peak));
    ctx.lineTo(px(b.t), py(0));
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  tl.forEach((s, i) => (i === 0 ? ctx.moveTo(px(s.t), py(s.peak)) : ctx.lineTo(px(s.t), py(s.peak))));
  ctx.stroke();
  // Progress line.
  if (opts.progress) {
    const [x0, x1] = opts.progress;
    ctx.strokeStyle = '#5fd0d8';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    tl.forEach((s, i) => {
      const f = Math.max(0, Math.min(1, (s.x - x0) / (x1 - x0)));
      const yy = py(f * yMax * 0.96);
      if (i === 0) ctx.moveTo(px(s.t), yy);
      else ctx.lineTo(px(s.t), yy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Snap markers.
  const shown = summary.breaks.slice(0, 14);
  shown.forEach((e, i) => {
    const mx = px(e.time);
    const my = py(Math.min(yMax, 1.08 + (i % 2) * 0.09));
    ctx.strokeStyle = '#ff5a4a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(mx - 4, my - 4);
    ctx.lineTo(mx + 4, my + 4);
    ctx.moveTo(mx + 4, my - 4);
    ctx.lineTo(mx - 4, my + 4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,90,74,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(mx, my + 5);
    ctx.lineTo(mx, py(0));
    ctx.stroke();
  });
  if (shown.length && opts.labels !== false) {
    const first = shown[0];
    label(ctx, px(first.time) + 6, py(1.16), `SNAP: ${first.material.toUpperCase()} ${Math.abs(Math.round(first.force / 1000))} kN`, '#ff8a7a');
  }
  if (summary.crisis) {
    const cx = px(summary.crisis.time);
    ctx.fillStyle = BRASS;
    ctx.beginPath();
    ctx.moveTo(cx, py(0.96) - 7);
    ctx.lineTo(cx + 7, py(0.96));
    ctx.lineTo(cx, py(0.96) + 7);
    ctx.lineTo(cx - 7, py(0.96));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (opts.labels !== false) label(ctx, cx + 9, py(0.9), `CRISIS: ${summary.crisis.label}`, BRASS);
  }
  if (summary.won) {
    const fx = px(tl.at(-1).t);
    ctx.fillStyle = '#3ec46d';
    ctx.fillRect(fx - 1, py(0.75), 2, py(0) - py(0.75));
    ctx.beginPath();
    ctx.moveTo(fx + 1, py(0.75));
    ctx.lineTo(fx + 14, py(0.7));
    ctx.lineTo(fx + 1, py(0.65));
    ctx.fill();
  }
}

function label(ctx, x, y, str, color) {
  ctx.font = bodyFont(10, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + 10;
  roundRect(ctx, x, y - 9, w, 18, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(str, x + 5, y + 0.5);
}
