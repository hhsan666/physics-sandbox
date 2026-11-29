// Composes a frame of the world: sky and far islands, scenery spires, island rock, the player's
// rig (members coloured by stress, nodes, wheels, balloons, thruster flames), the client's vehicle
// and cargo with their motion trails, effects, and the cloud sea in front. In build mode the same
// world sits under the blueprint grid with the design drawn clean and the next member previewed.

import { MATERIALS } from '../parts/materials.js';
import { VEHICLES } from '../parts/vehicles.js';
import { BRASS, INK, PAPER, bodyFont, headFont, stressColor } from './palette.js';
import { drawProps } from './props.js';
import { closestOnSegment } from '../core/vec2.js';
import { drawAnchor, drawScenery, drawTerrain, setTerrainTheme } from './terrain.js';
import { drawBalloon, drawCharge, drawMember, drawNode } from './members.js';
import { crateLabel, drawCrate, drawLamp, drawProbePod, drawVehicle, drawWheel } from './vehicles.js';
import { drawTrail } from './particles.js';
import { VIEW_H, VIEW_W } from './camera.js';

export function drawWorld(ctx, cam, contract, backdrop, shapes, time) {
  backdrop.draw(ctx, cam, time);
  drawScenery(ctx, cam, contract.scenery ?? []);
  setTerrainTheme(backdrop.theme);
  drawTerrain(ctx, cam, shapes);
  drawProps(ctx, cam, contract, time);
  if (contract.goalX !== undefined && contract.kind !== 'tower') drawGoalFlag(ctx, cam, contract);
}

/** The path the payload took on the previous attempt, faint and dashed, labelled at its end. */
export function drawGhostTrail(ctx, cam, points, label = 'LAST TRY') {
  if (!points || points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(40, 30, 60, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([3, 6]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(cam.sx(p.x), cam.sy(p.y)) : ctx.lineTo(cam.sx(p.x), cam.sy(p.y))));
  ctx.stroke();
  ctx.setLineDash([]);
  const end = points.at(-1);
  const ex = cam.sx(end.x);
  const ey = cam.sy(end.y);
  ctx.fillStyle = 'rgba(40, 30, 60, 0.75)';
  ctx.beginPath();
  ctx.arc(ex, ey, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = bodyFont(10, 900);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(251,243,228,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeText(label, ex + 8, ey);
  ctx.fillStyle = 'rgba(40, 30, 60, 0.95)';
  ctx.fillText(label, ex + 8, ey);
  ctx.restore();
}

/**
 * The last test laid over the blueprint: each member glows with the peak stress it reached, and a
 * red cross marks every place a member snapped, so the next fix goes where the last design failed.
 */
export function drawLastTestHeat(ctx, cam, blueprint, last) {
  if (!last) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (const m of blueprint.members) {
    const heat = last.heat.get(m.id);
    if (heat === undefined || heat < 0.45) continue;
    const a = blueprint.node(m.a);
    const b = blueprint.node(m.b);
    ctx.strokeStyle = stressColor(heat, 0.55);
    ctx.lineWidth = Math.max(10, cam.zoom * 0.5);
    ctx.beginPath();
    ctx.moveTo(cam.sx(a.x), cam.sy(a.y));
    ctx.lineTo(cam.sx(b.x), cam.sy(b.y));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Red crosses where the last test snapped, with when it happened. Only snaps on the design as it
 * stands count: pieces that broke again while falling are left out.
 */
export function drawLastTestBreaks(ctx, cam, last, blueprint = null) {
  if (!last) return;
  const nearDesign = (e) => {
    if (!blueprint) return true;
    return blueprint.members.some((m) => {
      const a = blueprint.node(m.a);
      const b = blueprint.node(m.b);
      return closestOnSegment(e.x, e.y, a.x, a.y, b.x, b.y).d2 < 0.6 * 0.6;
    });
  };
  ctx.save();
  const labels = []; // label boxes already drawn: a label that would cover one is left out
  last.breaks.filter(nearDesign).slice(0, 8).forEach((e) => {
    const x = cam.sx(e.x);
    const y = cam.sy(e.y);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 8);
    ctx.lineTo(x + 8, y + 8);
    ctx.moveTo(x + 8, y - 8);
    ctx.lineTo(x - 8, y + 8);
    ctx.stroke();
    ctx.strokeStyle = '#ff4a3a';
    ctx.lineWidth = 4;
    ctx.stroke();
    const str = `SNAPPED ${e.time.toFixed(1)}s`;
    ctx.font = headFont(10);
    const w = ctx.measureText(str).width + 12;
    const box = { x0: x + 10, y0: y + 4, x1: x + 10 + w, y1: y + 22 };
    if (labels.length < 3 && !labels.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) {
      labels.push(box);
      ctx.fillStyle = 'rgba(160, 20, 20, 0.92)';
      ctx.beginPath();
      ctx.roundRect(box.x0, box.y0, w, 18, 5);
      ctx.fill();
      ctx.fillStyle = PAPER;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(str, x + 16, y + 13);
    }
  });
  ctx.restore();
}

function drawGoalFlag(ctx, cam, contract) {
  const gx = contract.goalX;
  const top = contract.kind === 'flight' ? -2 : 0;
  const x = cam.sx(gx);
  const y = cam.sy(top);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 2.4 * cam.zoom);
  ctx.stroke();
  ctx.fillStyle = '#e73c3c';
  ctx.beginPath();
  ctx.moveTo(x, y - 2.4 * cam.zoom);
  ctx.lineTo(x + 1.1 * cam.zoom, y - 2.1 * cam.zoom);
  ctx.lineTo(x, y - 1.8 * cam.zoom);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.font = headFont(Math.max(9, Math.round(cam.zoom * 0.32)));
  ctx.fillStyle = PAPER;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.textAlign = 'left';
  ctx.strokeText('GOAL', x + 4, y - 0.6 * cam.zoom);
  ctx.fillText('GOAL', x + 4, y - 0.6 * cam.zoom);
}

/** The live rig during a test. */
export function drawRig(ctx, cam, rig, run, effects, time) {
  const world = rig.world;
  // Trails first, under everything that moves.
  if (run) {
    drawTrail(ctx, cam, run.trail, 'rgba(255, 255, 255, 0.9)', 4);
    for (const tr of run.crateTrails.values()) drawTrail(ctx, cam, tr, 'rgba(255, 214, 120, 0.9)', 3);
  }
  // Members: surfaces last so decks sit on top of their trusses.
  const joints = world.joints.filter((j) => j.material.id !== 'frame' && j.material.id !== 'crate' && j.material.id !== 'pod');
  joints.sort((a, b) => (a.surface ? 1 : 0) - (b.surface ? 1 : 0));
  for (const j of joints) {
    drawMember(ctx, cam, j.a.x, j.a.y, j.b.x, j.b.y, j.material, {
      stress: j.stress, mode: 'test', stub: j.stub, braced: j.braced, slack: j.slack, time,
      basePx: j.piston ? j.piston.base * cam.zoom : undefined, extended: j.piston?.extended,
    });
  }
  for (const p of world.particles) {
    if (p.tag === 'anchor') drawAnchor(ctx, cam, p.x, p.y);
    else if ((p.tag === 'node' || p.tag === 'old') && p.kind !== 'wheel') drawNode(ctx, cam, p.x, p.y, 'test');
  }
  for (const c of rig.charges ?? []) {
    if (c.done || !c.node.alive) continue;
    const left = run && run.state !== 'settling' ? Math.max(0, 0.9 + c.fuse - run.time) : 0.9 + c.fuse;
    drawCharge(ctx, cam, c.node.x, c.node.y, left, time);
  }
  for (const w of rig.wheels) if (w.alive) drawWheel(ctx, cam, w, 'cog');
  for (const b of rig.balloons) {
    if (b.bag.alive && !b.tether.broken) drawBalloon(ctx, cam, b.bag.x, b.bag.y, b.bag.radius / 0.8, time);
    else if (b.bag.alive) drawBalloon(ctx, cam, b.bag.x, b.bag.y, b.bag.radius / 0.8, time);
  }
  if (rig.mounts.pod.length === 2) drawProbePod(ctx, cam, rig.mounts.pod[0], rig.mounts.pod[1], time);
  if (rig.mounts.lamp) drawLamp(ctx, cam, rig.mounts.lamp, run && run.state !== 'settling', time, rig.contract.mountStyle);
  if (rig.vehicle) {
    const label = crateLabel(rig.vehicle);
    for (const c of rig.vehicle.crates) if (c.corners[0].alive) drawCrate(ctx, cam, c, label);
    drawVehicle(ctx, cam, rig.vehicle, time);
  }
  effects.draw(ctx, cam);
}

/** The blueprint grid over the build zone. */
export function drawBlueprintGrid(ctx, cam, zone) {
  const x0 = cam.sx(zone.minX);
  const x1 = cam.sx(zone.maxX);
  const y0 = cam.sy(zone.maxY);
  const y1 = cam.sy(zone.minY);
  ctx.save();
  ctx.fillStyle = 'rgba(31, 79, 122, 0.42)';
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = 'rgba(200, 230, 255, 0.16)';
  ctx.lineWidth = 1;
  for (let x = Math.ceil(zone.minX * 2) / 2; x <= zone.maxX; x += 0.5) {
    ctx.beginPath();
    ctx.moveTo(cam.sx(x), y0);
    ctx.lineTo(cam.sx(x), y1);
    ctx.stroke();
  }
  for (let y = Math.ceil(zone.minY * 2) / 2; y <= zone.maxY; y += 0.5) {
    ctx.beginPath();
    ctx.moveTo(x0, cam.sy(y));
    ctx.lineTo(x1, cam.sy(y));
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200, 230, 255, 0.4)';
  for (let x = Math.ceil(zone.minX); x <= zone.maxX; x += 1) {
    if (x % 2 !== 0) continue;
    ctx.beginPath();
    ctx.moveTo(cam.sx(x), y0);
    ctx.lineTo(cam.sx(x), y1);
    ctx.stroke();
  }
  for (let y = Math.ceil(zone.minY); y <= zone.maxY; y += 1) {
    if (y % 2 !== 0) continue;
    ctx.beginPath();
    ctx.moveTo(x0, cam.sy(y));
    ctx.lineTo(x1, cam.sy(y));
    ctx.stroke();
  }
  ctx.setLineDash([10, 6]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.setLineDash([]);
  ctx.font = bodyFont(10, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('BUILD ZONE · 0.5 m GRID', x0 + 6, y0 - 4);
  ctx.restore();
}

/** The design in build mode, with the hovered parts and the next member's preview. */
export function drawBlueprintDesign(ctx, cam, editor, contract, time) {
  const bp = editor.blueprint;
  if (contract.vehicle) drawVehicleGhost(ctx, cam, contract);
  for (const m of bp.members) {
    const a = bp.node(m.a);
    const b = bp.node(m.b);
    drawMember(ctx, cam, a.x, a.y, b.x, b.y, MATERIALS[m.material], { mode: 'build', selected: editor.hoverMember?.id === m.id });
  }
  for (const n of bp.nodes) {
    if (n.anchor) drawAnchor(ctx, cam, n.x, n.y, editor.hoverNode?.id === n.id);
    else if (n.mount === 'lamp') drawLamp(ctx, cam, n, false, time, contract.mountStyle);
    else drawNode(ctx, cam, n.x, n.y, 'build', { hover: editor.hoverNode?.id === n.id });
  }
  for (const p of bp.parts) if (p.part === 'charge') drawCharge(ctx, cam, bp.node(p.node).x, bp.node(p.node).y, null, time);
  const pods = bp.nodes.filter((n) => n.mount === 'pod');
  if (pods.length === 2) drawProbePod(ctx, cam, pods[0], pods[1], time);
  for (const p of bp.parts) {
    const n = bp.node(p.node);
    if (p.part === 'wheel') drawWheel(ctx, cam, { x: n.x, y: n.y, wheel: { radius: 0.5, angle: 0 } }, 'cog');
    if (p.part === 'balloon') {
      drawMember(ctx, cam, n.x, n.y, n.x, n.y + 2.6, MATERIALS.rope, { mode: 'build' });
      drawBalloon(ctx, cam, n.x, n.y + 2.6, 0.95, time);
    }
  }
  const pv = editor.preview();
  if (pv) {
    drawMember(ctx, cam, pv.a.x, pv.a.y, pv.b.x, pv.b.y, pv.material, { mode: 'ghost', invalid: Boolean(pv.problem) });
    const mx = cam.sx((pv.a.x + pv.b.x) / 2);
    const my = cam.sy((pv.a.y + pv.b.y) / 2) - 18;
    const str = pv.problem ? pv.problem.toUpperCase() : `${pv.length.toFixed(1)} m · $${pv.cost}`;
    ctx.font = headFont(12);
    const w = ctx.measureText(str).width + 14;
    ctx.fillStyle = pv.problem ? 'rgba(231,60,60,0.95)' : 'rgba(251,243,228,0.95)';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mx - w / 2, my - 11, w, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pv.problem ? PAPER : INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, mx, my + 1);
  }
  // Cursor crosshair at the snapped point.
  const cx = cam.sx(editor.cursor.x);
  const cy = cam.sy(editor.cursor.y);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.moveTo(cx - 12, cy);
  ctx.lineTo(cx - 4, cy);
  ctx.moveTo(cx + 4, cy);
  ctx.lineTo(cx + 12, cy);
  ctx.moveTo(cx, cy - 12);
  ctx.lineTo(cx, cy - 4);
  ctx.moveTo(cx, cy + 4);
  ctx.lineTo(cx, cy + 12);
  ctx.stroke();
}

/** Where the client's vehicle will start, drawn as a dashed outline. */
function drawVehicleGhost(ctx, cam, contract) {
  const spec = VEHICLES[contract.vehicle.type];
  const x = cam.sx(contract.vehicle.x - spec.length / 2);
  const y = cam.sy(contract.vehicle.y);
  const w = spec.length * cam.zoom;
  const h = (spec.height + spec.wheelRadius * 2 + 0.6) * cam.zoom;
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y - h, w, h);
  ctx.setLineDash([]);
  ctx.font = bodyFont(10, 800);
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const label = `${spec.name.toUpperCase()} STARTS HERE`;
  // Keep the label on screen when the start lies at the edge of the view.
  const half = ctx.measureText(label).width / 2 + 6;
  ctx.fillText(label, Math.max(half, Math.min(VIEW_W - half, x + w / 2)), y - h - 3);
  ctx.restore();
}

export function vignette(ctx) {
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.45, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(20,10,30,0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}
