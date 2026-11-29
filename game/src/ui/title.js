// The title screen over a live showcase bridge: the Girder & Gale logo, the menu, the campaign
// map of both worlds (Driftmark Skyport and Cinder Reach) with every contract's client, best
// stars and best score, the guild ledger, and the numbers that say how big the game is.

import { BRASS, INK, PAPER, bodyFont, headFont } from '../render/palette.js';
import { drawPortrait } from '../render/portraits.js';
import { CLIENTS } from '../campaign/clients.js';
import { CONTRACTS, SANDBOX, WORLDS } from '../campaign/contracts.js';
import { TOOL_ORDER } from '../parts/materials.js';
import { UPGRADES } from '../campaign/progress.js';
import { SIM_HZ } from '../physics/world.js';
import { button, keyCap, outlinedText, panel, roundRect, star, stars, text } from './widgets.js';

export const MENU = [
  { id: 'menu:campaign', label: 'CAMPAIGN', key: 'C', note: 'Continue the contracts' },
  { id: 'menu:sandbox', label: 'FREE YARD', key: 'F', note: 'Sandbox: every part, no budget' },
  { id: 'menu:records', label: 'GUILD LEDGER', key: 'L', note: 'Best stars and scores' },
  { id: 'menu:help', label: 'HOW TO BUILD', key: 'H', note: 'Controls and tips' },
];

export function drawTitle(ctx, ui, view) {
  const { ledger, selected, time, showHelp } = view;
  // Logo.
  ctx.save();
  ctx.translate(40, 40);
  ctx.rotate(-0.025);
  outlinedText(ctx, 'GIRDER', 0, 54, headFont(70), '#ffcf5a', INK, 12, 'left', 'alphabetic');
  outlinedText(ctx, '&', 262, 54, headFont(52), PAPER, INK, 10, 'left', 'alphabetic');
  outlinedText(ctx, 'GALE', 316, 54, headFont(70), '#8fe3ff', INK, 12, 'left', 'alphabetic');
  ctx.restore();
  outlinedText(ctx, 'SKYPORT ENGINEERING CONTRACTS · A PHYSICS SANDBOX', 44, 124, headFont(15), PAPER, INK, 5, 'left', 'alphabetic');

  // Menu.
  MENU.forEach((m, i) => {
    const y = 148 + i * 58;
    const isSel = selected === i;
    const hover = button(ctx, ui, m.id, 40, y, 256, 48, '', { fill: isSel ? '#ffcf5a' : 'rgba(29,23,36,0.86)', radius: 10 });
    outlinedText(ctx, m.label, 60, y + 22, headFont(19), isSel || hover ? INK : PAPER, isSel || hover ? '#ffcf5a' : INK, 2, 'left', 'middle');
    text(ctx, m.note, 60, y + 38, 10, isSel ? '#4a3a20' : 'rgba(251,243,228,0.7)', 700);
    keyCap(ctx, 262, y + 13, m.key, 12);
  });

  // Ledger.
  const total = ledger.totalStars();
  panel(ctx, 40, 386, 256, 128, 'GUILD LEDGER');
  text(ctx, `${total} / ${CONTRACTS.length * 3}`, 52, 434, 30, '#ffcf5a', 900);
  star(ctx, 158, 424, 13, true);
  text(ctx, 'stars earned', 178, 430, 12, PAPER, 700);
  const best = Math.max(0, ...Object.values(ledger.data.records).map((r) => r.score ?? 0));
  text(ctx, `Best score ${best.toLocaleString('en-US')}`, 52, 460, 12, PAPER, 800);
  const owned = ledger.data.upgrades.map((id) => UPGRADES.find((u) => u.id === id)?.name).filter(Boolean);
  text(ctx, `Upgrades: ${owned.length ? owned.join(', ') : 'none yet'}`, 52, 480, 10, 'rgba(251,243,228,0.8)', 700);
  text(ctx, `Contracts open: ${ledger.data.unlocked} of ${CONTRACTS.length}`, 52, 500, 10, BRASS, 800);

  drawCampaignMap(ctx, ui, ledger, time);

  // Scale strip.
  const facts = [
    [`${CONTRACTS.length}`, 'CONTRACTS'], [`${WORLDS.length}`, 'WORLDS'], [`${Object.keys(CLIENTS).length}`, 'CLIENTS'],
    [`${TOOL_ORDER.length}`, 'PARTS'], [`${SIM_HZ}`, 'HZ PHYSICS'], [`${CONTRACTS.length * 3}`, 'STAR GOALS'],
  ];
  facts.forEach(([n, label], i) => {
    const x = 40 + i * 162;
    panel(ctx, x, 528, 150, 50);
    text(ctx, n, x + 12, 563, 26, '#ffcf5a', 900);
    text(ctx, label, x + 12 + ctx.measureText(n).width + 8, 559, 11, PAPER, 900);
  });
  text(ctx, 'Mouse to build · keyboard for every tool · all physics written for this game: XPBD joints, rolling wheels, stress and fracture', 40, 604, 11, 'rgba(251,243,228,0.9)', 700);
  if (showHelp) drawHelp(ctx);
}

function drawCampaignMap(ctx, ui, ledger, time) {
  const x = 318;
  const y = 148;
  const w = 666;
  const h = 366;
  panel(ctx, x, y, w, h, `CAMPAIGN MAP · ${WORLDS.length} WORLDS · ${CONTRACTS.length} CONTRACTS`);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 24, w - 4, h - 26);
  ctx.clip();
  // Two bands of sky: Driftmark's sunset above, Cinder Reach's ember dusk below.
  const rowH = (h - 26) / 2;
  const bands = [['#9fd0ec', '#f7d9a8'], ['#5a3c62', '#e9824a']];
  WORLDS.forEach((world, r) => {
    const top = y + 24 + r * rowH;
    const sky = ctx.createLinearGradient(0, top, 0, top + rowH);
    sky.addColorStop(0, bands[r][0]);
    sky.addColorStop(1, bands[r][1]);
    ctx.fillStyle = sky;
    ctx.fillRect(x, top, w, rowH);
    text(ctx, `WORLD ${world.id} · ${world.name.toUpperCase()}`, x + 12, top + 16, 11, r === 0 ? INK : PAPER, 900);
    const route = CONTRACTS.filter((c) => (c.world ?? 1) === world.id);
    const spots = route.map((_, i) => [x + 70 + i * 128, top + (i % 2 === 0 ? 92 : 70)]);
    ctx.strokeStyle = r === 0 ? 'rgba(29,23,36,0.55)' : 'rgba(255,220,180,0.6)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    spots.forEach(([sx, sy], i) => (i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy)));
    ctx.stroke();
    ctx.setLineDash([]);
    route.forEach((c, i) => drawMapIsland(ctx, ui, ledger, c, spots[i][0], spots[i][1], r));
  });
  // The free yard, off the route.
  const fx = x + w - 86;
  const fy = y + 40;
  ui.register('map:free-yard', fx - 76, fy - 14, 152, 30, SANDBOX.id);
  roundRect(ctx, fx - 76, fy - 14, 152, 30, 8);
  ctx.fillStyle = 'rgba(29,23,36,0.88)';
  ctx.fill();
  ctx.strokeStyle = '#8fe3ff';
  ctx.stroke();
  text(ctx, 'FREE YARD SANDBOX', fx, fy - 1, 10, '#8fe3ff', 900, 'center');
  text(ctx, `all ${TOOL_ORDER.length} parts · no budget`, fx, fy + 11, 8, PAPER, 700, 'center');
  ctx.restore();
}

/** One contract's island on the map: its client, title, best stars and score, or a lock. */
function drawMapIsland(ctx, ui, ledger, c, cx, cy, row) {
  const rec = ledger.record(c.id);
  const open = c.index <= ledger.data.unlocked;
  ctx.fillStyle = row === 0 ? '#9c7358' : '#5e4b55';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy + 4);
  ctx.lineTo(cx + 40, cy + 4);
  ctx.lineTo(cx + 20, cy + 24);
  ctx.lineTo(cx, cy + 36);
  ctx.lineTo(cx - 22, cy + 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = row === 0 ? '#74b553' : '#9a8f7a';
  ctx.fillRect(cx - 40, cy - 1, 80, 6);
  ctx.strokeRect(cx - 40, cy - 1, 80, 6);
  drawPortrait(ctx, CLIENTS[c.client], cx, cy - 20, 34);
  const hover = ui.register(`map:${c.id}`, cx - 56, cy - 40, 112, 92, c.id);
  roundRect(ctx, cx - 58, cy + 38, 116, 40, 6);
  ctx.fillStyle = hover && open ? 'rgba(255,207,90,0.95)' : 'rgba(29,23,36,0.88)';
  ctx.fill();
  ctx.strokeStyle = open ? BRASS : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, `${c.index}. ${c.title}`, cx, cy + 51, 9, hover && open ? INK : PAPER, 900, 'center');
  stars(ctx, cx - 30, cy + 66, 5, rec?.stars ?? 0, 3, 2.6);
  text(ctx, open ? (rec ? `best ${rec.score}` : 'new') : 'locked', cx + 28, cy + 69, 8, hover && open ? INK : BRASS, 800, 'center');
  if (!open) {
    ctx.fillStyle = 'rgba(29,23,36,0.5)';
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 18, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHelp(ctx) {
  panel(ctx, 220, 120, 584, 380, 'HOW TO BUILD', { fill: 'rgba(29,23,36,0.97)' });
  const lines = [
    'Click a node or anchor, then click again to draw a member of the chosen part.',
    'Right-click a member or node to remove it. Ctrl+Z undoes, Ctrl+Y redoes.',
    'Wheels and balloons go on a node: pick the part, then click the node.',
    'Thrusters push toward the end you draw them to, for five seconds.',
    'SPACE tests the design. S toggles slow motion, P pauses, R resets.',
    'Members turn green, yellow, orange, red as they near their limit.',
    'Past the limit they snap; quick snaps in a row are a chain reaction.',
    'When a member passes 90% you get one Crisis Call: brace, gamble, or let it fall.',
    'Triangles carry load. Squares fold. Ropes only pull.',
  ];
  lines.forEach((l, i) => text(ctx, `•  ${l}`, 244, 166 + i * 34, 13, PAPER, 700));
  ctx.font = bodyFont(11, 700);
  text(ctx, 'Press H or ESC to close', 512, 486, 11, BRASS, 800, 'center');
}
