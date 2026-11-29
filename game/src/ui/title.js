// The title screen over a live showcase bridge: the Girder & Gale logo, the menu, the campaign
// map of Driftmark Skyport with every contract's client, best stars and best score, the guild
// ledger, and the numbers that say how big the game is.

import { BRASS, INK, PAPER, bodyFont, headFont } from '../render/palette.js';
import { drawPortrait } from '../render/portraits.js';
import { CLIENTS } from '../campaign/clients.js';
import { CONTRACTS, SANDBOX, WORLD_NAME } from '../campaign/contracts.js';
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
    [`${CONTRACTS.length}`, 'CONTRACTS'], [`${Object.keys(CLIENTS).length}`, 'CLIENTS'], [`${TOOL_ORDER.length}`, 'PARTS'],
    [`${SIM_HZ}`, 'HZ PHYSICS'], ['3', 'GOALS EACH'], [`${UPGRADES.length}`, 'UPGRADES'],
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
  panel(ctx, x, y, w, h, `CAMPAIGN MAP · ${WORLD_NAME.toUpperCase()}`);
  // Islands and the route between them.
  const spots = [[84, 250], [204, 150], [330, 252], [452, 142], [576, 236]];
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 2, y + 24, w - 4, h - 26);
  ctx.clip();
  const sea = ctx.createLinearGradient(0, y, 0, y + h);
  sea.addColorStop(0, '#9fd0ec');
  sea.addColorStop(1, '#f7d9a8');
  ctx.fillStyle = sea;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(x + 40 + i * 80, y + h - 18 + Math.sin(i + time) * 3, 34, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(29,23,36,0.6)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  spots.forEach(([sx, sy], i) => (i === 0 ? ctx.moveTo(x + sx, y + sy) : ctx.lineTo(x + sx, y + sy)));
  ctx.stroke();
  ctx.setLineDash([]);
  CONTRACTS.forEach((c, i) => {
    const [sx, sy] = spots[i];
    const cx = x + sx;
    const cy = y + sy;
    const rec = ledger.record(c.id);
    const open = i < ledger.data.unlocked;
    // The island.
    ctx.fillStyle = '#9c7358';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 52, cy + 6);
    ctx.lineTo(cx + 52, cy + 6);
    ctx.lineTo(cx + 26, cy + 34);
    ctx.lineTo(cx, cy + 50);
    ctx.lineTo(cx - 30, cy + 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#74b553';
    ctx.fillRect(cx - 52, cy, 104, 7);
    ctx.strokeRect(cx - 52, cy, 104, 7);
    drawPortrait(ctx, CLIENTS[c.client], cx, cy - 26, 44);
    const hover = ui.register(`map:${c.id}`, cx - 56, cy - 52, 112, 112, c.id);
    roundRect(ctx, cx - 62, cy + 54, 124, 50, 7);
    ctx.fillStyle = hover && open ? 'rgba(255,207,90,0.95)' : 'rgba(29,23,36,0.88)';
    ctx.fill();
    ctx.strokeStyle = open ? BRASS : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, `${c.index}. ${c.title}`, cx, cy + 69, 10, hover && open ? INK : PAPER, 900, 'center');
    stars(ctx, cx - 18, cy + 83, 6, rec?.stars ?? 0, 3, 3);
    text(ctx, open ? (rec ? `best ${rec.score}` : 'new') : 'locked', cx, cy + 99, 9, hover && open ? INK : BRASS, 800, 'center');
    if (!open) {
      ctx.fillStyle = 'rgba(29,23,36,0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy - 26, 23, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // The free yard, off the route.
  const fx = x + w - 96;
  const fy = y + 50;
  ui.register('map:free-yard', fx - 70, fy - 22, 150, 44, SANDBOX.id);
  roundRect(ctx, fx - 74, fy - 20, 156, 40, 8);
  ctx.fillStyle = 'rgba(29,23,36,0.88)';
  ctx.fill();
  ctx.strokeStyle = '#8fe3ff';
  ctx.stroke();
  text(ctx, 'FREE YARD SANDBOX', fx + 4, fy - 2, 11, '#8fe3ff', 900, 'center');
  text(ctx, 'all 9 parts · no budget', fx + 4, fy + 13, 9, PAPER, 700, 'center');
  ctx.restore();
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
