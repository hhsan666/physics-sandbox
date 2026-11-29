// Screenshot scenes. index.html?shot=<name> puts the game into one exact state of its own code
// and renders a single frame: the same seed, the same design and the same number of fixed
// physics steps every time, so the shots in screenshots/ can be taken again byte for byte.
//   cover    a test mid-collapse, with the Crisis Call open
//   build    the blueprint editor mid-design, a member being placed
//   results  the results screen after a passed test with snaps on its chart
//   title    the title screen and campaign map

import { Blueprint } from '../build/blueprint.js';
import { contractById } from '../campaign/contracts.js';
import { sampleBlueprint, warrenTruss } from '../campaign/designs.js';
import { STEP_SECONDS } from '../physics/world.js';

/** A cheaper Teacup design an apprentice might try: no knee braces, wood throughout. */
export function riskyTeacup(contract) {
  const bp = Blueprint.fromContract(contract);
  const left = warrenTruss(bp, 0, 8, 3, 1.75, 'road', 'wood', 'wood');
  const right = warrenTruss(bp, 8, 16, 3, 1.75, 'road', 'wood', 'wood');
  bp.addMember(left.top.at(-1).id, right.top[0].id, 'wood');
  const pillar = bp.nodeNear(7.3, -4.2, 0.05);
  bp.addMember(pillar.id, left.bottom.at(-1).id, 'rope');
  return bp;
}

/** A braced Teacup design that survives on a gamble: low trusses with knee braces to the pillar. */
export function apprenticeTeacup(contract) {
  const bp = Blueprint.fromContract(contract);
  const left = warrenTruss(bp, 0, 8, 3, 1.5, 'road', 'wood', 'wood');
  const right = warrenTruss(bp, 8, 16, 3, 1.5, 'road', 'wood', 'wood');
  bp.addMember(left.top.at(-1).id, right.top[0].id, 'wood');
  bp.addMember(bp.nodeNear(7.3, -4.2, 0.05).id, left.bottom.at(-1).id, 'wood');
  bp.addMember(bp.nodeNear(8.7, -4.2, 0.05).id, left.bottom.at(-1).id, 'wood');
  return bp;
}

function stepRun(app, frames) {
  for (let i = 0; i < frames && !app.run.finished; i++) {
    app.run.step();
    app.tickEffects();
    app.effects.update(STEP_SECONDS);
    app.followAction();
    app.camera.updateShake(app.frame++);
  }
}

function seedLedger(app, records, unlocked, upgrades = []) {
  app.ledger.data.records = records;
  app.ledger.data.unlocked = unlocked;
  app.ledger.data.upgrades = upgrades;
}

export function setupShot(app, name, params) {
  app.time = 12.5;
  const ledgerRecords = {
    'gull-gap': { stars: 3, score: 1712, grade: 'A', cost: 712 },
    teacup: { stars: 2, score: 1488, grade: 'B', cost: 1405 },
    gullpoint: { stars: 1, score: 1102, grade: 'C', cost: 1310 },
  };
  if (name === 'cover') {
    seedLedger(app, ledgerRecords, 4, ['rivets']);
    const c = contractById('teacup');
    app.enterBuild(c, riskyTeacup(c));
    app.enterTest();
    // Run until the Crisis Call opens, then let the collapse play on in its slow-motion window.
    let guard = 0;
    while (!app.run.crisis.active && !app.run.finished && guard++ < 1200) stepRun(app, 1);
    // The player has zoomed in on the failing span (mouse wheel in a test).
    app.viewZoom = Number(params.get('zoom') ?? 1.55);
    const extra = Number(params.get('after') ?? 42);
    stepRun(app, extra);
    if (app.run.crisis.active) app.run.crisis.active.waited = Math.min(6.5, (extra * STEP_SECONDS) / 0.1);
  } else if (name === 'build') {
    seedLedger(app, ledgerRecords, 4, ['rivets']);
    const c = contractById('teacup');
    const bp = sampleBlueprint(c);
    // Take the design back a few steps so it reads as work in progress.
    const keep = bp.members.slice(0, bp.members.length - 5);
    bp.members = keep;
    bp.pruneLooseNodes();
    app.enterBuild(c, bp);
    app.editor.selectTool('steel');
    const from = bp.nodeNear(10.5, 2, 0.1) ?? bp.nodes.at(-1);
    app.editor.start = { id: from.id, x: from.x, y: from.y };
    const cam = app.camera;
    const px = cam.sx(13);
    const py = cam.sy(2);
    app.input = null;
    const w = cam.toWorld(px, py);
    app.editor.pointer(w.x, w.y);
    app.line = null;
  } else if (name === 'results') {
    // A first attempt at Teacup, before any guild upgrade: the trusses crack but the wagon makes it.
    seedLedger(app, { 'gull-gap': ledgerRecords['gull-gap'] }, 2, []);
    const c = contractById('teacup');
    app.enterBuild(c, apprenticeTeacup(c));
    app.enterTest();
    let guard = 0;
    while (!app.run.finished && guard++ < 3000) {
      stepRun(app, 1);
      if (app.run.crisis.active) app.run.crisis.choose(params.get('choice') ?? 'throttle');
    }
    if (app.results && app.results.offer.length) app.results.picked = app.results.offer[0].id;
  } else if (name === 'title') {
    seedLedger(app, ledgerRecords, 4, ['rivets', 'bamboo']);
    app.enterTitle();
    for (let i = 0; i < 260; i++) app.showcase.run.step();
    app.updateShowcase(0);
    app.menuIndex = 0;
  }
  app.render();
  window.__shotReady = true;
}
