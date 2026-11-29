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

/** A first try at Teacup: a low, cheap truss that buckles early. */
export function firstTryTeacup(contract) {
  const bp = Blueprint.fromContract(contract);
  const left = warrenTruss(bp, 0, 8, 3, 1.0, 'road', 'wood', 'wood');
  const right = warrenTruss(bp, 8, 16, 3, 1.0, 'road', 'wood', 'wood');
  bp.addMember(left.top.at(-1).id, right.top[0].id, 'wood');
  return bp;
}

/** Play one whole test of a design through to its results, taking `choice` at a Crisis Call. */
function playAttempt(app, contract, design, choice = 'brace') {
  app.enterBuild(contract, design);
  app.enterTest();
  let guard = 0;
  while (!app.run.finished && guard++ < 3600) {
    stepRun(app, 1);
    if (app.run.crisis.active) app.run.crisis.choose(choice);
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
    // Attempt 1 buckled early; attempt 2 is a taller truss with a rope to the pillar.
    playAttempt(app, c, firstTryTeacup(c), 'brace');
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
    // The last test collapsed: its heat map and snap marks lie over the design while the
    // apprentice clamps a steel strut from the pillar to the deck node that failed.
    playAttempt(app, c, riskyTeacup(c), 'brace');
    const bp = riskyTeacup(c);
    app.enterBuild(c, bp);
    app.editor.selectTool('steel');
    const from = bp.nodeNear(8.7, -4.2, 0.05);
    app.editor.start = { id: from.id, x: from.x, y: from.y };
    app.input = null;
    const target = bp.nodeNear(10.67, 0, 0.05) ?? bp.nodeNear(8, 0, 0.05);
    app.editor.pointer(target.x, target.y);
    app.line = null;
  } else if (name === 'results') {
    // Teacup before any guild upgrade: attempt 1 fell, attempt 2 cracks but the wagon makes it.
    seedLedger(app, { 'gull-gap': ledgerRecords['gull-gap'] }, 2, []);
    const c = contractById('teacup');
    playAttempt(app, c, riskyTeacup(c), 'brace');
    playAttempt(app, c, apprenticeTeacup(c), params.get('choice') ?? 'throttle');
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
