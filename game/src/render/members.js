// Drawing members. Every member is an inked bar whose fill and detailing say its material: wood
// grain and bolts, steel highlights and rivets, twisted rope, ridged rubber, planked road, iron
// tread plate, a copper thruster. In a test the fill takes the stress colour and hot members glow;
// snapped stubs end in a jagged break. Build mode draws the same parts as a clean blueprint.

import { INK, headFont, mixRGB, stressColor, stressRGB } from './palette.js';

const WIDTH = { wood: 0.17, oldwood: 0.2, steel: 0.16, rope: 0.07, rubber: 0.13, road: 0.25, ironroad: 0.28, thruster: 0.32, piston: 0.3 };

export function memberWidth(materialId, zoom) {
  const w = WIDTH[materialId] ?? 0.15;
  return Math.max(materialId === 'rope' ? 2.5 : 4, w * zoom);
}

/**
 * Draw one member between two world points.
 * opts: { stress, mode: 'test' | 'build' | 'ghost', stub, braced, selected, invalid, slack, time }
 */
export function drawMember(ctx, cam, ax, ay, bx, by, mat, opts = {}) {
  const x0 = cam.sx(ax);
  const y0 = cam.sy(ay);
  const x1 = cam.sx(bx);
  const y1 = cam.sy(by);
  const len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 0.5) return;
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const w = memberWidth(mat.id, cam.zoom);
  const mode = opts.mode ?? 'test';
  const stress = opts.stress ?? 0;
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(ang);
  if (mode === 'ghost') ctx.globalAlpha = 0.6;

  if (mat.rope) {
    drawRope(ctx, len, w, mat, opts, mode, stress);
    ctx.restore();
    return;
  }
  if (mat.id === 'piston') {
    drawPiston(ctx, len, w, mat, opts, mode, stress);
    ctx.restore();
    return;
  }

  // Stress glow under hot members.
  if (mode === 'test' && stress > 0.72) {
    const pulse = 0.5 + 0.5 * Math.sin((opts.time ?? 0) * 18);
    ctx.strokeStyle = stressColor(stress, 0.35 + 0.35 * pulse);
    ctx.lineWidth = w + 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
  }

  let fill = mat.color;
  if (mode === 'test') fill = mixRGB(mat.color, stressRGB(stress), 0.62);
  if (mode === 'ghost' && opts.invalid) fill = '#e74c3c';
  const h = w;
  // Ink outline.
  ctx.fillStyle = INK;
  roundBar(ctx, -2, -h / 2 - 2, len + 4, h + 4, h / 2 + 2);
  ctx.fill();
  ctx.fillStyle = fill;
  roundBar(ctx, 0, -h / 2, len, h, h / 2);
  ctx.fill();
  const tipLen = opts.stub ? len : len;
  drawMaterialDetail(ctx, mat, tipLen, h, mode, stress);
  if (opts.stub) drawBreak(ctx, len, h, mat, fill);
  if (opts.braced) {
    ctx.fillStyle = '#c7d3df';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    for (const t of [0.3, 0.7]) {
      ctx.fillRect(len * t - 4, -h / 2 - 4, 8, h + 8);
      ctx.strokeRect(len * t - 4, -h / 2 - 4, 8, h + 8);
    }
  }
  if (opts.selected) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    roundBar(ctx, -5, -h / 2 - 5, len + 10, h + 10, h / 2 + 5);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function roundBar(ctx, x, y, w, h, r) {
  const rr = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arc(x + w - rr, y + rr, rr, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + rr, y + h);
  ctx.arc(x + rr, y + rr, rr, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();
}

function drawMaterialDetail(ctx, mat, len, h, mode, stress) {
  const dark = mode === 'test' ? mixRGB(mat.dark, stressRGB(stress), 0.35) : mat.dark;
  const light = mode === 'test' ? mixRGB(mat.light, stressRGB(stress), 0.3) : mat.light;
  switch (mat.id) {
    case 'oldwood':
    case 'wood': {
      if (mat.id === 'oldwood') {
        // Weathered: cracks and a nail line across the old timber.
        ctx.strokeStyle = 'rgba(40, 28, 20, 0.7)';
        ctx.lineWidth = 1.5;
        for (let x = h * 1.4; x < len - h; x += h * 3.1) {
          ctx.beginPath();
          ctx.moveTo(x, -h * 0.45);
          ctx.lineTo(x + h * 0.4, -h * 0.05);
          ctx.lineTo(x + h * 0.15, h * 0.4);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = dark;
      ctx.lineWidth = Math.max(1, h * 0.09);
      for (const off of [-0.18, 0.16]) {
        ctx.beginPath();
        ctx.moveTo(h * 0.6, off * h);
        for (let x = h * 0.6; x < len - h * 0.6; x += 8) ctx.lineTo(x, off * h + Math.sin(x * 0.21 + off * 9) * h * 0.08);
        ctx.stroke();
      }
      ctx.strokeStyle = light;
      ctx.lineWidth = Math.max(1, h * 0.1);
      ctx.beginPath();
      ctx.moveTo(h * 0.5, -h * 0.34);
      ctx.lineTo(len - h * 0.5, -h * 0.34);
      ctx.stroke();
      bolts(ctx, len, h, '#4d3218');
      break;
    }
    case 'steel': {
      ctx.fillStyle = light;
      ctx.fillRect(h * 0.4, -h * 0.38, len - h * 0.8, h * 0.18);
      ctx.fillStyle = dark;
      ctx.fillRect(h * 0.4, h * 0.12, len - h * 0.8, h * 0.14);
      ctx.fillStyle = dark;
      const step = Math.max(10, h * 2.2);
      for (let x = h * 0.9; x < len - h * 0.6; x += step) {
        ctx.beginPath();
        ctx.arc(x, -h * 0.02, Math.max(1.2, h * 0.11), 0, Math.PI * 2);
        ctx.fill();
      }
      bolts(ctx, len, h, '#26313c');
      break;
    }
    case 'rubber': {
      ctx.strokeStyle = dark;
      ctx.lineWidth = Math.max(1, h * 0.14);
      const step = Math.max(6, h * 0.9);
      for (let x = h * 0.6; x < len - h * 0.4; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, -h * 0.4);
        ctx.lineTo(x + h * 0.25, h * 0.4);
        ctx.stroke();
      }
      ctx.fillStyle = light;
      ctx.fillRect(h * 0.4, -h * 0.36, len - h * 0.8, h * 0.12);
      break;
    }
    case 'road': {
      const plank = Math.max(10, h * 1.7);
      ctx.strokeStyle = dark;
      ctx.lineWidth = Math.max(1, h * 0.08);
      for (let x = plank; x < len - 2; x += plank) {
        ctx.beginPath();
        ctx.moveTo(x, -h * 0.45);
        ctx.lineTo(x, h * 0.45);
        ctx.stroke();
      }
      ctx.fillStyle = light;
      ctx.fillRect(h * 0.3, -h * 0.46, len - h * 0.6, h * 0.2);
      ctx.fillStyle = dark;
      ctx.fillRect(h * 0.3, h * 0.22, len - h * 0.6, h * 0.16);
      bolts(ctx, len, h, '#3a2410');
      break;
    }
    case 'ironroad': {
      ctx.fillStyle = light;
      ctx.fillRect(h * 0.3, -h * 0.46, len - h * 0.6, h * 0.18);
      ctx.fillStyle = dark;
      const step = Math.max(8, h * 0.8);
      for (let x = h * 0.6; x < len - h * 0.5; x += step) {
        ctx.save();
        ctx.translate(x, 0.06 * h);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-h * 0.1, -h * 0.1, h * 0.2, h * 0.2);
        ctx.restore();
      }
      bolts(ctx, len, h, '#1e252d');
      break;
    }
    case 'thruster': {
      ctx.fillStyle = dark;
      for (const t of [0.3, 0.55, 0.8]) ctx.fillRect(len * t - 2, -h / 2, 4, h);
      ctx.fillStyle = light;
      ctx.fillRect(h * 0.5, -h * 0.34, len - h, h * 0.14);
      // Nozzle at the a end: exhaust comes out the back.
      ctx.fillStyle = '#3a2a22';
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.35);
      ctx.lineTo(-h * 0.6, -h * 0.62);
      ctx.lineTo(-h * 0.6, h * 0.62);
      ctx.lineTo(0, h * 0.35);
      ctx.closePath();
      ctx.fill();
      break;
    }
    default:
      break;
  }
}

function bolts(ctx, len, h, color) {
  ctx.fillStyle = color;
  const r = Math.max(1.5, h * 0.17);
  ctx.beginPath();
  ctx.arc(h * 0.45, 0, r, 0, Math.PI * 2);
  ctx.arc(len - h * 0.45, 0, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawBreak(ctx, len, h, mat, fill) {
  // A jagged snapped end at the tip (x = len).
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(len - h * 0.5, -h / 2);
  const teeth = mat.id === 'steel' || mat.id === 'ironroad' ? 3 : 5;
  for (let i = 0; i <= teeth; i++) {
    const y = -h / 2 + (h * i) / teeth;
    const x = len + (i % 2 === 0 ? h * 0.9 : h * 0.1);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(len - h * 0.5, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (mat.id === 'wood' || mat.id === 'road') {
    ctx.strokeStyle = '#f7e2bf';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(len - h * 0.2, -h * 0.2);
    ctx.lineTo(len + h * 0.6, -h * 0.05);
    ctx.stroke();
  }
}

/** A steam piston: a thick barrel from the a end and a bright rod that slides out of it. */
function drawPiston(ctx, len, w, mat, opts, mode, stress) {
  const baseLen = (opts.basePx ?? len) * 0.62;
  const barrel = Math.min(len - 4, baseLen);
  const tint = mode === 'test' ? mixRGB(mat.color, stressRGB(stress), 0.45) : mat.color;
  ctx.fillStyle = INK;
  roundBar(ctx, barrel - 4, -w * 0.22 - 2, len - barrel + 6, w * 0.44 + 4, w * 0.22);
  ctx.fill();
  ctx.fillStyle = mat.light;
  roundBar(ctx, barrel - 4, -w * 0.22, len - barrel + 4, w * 0.44, w * 0.2);
  ctx.fill();
  ctx.fillStyle = INK;
  roundBar(ctx, -2, -w / 2 - 2, barrel + 4, w + 4, 4);
  ctx.fill();
  ctx.fillStyle = tint;
  roundBar(ctx, 0, -w / 2, barrel, w, 3);
  ctx.fill();
  ctx.fillStyle = mat.dark;
  for (const t of [0.25, 0.6, 0.92]) ctx.fillRect(barrel * t - 2, -w / 2, 4, w);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(3, -w * 0.38, barrel - 6, w * 0.16);
  // The rod's end eye.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(len, 0, w * 0.32 + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mat.light;
  ctx.beginPath();
  ctx.arc(len, 0, w * 0.32, 0, Math.PI * 2);
  ctx.fill();
  if (opts.extended) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(barrel + 6, -w * 0.7, w * 0.35, 0, Math.PI * 2);
    ctx.arc(barrel + 14, -w * 0.95, w * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A blast charge strapped to a node, its fuse burning down to `left` seconds. */
export function drawCharge(ctx, cam, x, y, left = null, time = 0) {
  const px = cam.sx(x);
  const py = cam.sy(y);
  const s = Math.max(5, cam.zoom * 0.2);
  ctx.save();
  ctx.translate(px, py);
  ctx.fillStyle = INK;
  ctx.fillRect(-s * 1.6 - 2, -s * 1.1 - 2, s * 3.2 + 4, s * 2.2 + 4);
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(i * s - s * 0.45, -s * 1.1, s * 0.9, s * 2.2);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(i * s - s * 0.3, -s * 1.0, s * 0.2, s * 2.0);
  }
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(-s * 1.6, -s * 0.2, s * 3.2, s * 0.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.1);
  ctx.quadraticCurveTo(s * 0.8, -s * 2.2, s * 1.4, -s * 2.4);
  ctx.stroke();
  if (left !== null) {
    const flick = 0.6 + 0.4 * Math.sin(time * 40);
    ctx.fillStyle = `rgba(255, 220, 90, ${flick})`;
    ctx.beginPath();
    ctx.arc(s * 1.4, -s * 2.4, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = headFont(Math.max(9, Math.round(s * 1.3)));
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.strokeText(`${left.toFixed(1)}s`, s * 2, -s * 2.4);
    ctx.fillStyle = '#ffcf5a';
    ctx.fillText(`${left.toFixed(1)}s`, s * 2, -s * 2.4);
  }
  ctx.restore();
}

function drawRope(ctx, len, w, mat, opts, mode, stress) {
  const sag = opts.slack ? Math.min(len * 0.12, 18) : 0;
  const color = mode === 'test' ? mixRGB(mat.color, stressRGB(stress), 0.55) : mat.color;
  ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len / 2, sag * 2, len, 0);
  };
  if (mode === 'test' && stress > 0.72) {
    ctx.strokeStyle = stressColor(stress, 0.45);
    ctx.lineWidth = w + 8;
    path();
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = w + 3;
  path();
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  path();
  ctx.stroke();
  // Twist marks.
  ctx.strokeStyle = mat.dark;
  ctx.lineWidth = Math.max(1, w * 0.35);
  ctx.setLineDash([Math.max(2, w * 0.8), Math.max(3, w * 1.1)]);
  path();
  ctx.stroke();
  ctx.setLineDash([]);
  if (opts.stub) {
    ctx.strokeStyle = mat.light;
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(len, 0);
      ctx.lineTo(len + 7, i * 5);
      ctx.stroke();
    }
  }
}

/** A joint bolt where members meet. */
export function drawNode(ctx, cam, x, y, mode = 'test', opts = {}) {
  const px = cam.sx(x);
  const py = cam.sy(y);
  const r = Math.max(3.5, cam.zoom * 0.11) * (opts.scale ?? 1);
  ctx.beginPath();
  ctx.arc(px, py, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fillStyle = mode === 'build' ? (opts.hover ? '#ffe08a' : '#f4f8fc') : '#c9a04a';
  ctx.fill();
}

/** A striped puffcap balloon on its tether. */
export function drawBalloon(ctx, cam, x, y, radius, time = 0, popped = false) {
  const px = cam.sx(x);
  const py = cam.sy(y);
  const r = radius * cam.zoom;
  if (popped) return;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.sin(time * 1.7) * 0.05);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.86 + 3, r + 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a03d';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.86, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#fbe3b0';
  for (let i = -2; i <= 2; i += 2) ctx.fillRect(i * r * 0.3 - r * 0.1, -r, r * 0.2, r * 2);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.42, r * 0.16, r * 0.28, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8641f';
  ctx.beginPath();
  ctx.moveTo(-r * 0.15, r * 0.95);
  ctx.lineTo(r * 0.15, r * 0.95);
  ctx.lineTo(0, r * 1.15);
  ctx.fill();
  ctx.restore();
}
