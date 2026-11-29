// Island rock: each terrain polygon is filled with banded sandstone strata, inked, topped with
// grass where an edge faces up and hung with roots where it faces down. Scenery spires are drawn
// darker and behind. Anchors are brass bolt plates set into the rock.

import { INK } from './palette.js';

const STRATA_BY_THEME = {
  sky: ['#b08566', '#9c7358', '#a87d5f', '#8f684f', '#9a7156'],
  ember: ['#5e4b55', '#4f3e48', '#665260', '#47363f', '#584551'],
};
const CAPS = { sky: ['#3f7a32', '#74b553', '#5a9a3f'], ember: ['#5a5048', '#9a8f7a', '#7a705f'] };
let STRATA = STRATA_BY_THEME.sky;
let CAP = CAPS.sky;
let EMBER = false;

/** Pick the rock and grass colours of a world before drawing its terrain. */
export function setTerrainTheme(theme) {
  STRATA = STRATA_BY_THEME[theme] ?? STRATA_BY_THEME.sky;
  CAP = CAPS[theme] ?? CAPS.sky;
  EMBER = theme === 'ember';
}

function tracePolygon(ctx, cam, pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const x = cam.sx(pts[i]);
    const y = cam.sy(pts[i + 1]);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawScenery(ctx, cam, polygons = []) {
  for (const pts of polygons) {
    ctx.save();
    tracePolygon(ctx, cam, pts);
    const g = ctx.createLinearGradient(0, cam.sy(6), 0, cam.sy(0));
    g.addColorStop(0, '#7b6a7e');
    g.addColorStop(1, '#5c4c60');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(29, 23, 36, 0.7)';
    ctx.stroke();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 7; y += 0.9) {
      ctx.beginPath();
      ctx.moveTo(cam.sx(pts[0] - 2), cam.sy(y));
      ctx.lineTo(cam.sx(pts[2] + 2), cam.sy(y + 0.2));
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawTerrain(ctx, cam, shapes) {
  for (const shape of shapes) {
    const pts = shape.points;
    ctx.save();
    tracePolygon(ctx, cam, pts);
    ctx.fillStyle = STRATA[0];
    ctx.fill();
    ctx.clip();
    // Strata bands, gently wavy, every 1.4 m of depth.
    const { minX, minY, maxX, maxY } = shape.bounds;
    let k = 0;
    for (let y = maxY - 0.9; y > minY - 1.5; y -= 1.4, k++) {
      ctx.fillStyle = STRATA[(k % (STRATA.length - 1)) + 1];
      ctx.beginPath();
      ctx.moveTo(cam.sx(minX - 1), cam.sy(y));
      for (let x = minX - 1; x <= maxX + 1; x += 1.5) ctx.lineTo(cam.sx(x), cam.sy(y + Math.sin(x * 0.7 + k) * 0.18));
      ctx.lineTo(cam.sx(maxX + 1), cam.sy(y - 0.7));
      for (let x = maxX + 1; x >= minX - 1; x -= 1.5) ctx.lineTo(cam.sx(x), cam.sy(y - 0.7 + Math.sin(x * 0.9 + k * 2) * 0.14));
      ctx.closePath();
      ctx.fill();
    }
    // Shade toward the underside, and speckles of pebbles.
    const shade = ctx.createLinearGradient(0, cam.sy(maxY), 0, cam.sy(minY));
    shade.addColorStop(0, 'rgba(60, 30, 40, 0)');
    shade.addColorStop(1, 'rgba(60, 30, 50, 0.55)');
    ctx.fillStyle = shade;
    ctx.fillRect(cam.sx(minX) - 4, cam.sy(maxY) - 4, (maxX - minX) * cam.zoom + 8, (maxY - minY) * cam.zoom + 8);
    if (EMBER) {
      // Glowing seams of the cinder rock.
      ctx.strokeStyle = 'rgba(255, 140, 60, 0.75)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 9; i++) {
        const x = minX + ((i * 5.37 + 1.3) % 1) * (maxX - minX);
        const y = minY + ((i * 2.71 + 0.4) % 1) * (maxY - minY) * 0.85;
        ctx.beginPath();
        ctx.moveTo(cam.sx(x), cam.sy(y));
        ctx.lineTo(cam.sx(x + 0.6), cam.sy(y - 0.5));
        ctx.lineTo(cam.sx(x + 0.3), cam.sy(y - 1.1));
        ctx.lineTo(cam.sx(x + 0.9), cam.sy(y - 1.6));
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(60, 40, 30, 0.25)';
    for (let i = 0; i < 60; i++) {
      const x = minX + ((i * 7.31) % 1) * (maxX - minX);
      const y = minY + ((i * 3.77) % 1) * (maxY - minY);
      ctx.beginPath();
      ctx.arc(cam.sx(x), cam.sy(y), 1.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    tracePolygon(ctx, cam, pts);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
    drawEdgeDetails(ctx, cam, shape);
  }
}

function drawEdgeDetails(ctx, cam, shape) {
  shape.edges.forEach((e, i) => {
    const x0 = cam.sx(e.ax);
    const y0 = cam.sy(e.ay);
    const x1 = cam.sx(e.bx);
    const y1 = cam.sy(e.by);
    if (e.ny > 0.6) {
      // Grass cap with tufts.
      ctx.strokeStyle = CAP[0];
      ctx.lineWidth = Math.max(5, cam.zoom * 0.22);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0 + 1);
      ctx.lineTo(x1, y1 + 1);
      ctx.stroke();
      ctx.strokeStyle = CAP[1];
      ctx.lineWidth = Math.max(3, cam.zoom * 0.12);
      ctx.beginPath();
      ctx.moveTo(x0, y0 - 1);
      ctx.lineTo(x1, y1 - 1);
      ctx.stroke();
      const len = Math.hypot(x1 - x0, y1 - y0);
      ctx.strokeStyle = CAP[2];
      ctx.lineWidth = 2;
      for (let s = 12; s < len; s += 23 + (i % 5) * 3) {
        const t = s / len;
        const gx = x0 + (x1 - x0) * t;
        const gy = y0 + (y1 - y0) * t;
        ctx.beginPath();
        ctx.moveTo(gx - 3, gy - 2);
        ctx.lineTo(gx - 1, gy - 9);
        ctx.moveTo(gx + 1, gy - 2);
        ctx.lineTo(gx + 4, gy - 8);
        ctx.stroke();
      }
    } else if (e.ny < -0.45) {
      // Roots hanging from the underside.
      const len = Math.hypot(x1 - x0, y1 - y0);
      ctx.strokeStyle = 'rgba(70, 45, 35, 0.85)';
      ctx.lineWidth = 2;
      for (let s = 20; s < len; s += 47 + (i % 4) * 11) {
        const t = s / len;
        const rx = x0 + (x1 - x0) * t;
        const ry = y0 + (y1 - y0) * t;
        const drop = 18 + ((s * 13 + i * 7) % 30);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.bezierCurveTo(rx + 6, ry + drop * 0.4, rx - 6, ry + drop * 0.7, rx + 2, ry + drop);
        ctx.stroke();
      }
    }
  });
}

/** A brass anchor plate with a bolt, drawn at an anchor node. */
export function drawAnchor(ctx, cam, x, y, highlight = false) {
  const px = cam.sx(x);
  const py = cam.sy(y);
  const r = Math.max(7, cam.zoom * 0.26);
  ctx.save();
  ctx.fillStyle = highlight ? '#ffe08a' : '#d9a441';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const vx = px + Math.cos(a) * r;
    const vy = py + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a5520';
  ctx.beginPath();
  ctx.arc(px, py, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
