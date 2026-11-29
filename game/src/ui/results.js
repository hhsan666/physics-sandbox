// The results screen after a test: grade and stars, the points breakdown, the goals, the run
// chart with every snap marked, the client's verdict, and the next choice: one guild upgrade to
// carry forward, then retry, edit or move on to the next contract.

import { BRASS, INK, PAPER, bodyFont, headFont } from '../render/palette.js';
import { linesOf } from '../campaign/clients.js';
import { drawPortrait } from '../render/portraits.js';
import { drawRunGraph } from './graph.js';
import { button, outlinedText, panel, roundRect, speechBubble, stars, text } from './widgets.js';

const GRADE_COLORS = { S: '#ffcf5a', A: '#7dffa8', B: '#8fe3ff', C: '#f4d03f', D: '#f3861c', F: '#ff5a4a' };

export function drawResults(ctx, ui, view) {
  const { result, summary, contract, client, cost, offer, picked, hasNext } = view;
  ctx.fillStyle = 'rgba(14, 10, 18, 0.62)';
  ctx.fillRect(0, 0, 1024, 640);
  panel(ctx, 16, 14, 992, 612, null, { fill: 'rgba(29, 23, 36, 0.94)' });
  // Header: verdict, grade badge, stars.
  const won = result.passed;
  ctx.fillStyle = BRASS;
  ctx.font = headFont(12);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(contract.sandbox ? 'FREE YARD TEST' : `CONTRACT ${contract.index} · ${contract.title.toUpperCase()}`, 36, 30);
  outlinedText(ctx, won ? 'CONTRACT COMPLETE' : 'CONTRACT FAILED', 34, 50, headFont(40), won ? '#7dffa8' : '#ff8a7a', INK, 6, 'left', 'top');
  stars(ctx, 54, 122, 18, result.stars, 3, 2.4);
  text(ctx, `${result.stars} of 3 stars`, 166, 128, 14, PAPER, 800);
  const gx = 520;
  roundRect(ctx, gx, 34, 96, 96, 14);
  ctx.fillStyle = GRADE_COLORS[result.grade] ?? PAPER;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = headFont(64);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(result.grade, gx + 48, 86);
  text(ctx, 'GRADE', gx + 48, 146, 11, BRASS, 900, 'center');
  // Client verdict.
  drawPortrait(ctx, client, 676, 82, 78);
  const lines = linesOf(contract);
  speechBubble(ctx, 728, 40, 262, `“${won ? lines.win : lines.lose}”`, 12);
  text(ctx, client.name, 728, 128, 11, BRASS, 800);

  // Breakdown.
  panel(ctx, 32, 166, 300, 238, 'SCORE BREAKDOWN');
  result.rows.forEach((r, i) => {
    const y = 196 + i * 24;
    text(ctx, r.label, 44, y + 12, 12, PAPER, 700);
    text(ctx, `${r.points >= 0 ? '+' : ''}${r.points}`, 318, y + 12, 13, r.points < 0 ? '#ff8a7a' : '#7dffa8', 900, 'right');
  });
  ctx.strokeStyle = 'rgba(227,176,75,0.6)';
  ctx.beginPath();
  ctx.moveTo(44, 372);
  ctx.lineTo(318, 372);
  ctx.stroke();
  text(ctx, 'TOTAL', 44, 392, 14, BRASS, 900);
  text(ctx, result.total.toLocaleString('en-US'), 318, 393, 20, PAPER, 900, 'right');

  // Goals.
  panel(ctx, 32, 412, 300, 104, 'GOALS');
  result.goals.forEach((g, i) => {
    const y = 438 + i * 24;
    roundRect(ctx, 44, y, 15, 15, 3);
    ctx.fillStyle = g.met ? '#3ec46d' : '#e73c3c';
    ctx.fill();
    text(ctx, g.text, 66, y + 12, 11, PAPER, 700);
    text(ctx, g.detail, 318, y + 12, 10, BRASS, 800, 'right');
  });

  // Run chart with the facts of the run beneath.
  const x0 = contract.vehicle ? contract.vehicle.x : 0;
  const x1 = contract.goalX ?? x0 + 20;
  drawRunGraph(ctx, 346, 166, 646, 238, summary, { progress: [x0, x1], title: 'PEAK STRESS (area) · VEHICLE PROGRESS (dashed) · SNAPS (×)' });
  const facts = [
    ['TIME', `${summary.time.toFixed(1)} s`], ['PEAK STRESS', `${Math.round(summary.peakStress * 100)}%`],
    ['SNAPPED', `${summary.breaks.length}`], ['BEST CHAIN', `×${summary.bestChain}`], ['SPENT', `$${cost.toLocaleString('en-US')}`],
  ];
  facts.forEach(([k, v], i) => {
    const fx = 346 + i * 130;
    panel(ctx, fx, 412, 122, 48);
    text(ctx, k, fx + 10, 428, 9, BRASS, 900);
    text(ctx, v, fx + 10, 451, 18, PAPER, 900);
  });

  // Next choice: guild upgrade cards and buttons.
  text(ctx, won ? 'CHOOSE ONE GUILD UPGRADE FOR THE NEXT CONTRACT' : 'STUDY THE SNAPS, THEN TRY AGAIN', 346, 482, 12, BRASS, 900);
  if (won && offer.length) {
    offer.forEach((u, i) => {
      const ux = 346 + i * 216;
      const hover = ui.register(`upgrade:${u.id}`, ux, 490, 206, 70, u.id);
      const sel = picked === u.id;
      roundRect(ctx, ux, 490, 206, 70, 9);
      ctx.fillStyle = sel ? '#fbf3e4' : hover ? 'rgba(251,243,228,0.2)' : 'rgba(251,243,228,0.08)';
      ctx.fill();
      ctx.strokeStyle = sel ? BRASS : 'rgba(227,176,75,0.5)';
      ctx.lineWidth = sel ? 3 : 1.5;
      ctx.stroke();
      text(ctx, u.tag, ux + 10, 506, 9, sel ? '#8a5a12' : BRASS, 900);
      text(ctx, u.name, ux + 10, 526, 15, sel ? INK : PAPER, 900);
      text(ctx, u.text, ux + 10, 546, 10, sel ? '#3d3040' : 'rgba(251,243,228,0.8)', 700);
      text(ctx, `[${i + 1}]`, ux + 196, 506, 10, sel ? INK : PAPER, 900, 'right');
    });
  }
  button(ctx, ui, 'results:retry', 346, 572, 150, 40, 'RETRY  [R]', { size: 14 });
  button(ctx, ui, 'results:edit', 506, 572, 150, 40, 'EDIT  [E]', { size: 14 });
  if (hasNext) button(ctx, ui, 'results:next', 666, 572, 190, 40, 'NEXT CONTRACT ▶ [N]', { size: 14, fill: won ? '#7dffa8' : '#8a8090' });
  button(ctx, ui, 'results:map', 866, 572, 126, 40, 'MAP  [M]', { size: 14 });
  // Run notes (crisis decision) bottom-left.
  if (summary.notes.length) {
    ctx.font = bodyFont(10, 700);
    text(ctx, summary.notes[0], 34, 540, 10, 'rgba(251,243,228,0.8)', 700);
  }
  if (summary.crisis) {
    text(ctx, `Risk taken: ${summary.crisis.risk}% · ${summary.crisis.timedOut ? 'clock ran out' : 'your call'}`, 34, 556, 10, BRASS, 800);
  }
  text(ctx, `Outcome: ${summary.outcome ?? 'stopped'} · crates ${summary.delivered}/${summary.crates}`, 34, 600, 11, PAPER, 800);
  // Attempt history: how this try compares with the one before it.
  if (view.attempt) {
    const prev = view.previous;
    const delta = prev ? result.total - prev.score : null;
    const line = prev ? `Attempt ${view.attempt} · last try ${prev.score} pts → ${delta >= 0 ? '+' : ''}${delta}` : `Attempt ${view.attempt} · first try`;
    text(ctx, line, 34, 578, 11, delta === null ? BRASS : delta >= 0 ? '#7dffa8' : '#ff8a7a', 900);
  }
}
