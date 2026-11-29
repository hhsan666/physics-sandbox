// Heads-up panels for the build and test screens: the contract card with the client's portrait
// and speech bubble, the campaign route, the live goal checklist, the member status census with
// the material legend, the budget meter and part card, the simulation counters and the Crisis
// Call decision panel with its prices and collapse risks.

import { CONDITION_COLORS, BRASS, INK, PAPER, bodyFont, headFont, stressColor } from '../render/palette.js';
import { drawPortrait } from '../render/portraits.js';
import { MATERIALS, NODE_PARTS, toolInfo } from '../parts/materials.js';
import { CONTRACTS, WORLDS, worldOf } from '../campaign/contracts.js';
import { keyCap, meter, outlinedText, panel, roundRect, speechBubble, star, text } from './widgets.js';
import { priceLabel } from '../build/toolbar.js';

export function drawContractCard(ctx, contract, client, line, opts = {}) {
  const x = 10;
  const y = 10;
  const w = opts.width ?? 344;
  panel(ctx, x, y, w, 74);
  drawPortrait(ctx, client, x + 38, y + 37, 58);
  const label = contract.sandbox ? 'SANDBOX' : `CONTRACT ${contract.index} OF ${CONTRACTS.length}`;
  ctx.fillStyle = BRASS;
  ctx.font = headFont(11);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(label, x + 76, y + 9);
  outlinedText(ctx, contract.title.toUpperCase(), x + 76, y + 23, headFont(17), PAPER, INK, 3, 'left', 'top');
  text(ctx, `${client.name} · ${client.title}`, x + 76, y + 47, 11, 'rgba(251,243,228,0.8)', 700, 'left', 'top');
  if (Number.isFinite(contract.budget)) text(ctx, `Budget $${contract.budget.toLocaleString('en-US')}`, x + 76, y + 61, 10, BRASS, 800, 'left', 'top');
  else text(ctx, 'Unlimited budget · every part', x + 76, y + 61, 10, BRASS, 800, 'left', 'top');
  if (opts.attempt) {
    const tag = `ATTEMPT ${opts.attempt}`;
    ctx.font = headFont(10);
    const tw = ctx.measureText(tag).width + 14;
    roundRect(ctx, x + w - tw - 8, y + 8, tw, 18, 6);
    ctx.fillStyle = BRASS;
    ctx.fill();
    text(ctx, tag, x + w - 8 - tw / 2, y + 21, 10, INK, 900, 'center');
  }
  if (line) speechBubble(ctx, x + 76, y + 82, opts.bubbleWidth ?? 268, `“${line}”`, opts.bubbleSize ?? 12);
}

/** The campaign route: contracts 1 to 5 as stops, the current one ringed, best stars beneath. */
export function drawRouteBar(ctx, ledger, current, progress = null) {
  const x = 366;
  const y = 10;
  const w = 296;
  panel(ctx, x, y, w, progress ? 74 : 56);
  const world = worldOf(current ?? CONTRACTS[0]);
  const route = CONTRACTS.filter((c) => (c.world ?? 1) === world.id);
  ctx.fillStyle = BRASS;
  ctx.font = headFont(11);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`${world.name.toUpperCase()} · WORLD ${world.id}/${WORLDS.length}`, x + 10, y + 7);
  const stars = ledger ? ledger.totalStars() : 0;
  text(ctx, `★ ${stars}/${CONTRACTS.length * 3}`, x + w - 10, y + 7, 11, BRASS, 800, 'right', 'top');
  const x0 = x + 26;
  const x1 = x + w - 26;
  const ly = y + 32;
  ctx.strokeStyle = 'rgba(251,243,228,0.35)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x0, ly);
  ctx.lineTo(x1, ly);
  ctx.stroke();
  route.forEach((c, i) => {
    const cx = x0 + ((x1 - x0) * i) / (route.length - 1);
    const rec = ledger?.record(c.id);
    const isCur = current && c.id === current.id;
    const done = rec && rec.stars > 0;
    if (done || isCur) {
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = 4;
      if (i > 0) {
        ctx.beginPath();
        ctx.moveTo(cx - (x1 - x0) / (route.length - 1), ly);
        ctx.lineTo(cx, ly);
        ctx.stroke();
      }
    }
    ctx.beginPath();
    ctx.arc(cx, ly, isCur ? 11 : 8, 0, Math.PI * 2);
    ctx.fillStyle = isCur ? BRASS : done ? '#3ec46d' : '#4a3f52';
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = isCur || done ? INK : PAPER;
    ctx.font = headFont(10);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(c.index), cx, ly + 0.5);
    const best = rec?.stars ?? 0;
    for (let s = 0; s < 3; s++) star(ctx, cx - 9 + s * 9, ly + 16, 3.6, s < best);
  });
  if (progress) {
    const px = x + 10;
    const py = y + 56;
    const pw = w - 20;
    meter(ctx, px, py, pw, 10, progress.value, progress.max, '#5fd0d8');
    const f = Math.max(0, Math.min(1, progress.value / progress.max));
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    ctx.moveTo(px + pw * f, py - 3);
    ctx.lineTo(px + pw * f + 6, py + 5);
    ctx.lineTo(px + pw * f, py + 13);
    ctx.fill();
    text(ctx, progress.label, px + pw, py - 4, 10, PAPER, 800, 'right', 'bottom');
  }
}

/** The goal checklist, each line ticked, crossed or pending with its live reading. */
export function drawGoals(ctx, goals, opts = {}) {
  const w = opts.width ?? 340;
  const x = opts.x ?? 1024 - w - 10;
  const y = opts.y ?? 10;
  const h = 26 + goals.length * 22;
  panel(ctx, x, y, w, h, opts.title ?? 'GOALS  ★ = one goal met');
  goals.forEach((g, i) => {
    const ly = y + 28 + i * 22;
    const state = g.state; // 'met' | 'failed' | 'pending'
    roundRect(ctx, x + 10, ly, 16, 16, 3);
    ctx.fillStyle = state === 'met' ? '#3ec46d' : state === 'failed' ? '#e73c3c' : 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (state === 'met') {
      ctx.moveTo(x + 13, ly + 8);
      ctx.lineTo(x + 17, ly + 12);
      ctx.lineTo(x + 23, ly + 4);
    } else if (state === 'failed') {
      ctx.moveTo(x + 14, ly + 4);
      ctx.lineTo(x + 22, ly + 12);
      ctx.moveTo(x + 22, ly + 4);
      ctx.lineTo(x + 14, ly + 12);
    }
    ctx.stroke();
    text(ctx, g.text, x + 34, ly + 12, 12, PAPER, 700);
    if (g.detail) text(ctx, g.detail, x + w - 10, ly + 12, 11, state === 'failed' ? '#ff8a7a' : BRASS, 800, 'right');
  });
  return h;
}

/** Member status: intact, strained, cracked and snapped counts with the current worst marked. */
export function drawCensus(ctx, counts, x = 862, y = 116, opts = {}) {
  const w = 152;
  const rows = [
    ['intact', 'INTACT', '< 50%'], ['strained', 'STRAINED', '50-80%'], ['cracked', 'CRACKED', '> 80%'], ['snapped', 'SNAPPED', 'broken'],
  ];
  const total = Math.max(1, counts.intact + counts.strained + counts.cracked + counts.snapped);
  const now = opts.now ?? (counts.snapped > 0 && opts.recentSnap ? 'snapped' : counts.cracked > 0 ? 'cracked' : counts.strained > 0 ? 'strained' : 'intact');
  const h = 30 + rows.length * 25;
  panel(ctx, x, y, w, h, 'MEMBER STATUS');
  rows.forEach(([id, label, range], i) => {
    const ry = y + 26 + i * 25;
    const isNow = id === now;
    if (isNow) {
      roundRect(ctx, x + 4, ry - 2, w - 8, 23, 5);
      ctx.fillStyle = 'rgba(227,176,75,0.22)';
      ctx.fill();
      ctx.strokeStyle = BRASS;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = CONDITION_COLORS[id];
    roundRect(ctx, x + 9, ry + 3, 12, 12, 3);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, label, x + 27, ry + 13, 11, PAPER, 800);
    text(ctx, String(counts[id]), x + w - 12, ry + 13, 13, isNow ? BRASS : PAPER, 900, 'right');
    meter(ctx, x + 27, ry + 16, w - 64, 3, counts[id], total, CONDITION_COLORS[id], 'rgba(255,255,255,0.08)');
    if (isNow) text(ctx, '◀ NOW', x + w - 34, ry + 13, 8, BRASS, 900, 'right');
  });
  return h;
}

/** Swatches of every material the contract uses, with its pull limit, in two columns. */
export function drawLegend(ctx, tools, x = 862, y = 250) {
  const mats = tools.filter((t) => MATERIALS[t] || NODE_PARTS[t]);
  const w = 152;
  const rows = Math.ceil(mats.length / 2);
  const h = 28 + rows * 26 + 22;
  panel(ctx, x, y, w, h, 'MATERIALS · kN LIMIT');
  mats.forEach((id, i) => {
    const info = toolInfo(id);
    const cx = x + 8 + (i % 2) * 72;
    const ry = y + 24 + Math.floor(i / 2) * 26;
    ctx.fillStyle = INK;
    ctx.fillRect(cx, ry + 2, 22, 10);
    ctx.fillStyle = info.color;
    ctx.fillRect(cx + 2, ry + 4, 18, 6);
    text(ctx, info.short.length > 6 ? info.short.slice(0, 6) : info.short, cx + 26, ry + 11, 9, PAPER, 800);
    const m = MATERIALS[id];
    const spec = m ? (m.rope ? `${Math.round(m.tension / 1000)} pull` : m.thrust ? `${(m.thrust / 1000).toFixed(1)} push` : `${Math.round(m.tension / 1000)}/${Math.round(m.compression / 1000)}`) : priceLabel(id);
    text(ctx, spec, cx + 26, ry + 22, 8, 'rgba(251,243,228,0.72)', 700);
  });
  // Stress ramp.
  const ry = y + h - 18;
  const g = ctx.createLinearGradient(x + 10, 0, x + w - 10, 0);
  for (const s of [0, 0.5, 0.78, 1]) g.addColorStop(s, stressColor(s));
  ctx.fillStyle = g;
  roundRect(ctx, x + 10, ry, w - 20, 8, 4);
  ctx.fill();
  text(ctx, 'calm', x + 10, ry + 16, 8, 'rgba(251,243,228,0.7)', 700);
  text(ctx, 'limit', x + w - 10, ry + 16, 8, 'rgba(251,243,228,0.7)', 700, 'right');
  return h;
}

/** The payload's state machine as a strip of chips, the current state raised and marked NOW. */
export function drawStateStrip(ctx, machine, x = 10, y = 508) {
  ctx.font = headFont(10);
  const label = `${machine.label} STATE`;
  const labelW = ctx.measureText(label).width + 16;
  const chipW = machine.states.map((s) => {
    ctx.font = headFont(10);
    return ctx.measureText(s).width + 18;
  });
  const w = labelW + chipW.reduce((a, b) => a + b + 4, 0) + 8;
  panel(ctx, x, y, w, 30, null, { radius: 8 });
  text(ctx, label, x + 9, y + 19, 10, BRASS, 900);
  let cx = x + labelW;
  machine.states.forEach((s, i) => {
    const cur = s === machine.current;
    const bad = ['FALLING', 'LOST', 'TOPPLED', 'LEANING', 'TIPPING'].includes(s);
    const good = ['ARRIVED', 'HELD'].includes(s);
    roundRect(ctx, cx, y + (cur ? 3 : 6), chipW[i], cur ? 24 : 18, 6);
    ctx.fillStyle = cur ? (bad ? '#ff6a4a' : good ? '#7dffa8' : '#ffcf5a') : 'rgba(251,243,228,0.1)';
    ctx.fill();
    if (cur) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, s, cx + chipW[i] / 2, y + 19, cur ? 10 : 9, cur ? INK : 'rgba(251,243,228,0.7)', 900, 'center');
    cx += chipW[i] + 4;
  });
  return w;
}

/** The last seconds of peak stress as a live strip chart, with every snap marked. */
export function drawStressSparkline(ctx, run, x = 862, y = 250, w = 152, h = 84) {
  panel(ctx, x, y, w, h, 'LIVE STRESS');
  const window = 8;
  const t1 = Math.max(window, run.time);
  const t0 = t1 - window;
  const px = (t) => x + 8 + ((w - 16) * (t - t0)) / window;
  const py = (s) => y + h - 10 - (h - 34) * Math.min(1.2, s) / 1.2;
  ctx.strokeStyle = 'rgba(231,60,60,0.8)';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 8, py(1));
  ctx.lineTo(x + w - 8, py(1));
  ctx.stroke();
  ctx.setLineDash([]);
  const pts = run.timeline.filter((s) => s.t >= t0);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    ctx.strokeStyle = stressColor((a.peak + b.peak) / 2);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px(a.t), py(a.peak));
    ctx.lineTo(px(b.t), py(b.peak));
    ctx.stroke();
  }
  for (const e of run.world.fracture.events) {
    if (e.stub || e.time < t0) continue;
    const ex = px(e.time);
    ctx.strokeStyle = '#ff5a4a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ex - 3, py(1.12) - 3);
    ctx.lineTo(ex + 3, py(1.12) + 3);
    ctx.moveTo(ex + 3, py(1.12) - 3);
    ctx.lineTo(ex - 3, py(1.12) + 3);
    ctx.stroke();
  }
  const now = pts.at(-1)?.peak ?? 0;
  text(ctx, `${Math.round(now * 100)}%`, x + w - 9, y + 17, 12, stressColor(now), 900, 'right');
}

export function drawSimStats(ctx, stats, extra = '', y = 540) {
  const str = `BODIES ${stats.bodies} · JOINTS ${stats.joints} · CONTACTS ${stats.contacts} · ${stats.hz} Hz XPBD${extra ? ' · ' + extra : ''}`;
  ctx.font = bodyFont(10, 800);
  const w = ctx.measureText(str).width + 18;
  roundRect(ctx, 1024 - w - 10, y - 16, w, 20, 6);
  ctx.fillStyle = 'rgba(14,10,18,0.75)';
  ctx.fill();
  text(ctx, str, 1024 - 19, y - 2, 10, 'rgba(251,243,228,0.9)', 800, 'right');
}

/** Budget meter for the build screen. */
export function drawBudget(ctx, cost, budget, x = 10, y = 92, w = 344) {
  panel(ctx, x, y, w, 40);
  const over = Number.isFinite(budget) && cost > budget;
  text(ctx, 'BUDGET', x + 10, y + 16, 11, BRASS, 900);
  const label = Number.isFinite(budget) ? `$${cost.toLocaleString('en-US')} / $${budget.toLocaleString('en-US')}` : `$${cost.toLocaleString('en-US')} spent`;
  text(ctx, label, x + w - 10, y + 16, 13, over ? '#ff8a7a' : PAPER, 900, 'right');
  if (Number.isFinite(budget)) meter(ctx, x + 10, y + 24, w - 20, 9, cost, budget, over ? '#e73c3c' : cost > budget * 0.8 ? '#f3861c' : '#3ec46d');
}

/** The selected part's card: what it is, its numbers as bars, its price. */
export function drawPartCard(ctx, toolId, x = 10, y = 140, upgrades = null) {
  const info = toolInfo(toolId);
  if (!info) return;
  const w = 210;
  const m = MATERIALS[toolId];
  const rows = [];
  if (m) {
    rows.push(['PULL', m.tension / 1000, 52, `${Math.round(m.tension / 1000)} kN`]);
    if (!m.rope) rows.push(['PUSH', m.compression / 1000, 52, `${Math.round(m.compression / 1000)} kN`]);
    else rows.push(['PUSH', 0, 52, 'slack']);
    rows.push(['STIFF', Math.log10(m.ea) - 3.9, 2.4, m.ea >= 1e6 ? 'high' : m.ea >= 1e5 ? 'medium' : 'springy']);
    rows.push(['WEIGHT', m.density, 25, `${m.density} kg/m`]);
    rows.push(['REACH', m.maxLength, 10, `${m.maxLength} m max`]);
  } else {
    const p = NODE_PARTS[toolId];
    if (toolId === 'wheel') rows.push(['TORQUE', p.torque, 1200, `${p.torque} N·m`], ['GRIP', p.friction, 1.2, `μ ${p.friction}`], ['WEIGHT', p.mass, 60, `${p.mass} kg`]);
    else if (toolId === 'charge') rows.push(['BLAST', p.impulse, 1000, `${p.impulse} N·s`], ['RADIUS', p.radius, 4, `${p.radius} m`], ['FUSE', p.fuse, 3, `${p.fuse} s`]);
    else rows.push(['LIFT', p.lift / 9.81, 200, `${Math.round(p.lift / 9.81)} kg`], ['TETHER', p.tether, 4, `${p.tether} m rope`], ['WEIGHT', p.mass, 60, `${p.mass} kg`]);
  }
  const h = 46 + rows.length * 17 + 30;
  panel(ctx, x, y, w, h, `PART · ${info.short}`);
  text(ctx, info.name, x + 10, y + 36, 13, PAPER, 800);
  rows.forEach(([label, v, max, str], i) => {
    const ry = y + 48 + i * 17;
    text(ctx, label, x + 10, ry + 9, 9, 'rgba(251,243,228,0.7)', 800);
    meter(ctx, x + 58, ry + 2, 86, 8, v, max, BRASS);
    text(ctx, str, x + w - 10, ry + 9, 9, PAPER, 800, 'right');
  });
  text(ctx, priceLabel(toolId), x + 10, y + h - 12, 13, BRASS, 900);
  ctx.font = bodyFont(9, 600);
  text(ctx, info.blurb, x + 64, y + h - 12, 9, 'rgba(251,243,228,0.75)', 600);
}

/** The Crisis Call panel with its three priced, risk-rated options. */
export function drawCrisisPanel(ctx, ui, active, timeLeft, x = 10, y = 196) {
  const w = 300;
  const h = 188;
  ctx.save();
  panel(ctx, x, y, w, h, null, { fill: 'rgba(40, 10, 16, 0.92)', border: '#ff5a4a' });
  outlinedText(ctx, '⚠ CRISIS CALL', x + 12, y + 26, headFont(20), '#ffcf5a', INK, 4);
  text(ctx, `${Math.ceil(timeLeft)}s`, x + w - 12, y + 24, 14, '#ffcf5a', 900, 'right');
  meter(ctx, x + 12, y + 34, w - 24, 5, timeLeft, 7, '#ffcf5a', 'rgba(255,255,255,0.12)');
  text(ctx, active.headline, x + 12, y + 54, 11, PAPER, 700);
  active.options.forEach((o, i) => {
    const oy = y + 64 + i * 40;
    const hover = ui.register(`crisis:${o.id}`, x + 8, oy, w - 16, 36, o.id);
    roundRect(ctx, x + 8, oy, w - 16, 36, 7);
    ctx.fillStyle = hover ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)';
    ctx.fill();
    keyCap(ctx, x + 14, oy + 8, o.key, 11);
    text(ctx, o.label, x + 40, oy + 15, 12, PAPER, 800);
    text(ctx, o.price ? `+$${o.price}` : 'free', x + 40, oy + 29, 10, BRASS, 800);
    const tagColor = o.tag === 'SAFE' ? '#3ec46d' : o.tag === 'RISKY' ? '#f3861c' : '#e73c3c';
    roundRect(ctx, x + 110, oy + 20, 52, 13, 4);
    ctx.fillStyle = tagColor;
    ctx.fill();
    text(ctx, o.tag, x + 136, oy + 30, 9, INK, 900, 'center');
    text(ctx, 'RISK', x + w - 98, oy + 15, 9, 'rgba(251,243,228,0.7)', 800);
    text(ctx, `${o.risk}%`, x + w - 16, oy + 16, 15, tagColor, 900, 'right');
    meter(ctx, x + w - 98, oy + 22, 82, 7, o.risk, 100, tagColor);
  });
  ctx.restore();
}

/** Big centre-screen callouts (CHAIN SNAP ×5!, AIRBORNE!, DELIVERED!) that pop and fade. */
export function drawCallouts(ctx, callouts, now) {
  const live = callouts.filter((c) => now - c.time < 1.6);
  const latest = live.at(-1);
  if (!latest) return;
  const age = now - latest.time;
  const pop = age < 0.15 ? 0.6 + (age / 0.15) * 0.55 : 1.15 - Math.min(0.15, (age - 0.15) * 0.4);
  const alpha = age > 1.2 ? 1 - (age - 1.2) / 0.4 : 1;
  const colors = { chain: '#ffcf5a', snap: '#ff8a5a', air: '#8fe3ff', lost: '#ff8a7a', win: '#7dffa8' };
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.translate(512, 214);
  ctx.rotate(-0.04);
  ctx.scale(pop, pop);
  const size = latest.kind === 'chain' ? 58 : 46;
  ctx.font = headFont(size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12;
  ctx.strokeText(latest.text, 0, 0);
  ctx.fillStyle = colors[latest.kind] ?? PAPER;
  ctx.fillText(latest.text, 0, 0);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillText(latest.text, 0, -3);
  ctx.restore();
}
