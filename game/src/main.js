// Girder & Gale: boot and game loop. The App owns the screens (title, build, test, results),
// routes keyboard and mouse to them, steps the physics at a fixed 60 Hz (10 substeps each) from
// an accumulator so the simulation is the same at any frame rate, and draws each frame.

import { PhysicsWorld, STEP_SECONDS } from './physics/world.js';
import { assembleRig } from './build/assembler.js';
import { BlueprintEditor } from './build/editor.js';
import { Blueprint } from './build/blueprint.js';
import { drawToolbar, toolsFor } from './build/toolbar.js';
import { CONTRACTS, SANDBOX, contractById, worldOf } from './campaign/contracts.js';
import { clientOf } from './campaign/clients.js';
import { TestRun } from './campaign/testrun.js';
import { liveGoals, scoreRun } from './campaign/scoring.js';
import { Ledger } from './campaign/progress.js';
import { sampleBlueprint } from './campaign/designs.js';
import { TOOL_KEYS, TOOL_ORDER } from './parts/materials.js';
import { Camera, VIEW_H, VIEW_W } from './render/camera.js';
import { Backdrop } from './render/backdrop.js';
import { EffectSystem } from './render/particles.js';
import {
  drawBlueprintDesign, drawBlueprintGrid, drawGhostTrail, drawLastTestBreaks, drawLastTestHeat, drawRig, drawWorld, vignette,
} from './render/scene.js';
import { drawForceOverlay } from './render/force-arrows.js';
import { PAPER, BRASS, headFont } from './render/palette.js';
import { UiLayer, button, outlinedText, panel, text } from './ui/widgets.js';
import {
  drawBudget, drawCallouts, drawCensus, drawContractCard, drawCrisisPanel, drawGoals, drawLegend, drawPartCard, drawRouteBar, drawSimStats,
  drawStateStrip, drawStressSparkline,
} from './ui/hud.js';
import { drawResults } from './ui/results.js';
import { MENU, drawTitle } from './ui/title.js';
import { SoundBoard } from './audio/synth.js';
import { InputController } from './input/controls.js';
import { setupShot } from './shots/presets.js';

/** While the Crisis Call waits for a decision, time runs at a tenth of its speed. */
export const CRISIS_TIME_SCALE = 0.1;

const TEST_KEYS = [
  ['SPACE', 'back to build'], ['S', 'slow-mo'], ['P', 'pause'], ['R', 'restart'], ['1-3', 'crisis choice'], ['F', 'force view'],
  ['X', 'pistons'], ['WHEEL', 'zoom'], ['V', 'sound'], ['ESC', 'build'],
];

export class App {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.shotMode = Boolean(options.shot);
    this.input = this.shotMode ? null : new InputController(canvas);
    this.ui = new UiLayer();
    this.sound = new SoundBoard();
    this.ledger = new Ledger(this.shotMode ? null : safeStorage());
    this.effects = new EffectSystem(11);
    this.camera = new Camera();
    this.screen = 'title';
    this.time = 0;
    this.frame = 0;
    this.accumulator = 0;
    this.slowmo = false;
    this.paused = false;
    this.menuIndex = 0;
    this.viewZoom = 1;
    this.showHelp = false;
    this.line = null;
    this.contract = null;
    this.editor = null;
    this.rig = null;
    this.run = null;
    this.results = null;
    this.backdrop = new Backdrop(1);
    this.terrainShapes = [];
    this.recentSnap = 0;
    this.history = new Map();
    this.ghost = null;
    this.forceView = true;
    this.resize();
    if (!this.shotMode) window.addEventListener('resize', () => this.resize());
    this.enterTitle();
  }

  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
    const w = Math.round(VIEW_W * scale);
    const h = Math.round(VIEW_H * scale);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.pixelScale = (w * dpr) / VIEW_W;
  }

  // ---- screens -----------------------------------------------------------------------------

  enterTitle() {
    this.screen = 'title';
    this.showcase = this.makeShowcase();
  }

  /** The title's background: the guild's Teacup Viaduct sample with its wagon rolling across. */
  makeShowcase() {
    const c = contractById('teacup');
    const rig = assembleRig(c, sampleBlueprint(c));
    const run = new TestRun(rig);
    this.backdrop = new Backdrop(c.seed, worldOf(c).theme);
    this.terrainShapes = rig.world.terrain;
    return { contract: c, rig, run };
  }

  enterBuild(contract, blueprint = null) {
    this.screen = 'build';
    this.contract = contract;
    const saved = blueprint ?? (this.ledger.blueprint(contract.id) ? Blueprint.fromJSON(this.ledger.blueprint(contract.id)) : null);
    this.editor = new BlueprintEditor(contract, saved, this.ledger.upgrades());
    this.backdrop = new Backdrop(contract.seed, worldOf(contract).theme);
    const probe = new PhysicsWorld();
    for (const poly of contract.terrain) probe.addTerrain(poly);
    this.terrainShapes = probe.terrain;
    this.camera.set(contract.camera.x, contract.camera.y, contract.camera.zoom);
    this.camera.offsetY = 18;
    this.line = clientOf(contract).lines.intro;
    this.rig = null;
    this.run = null;
    this.effects.clear();
  }

  budgetFor(contract) {
    if (!Number.isFinite(contract.budget)) return Infinity;
    return contract.budget + (this.ledger.upgrades().has('grant') ? 150 : 0);
  }

  enterTest() {
    const contract = this.contract;
    const bp = this.editor.blueprint;
    const cost = bp.cost(this.ledger.upgrades()).total;
    if (cost > this.budgetFor(contract)) {
      this.editor.say(`Over budget by $${cost - this.budgetFor(contract)}: trim the design`, this.time);
      this.sound.refuse();
      return;
    }
    this.ledger.saveBlueprint(contract.id, bp);
    this.screen = 'test';
    const story = this.historyOf(contract.id);
    story.attempts++;
    this.ghost = story.last ? story.last.path : null;
    this.rig = assembleRig(contract, bp, this.ledger.upgrades());
    this.terrainShapes = this.rig.world.terrain;
    this.effects.clear();
    this.slowmo = false;
    this.paused = false;
    this.accumulator = 0;
    const client = clientOf(contract);
    this.line = client.lines.start;
    this.run = new TestRun(this.rig, {
      onSnap: (e) => {
        this.effects.snapBurst(e.x, e.y, e.material, e.force);
        this.sound.snap(e.material, e.chain);
        this.camera.addShake(e.stub ? 1 : 2.5 + e.chain);
        this.recentSnap = this.run ? this.run.time : 0;
      },
      onBlast: (b) => {
        this.effects.explosion(b.x, b.y);
        this.sound.boom();
        this.camera.addShake(9);
      },
      onCrisis: () => {
        this.sound.crisis();
        this.line = client.lines.crisis;
      },
      onWin: () => {
        this.line = client.lines.win;
        this.sound.fanfare(true);
      },
      onLose: () => {
        this.line = client.lines.lose;
        this.sound.thud(2);
      },
      onFinish: (summary) => this.enterResults(summary),
    });
  }

  enterResults(summary) {
    const contract = this.contract;
    const cost = this.editor.blueprint.cost(this.ledger.upgrades()).total + (summary.crisis?.price ?? 0);
    const result = scoreRun(contract, summary, cost);
    if (!contract.sandbox) this.ledger.submit(contract.id, result, cost);
    const idx = CONTRACTS.findIndex((c) => c.id === contract.id);
    // Remember this attempt: its route, where it snapped and how hot each member ran.
    const story = this.historyOf(contract.id);
    const previous = story.last;
    const heat = new Map();
    for (const [memberId, j] of this.rig.memberJoints) heat.set(memberId, j.broken ? 1 : j.peakStress);
    story.last = { path: summary.path.slice(), heat, breaks: summary.breaks.map((e) => ({ x: e.x, y: e.y, time: e.time, material: e.material })), score: result.total, stars: result.stars };
    this.results = {
      result, summary, contract, client: clientOf(contract), cost,
      offer: result.passed && !contract.sandbox ? this.ledger.offer(contract.seed + result.total) : [],
      picked: null, hasNext: idx >= 0 && idx < CONTRACTS.length - 1,
      attempt: story.attempts, previous: previous ? { score: previous.score, stars: previous.stars } : null,
    };
    this.screen = 'results';
    this.sound.setMotor(false);
  }

  /** Attempts at a contract this session, with the last one's route, heat map and snaps. */
  historyOf(contractId) {
    let story = this.history.get(contractId);
    if (!story) this.history.set(contractId, (story = { attempts: 0, last: null }));
    return story;
  }

  nextContract() {
    const idx = CONTRACTS.findIndex((c) => c.id === this.contract.id);
    const next = CONTRACTS[idx + 1];
    if (next && idx + 1 < this.ledger.data.unlocked) this.enterBuild(next);
    else if (next) this.editor?.say('Pass this contract to open the next one', this.time);
  }

  currentCampaignContract() {
    const open = CONTRACTS.slice(0, this.ledger.data.unlocked);
    return open.find((c) => !(this.ledger.record(c.id)?.stars >= 1)) ?? open.at(-1);
  }

  // ---- input -------------------------------------------------------------------------------

  handleInput() {
    if (!this.input) return;
    for (const ev of this.input.drain()) {
      // A screenshot replay plays silently: audio waits for a real person's first key or click.
      if ((ev.type === 'click' || ev.type === 'key') && !this.shotMode) this.sound.wake();
      if (ev.type === 'key' && ev.code === 'KeyV') {
        this.sound.toggle();
        continue;
      }
      if (this.screen === 'title') this.titleInput(ev);
      else if (this.screen === 'build') this.buildInput(ev);
      else if (this.screen === 'test') this.testInput(ev);
      else if (this.screen === 'results') this.resultsInput(ev);
    }
  }

  titleInput(ev) {
    if (ev.type === 'click') {
      const hit = this.ui.hitAt(ev.x, ev.y);
      if (!hit) return;
      this.sound.click();
      if (hit.id.startsWith('map:')) {
        const c = contractById(hit.data);
        const idx = CONTRACTS.indexOf(c);
        if (c && (c.sandbox || idx < this.ledger.data.unlocked)) this.enterBuild(c);
        return;
      }
      this.activateMenu(MENU.findIndex((m) => m.id === hit.id));
      return;
    }
    if (ev.type !== 'key') return;
    const k = ev.code;
    if (this.showHelp && (k === 'Escape' || k === 'KeyH')) {
      this.showHelp = false;
      return;
    }
    if (k === 'ArrowDown') this.menuIndex = (this.menuIndex + 1) % MENU.length;
    else if (k === 'ArrowUp') this.menuIndex = (this.menuIndex + MENU.length - 1) % MENU.length;
    else if (k === 'Enter' || k === 'Space') this.activateMenu(this.menuIndex);
    else if (k === 'KeyC') this.activateMenu(0);
    else if (k === 'KeyF') this.activateMenu(1);
    else if (k === 'KeyL') this.activateMenu(2);
    else if (k === 'KeyH') this.activateMenu(3);
    else if (/^Digit[0-9]$/.test(k)) {
      // 1-9 open contracts 1 to 9, 0 opens contract 10.
      const idx = (Number(k.slice(5)) + 9) % 10;
      if (idx < this.ledger.data.unlocked) this.enterBuild(CONTRACTS[idx]);
    }
  }

  activateMenu(i) {
    if (i < 0) return;
    this.menuIndex = i;
    const id = MENU[i].id;
    if (id === 'menu:campaign') this.enterBuild(this.currentCampaignContract());
    else if (id === 'menu:sandbox') this.enterBuild(SANDBOX);
    else if (id === 'menu:help') this.showHelp = !this.showHelp;
    else if (id === 'menu:records') this.showHelp = false;
  }

  buildInput(ev) {
    const ed = this.editor;
    const cam = this.camera;
    if (ev.type === 'click') {
      const hit = this.ui.hitAt(ev.x, ev.y);
      if (hit) {
        this.sound.click();
        if (hit.id.startsWith('tool:')) ed.selectTool(hit.data);
        else if (hit.id === 'build:test') this.enterTest();
        else if (hit.id === 'build:undo') ed.undo();
        else if (hit.id === 'build:redo') ed.redo();
        else if (hit.id === 'build:sample') ed.load(sampleBlueprint(this.contract));
        else if (hit.id === 'build:clear') ed.clearAll();
        else if (hit.id === 'build:menu') this.enterTitle();
        return;
      }
      const w = cam.toWorld(ev.x, ev.y);
      ed.pointer(w.x, w.y);
      const r = ed.click(this.time);
      if (r === 'placed' || r === 'mounted') this.sound.place();
      else if (r === 'refused') this.sound.refuse();
      return;
    }
    if (ev.type === 'rightclick') {
      const w = cam.toWorld(ev.x, ev.y);
      ed.pointer(w.x, w.y);
      if (ed.rightClick(this.time) === 'deleted') this.sound.thud(0.4);
      return;
    }
    if (ev.type === 'wheel') {
      const before = cam.toWorld(ev.x, ev.y);
      cam.zoom = Math.max(12, Math.min(80, cam.zoom * (ev.delta > 0 ? 0.9 : 1.1)));
      const after = cam.toWorld(ev.x, ev.y);
      cam.x += before.x - after.x;
      cam.y += before.y - after.y;
      return;
    }
    if (ev.type === 'drag') {
      cam.x -= ev.dx / cam.zoom;
      cam.y += ev.dy / cam.zoom;
      return;
    }
    if (ev.type !== 'key') return;
    const k = ev.code;
    if (ev.ctrl && k === 'KeyZ') ed.undo();
    else if (ev.ctrl && k === 'KeyY') ed.redo();
    else if (k === 'Space') this.enterTest();
    else if (k === 'KeyG') ed.snapOn = !ed.snapOn;
    else if (k === 'KeyK') ed.load(sampleBlueprint(this.contract));
    else if (k === 'Delete' || k === 'Backspace') ed.rightClick(this.time);
    else if (k === 'Escape') {
      if (ed.start) ed.start = null;
      else this.enterTitle();
    } else if (k === 'ArrowLeft') cam.x -= 1;
    else if (k === 'ArrowRight') cam.x += 1;
    else if (k === 'ArrowUp') cam.y += 1;
    else if (k === 'ArrowDown') cam.y -= 1;
    else {
      const id = TOOL_ORDER.find((t) => TOOL_KEYS[t] === k);
      if (id && !ed.selectTool(id)) ed.say('This contract does not allow that part', this.time);
    }
  }

  testInput(ev) {
    const run = this.run;
    if (ev.type === 'wheel') {
      this.viewZoom = Math.max(0.6, Math.min(2.2, this.viewZoom * (ev.delta > 0 ? 0.9 : 1.1)));
      return;
    }
    if (ev.type === 'click') {
      const hit = this.ui.hitAt(ev.x, ev.y);
      if (hit?.id.startsWith('crisis:')) run.crisis.choose(hit.data);
      else if (hit?.id === 'test:stop') this.enterBuild(this.contract, this.editor.blueprint);
      return;
    }
    if (ev.type !== 'key') return;
    const k = ev.code;
    if (run.crisis.active && /^Digit[1-3]$/.test(k)) {
      const o = run.crisis.active.options[Number(k.slice(5)) - 1];
      if (o) run.crisis.choose(o.id);
      return;
    }
    if (k === 'Space' || k === 'Escape') {
      this.sound.setMotor(false);
      this.enterBuild(this.contract, this.editor.blueprint);
    } else if (k === 'KeyS') this.slowmo = !this.slowmo;
    else if (k === 'KeyF') this.forceView = !this.forceView;
    else if (k === 'KeyX') {
      if (run.togglePistons() > 0) this.sound.hiss();
    }
    else if (k === 'KeyP') this.paused = !this.paused;
    else if (k === 'KeyR') this.enterTest();
  }

  resultsInput(ev) {
    const r = this.results;
    let action = null;
    if (ev.type === 'click') {
      const hit = this.ui.hitAt(ev.x, ev.y);
      if (!hit) return;
      this.sound.click();
      if (hit.id.startsWith('upgrade:')) action = `pick:${hit.data}`;
      else action = hit.id.split(':')[1];
    } else if (ev.type === 'key') {
      const k = ev.code;
      if (k === 'KeyR') action = 'retry';
      else if (k === 'KeyE') action = 'edit';
      else if (k === 'KeyN') action = 'next';
      else if (k === 'KeyM' || k === 'Escape') action = 'map';
      else if (/^Digit[1-3]$/.test(k) && r.offer[Number(k.slice(5)) - 1]) action = `pick:${r.offer[Number(k.slice(5)) - 1].id}`;
    }
    if (!action) return;
    if (action.startsWith('pick:')) {
      if (!r.picked) {
        r.picked = action.slice(5);
        this.ledger.addUpgrade(r.picked);
        this.sound.fanfare(true);
      }
    } else if (action === 'retry') this.enterTest();
    else if (action === 'edit') this.enterBuild(this.contract, this.editor.blueprint);
    else if (action === 'next') this.nextContract();
    else if (action === 'map') this.enterTitle();
  }

  // ---- update ------------------------------------------------------------------------------

  update(dt) {
    this.time += dt;
    this.frame++;
    this.handleInput();
    if (this.screen === 'title') this.updateShowcase(dt);
    if (this.screen === 'build' && this.input) {
      const w = this.camera.toWorld(this.input.mouse.x, this.input.mouse.y);
      this.editor.pointer(w.x, w.y);
    }
    if (this.screen === 'test') this.updateTest(dt);
    this.camera.updateShake(this.frame);
  }

  updateShowcase(dt) {
    const s = this.showcase;
    this.accumulator += dt;
    while (this.accumulator >= STEP_SECONDS) {
      s.run.step();
      this.accumulator -= STEP_SECONDS;
    }
    if (s.run.finished || s.run.time > 16) this.showcase = this.makeShowcase();
    this.camera.set(8 + Math.sin(this.time * 0.1) * 0.5, -0.5, 22);
    this.camera.offsetY = 150;
  }

  updateTest(dt) {
    const run = this.run;
    if (!run) return;
    const crisis = run.crisis.active;
    if (crisis) run.crisis.wait(dt);
    const scale = this.paused ? 0 : crisis ? CRISIS_TIME_SCALE : this.slowmo ? 0.25 : 1;
    this.accumulator = Math.min(this.accumulator + dt * scale, STEP_SECONDS * 4);
    while (this.accumulator >= STEP_SECONDS && !run.finished) {
      run.step();
      this.accumulator -= STEP_SECONDS;
      this.tickEffects();
    }
    this.effects.update(dt * scale);
    this.followAction();
    // Sound follows the load.
    const peak = run.currentPeak();
    if (peak > 0.62 && scale > 0) this.sound.creak(Math.min(1, (peak - 0.6) / 0.4));
    const v = this.rig.vehicle;
    if (v) this.sound.setMotor(run.state === 'running', Math.abs(v.wheels[0].wheel.spin));
    if (this.rig.world.wind) this.sound.setWind(this.rig.world.wind.factorAt(this.rig.world.time));
  }

  /** Chimney smoke and thruster flame, emitted per physics step. */
  tickEffects() {
    const rig = this.rig;
    const v = rig.vehicle;
    if (v && this.run.state === 'running' && this.run.world.steps % 6 === 0 && v.chassis[3].alive) {
      const tr = v.chassis[3];
      this.effects.smoke(tr.x - 0.3, tr.y + 1.2);
    }
    for (const j of rig.world.joints) {
      if (j.thrust > 0 && j.fuel > 0 && !j.broken) {
        const dx = j.a.x - j.b.x;
        const dy = j.a.y - j.b.y;
        const len = Math.hypot(dx, dy) || 1;
        this.effects.flame(j.a.x, j.a.y, dx / len, dy / len);
      }
    }
  }

  followAction() {
    const c = this.contract;
    const run = this.run;
    const center = run.vehicleCenter;
    const zoom = c.camera.zoom * this.viewZoom;
    // Zoomed in, the camera keeps closer to the vehicle; zoomed out it shows the whole gap.
    const lean = Math.min(0.9, 0.55 + (this.viewZoom - 1) * 0.5);
    if (center && center.y > -12) {
      const tx = c.camera.x * (1 - lean) + center.x * lean;
      const ty = c.camera.y * (1 - lean) + Math.max(-4, center.y) * lean;
      this.camera.follow(tx, ty, zoom, 0.06);
    } else this.camera.follow(c.camera.x, c.camera.y, zoom, 0.05);
    this.camera.offsetY = 22;
  }

  // ---- drawing -----------------------------------------------------------------------------

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.pixelScale, 0, 0, this.pixelScale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    this.ui.beginFrame(this.input ? this.input.mouse : { x: -1, y: -1 });
    if (this.screen === 'title') this.drawTitleScreen(ctx);
    else if (this.screen === 'build') this.drawBuildScreen(ctx);
    else if (this.screen === 'test') this.drawTestScreen(ctx);
    else if (this.screen === 'results') {
      this.drawTestScreen(ctx, true);
      drawResults(ctx, this.ui, this.results);
    }
  }

  drawTitleScreen(ctx) {
    const s = this.showcase;
    drawWorld(ctx, this.camera, s.contract, this.backdrop, this.terrainShapes, this.time);
    drawRig(ctx, this.camera, s.rig, s.run, this.effects, this.time);
    this.backdrop.drawCloudSea(ctx, this.camera, -8, this.time);
    ctx.fillStyle = 'rgba(20, 14, 30, 0.28)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawTitle(ctx, this.ui, { ledger: this.ledger, selected: this.menuIndex, time: this.time, showHelp: this.showHelp });
  }

  drawBuildScreen(ctx) {
    const c = this.contract;
    const ed = this.editor;
    const cam = this.camera;
    const story = this.historyOf(c.id);
    drawWorld(ctx, cam, c, this.backdrop, this.terrainShapes, this.time);
    this.backdrop.drawCloudSea(ctx, cam, -9, this.time);
    drawBlueprintGrid(ctx, cam, c.build);
    if (story.last) {
      drawGhostTrail(ctx, cam, story.last.path, 'LAST TRY');
      drawLastTestHeat(ctx, cam, ed.blueprint, story.last);
    }
    drawBlueprintDesign(ctx, cam, ed, c, this.time);
    if (story.last) drawLastTestBreaks(ctx, cam, story.last, ed.blueprint);
    const cost = ed.blueprint.cost(this.ledger.upgrades()).total;
    drawContractCard(ctx, c, clientOf(c), null, { width: 344, attempt: story.attempts + 1 });
    drawBudget(ctx, cost, this.budgetFor(c), 10, 90, 344);
    drawPartCard(ctx, ed.tool, 10, 138, this.ledger.upgrades());
    drawRouteBar(ctx, this.ledger, c);
    const goals = c.stars.map((g) => ({ ...g, state: g.id === 'budget' ? (cost <= g.limit ? 'met' : 'failed') : 'pending', detail: g.id === 'budget' ? `$${cost.toLocaleString('en-US')}` : '' }));
    drawGoals(ctx, goals, { width: 340 });
    // Design counters and buttons on the right.
    const counts = ed.blueprint.counts();
    const nMembers = ed.blueprint.members.length;
    const nNodes = ed.blueprint.nodes.length;
    outlinedText(ctx, `${nMembers} members · ${nNodes} nodes · ${ed.blueprint.parts.length} parts`, 1014, 124, headFont(11), PAPER, '#1d1724', 3.5, 'right');
    const bx = 1024 - 10 - 160;
    button(ctx, this.ui, 'build:test', bx, 134, 160, 44, '▶ TEST  [SPACE]', { size: 15, fill: '#7dffa8' });
    button(ctx, this.ui, 'build:undo', bx, 186, 76, 30, '↶ UNDO', { size: 11 });
    button(ctx, this.ui, 'build:redo', bx + 84, 186, 76, 30, 'REDO ↷', { size: 11 });
    button(ctx, this.ui, 'build:sample', bx, 224, 160, 30, 'GUILD SAMPLE [K]', { size: 11 });
    button(ctx, this.ui, 'build:clear', bx, 262, 76, 30, 'CLEAR', { size: 11, fill: '#e7a08a' });
    button(ctx, this.ui, 'build:menu', bx + 84, 262, 76, 30, 'MAP', { size: 11 });
    panel(ctx, bx, 300, 160, story.last ? 62 : 26, null, { radius: 7 });
    text(ctx, `GRID SNAP ${ed.snapOn ? 'ON' : 'OFF'} [G] · WHEEL ZOOM`, bx + 80, 317, 9, BRASS, 800, 'center');
    if (story.last) {
      text(ctx, `LAST TRY: ${story.last.breaks.length} snapped`, bx + 80, 336, 10, '#ff8a7a', 900, 'center');
      text(ctx, 'glow = peak stress it reached', bx + 80, 352, 9, PAPER, 700, 'center');
    }
    // Client tip bubble.
    drawTip(ctx, clientOf(c), this.line, ed);
    if (ed.message && this.time - ed.messageTime < 2.5) {
      outlinedText(ctx, ed.message, 512, 512, headFont(18), '#ffcf5a', '#1d1724', 5, 'center', 'middle');
    }
    drawToolbar(ctx, this.ui, c, ed.tool, counts, { title: 'PARTS', subtitle: `${toolsFor(c).length} allowed` });
  }

  drawTestScreen(ctx, frozen = false) {
    const c = this.contract;
    const cam = this.camera;
    const run = this.run;
    drawWorld(ctx, cam, c, this.backdrop, this.terrainShapes, this.time);
    if (this.ghost) drawGhostTrail(ctx, cam, this.ghost, 'LAST TRY');
    drawRig(ctx, cam, this.rig, run, this.effects, run.time);
    this.backdrop.drawCloudSea(ctx, cam, -9, this.time);
    if (this.forceView && !frozen) drawForceOverlay(ctx, cam, this.rig, { run });
    vignette(ctx);
    if (frozen) return;
    const client = clientOf(c);
    drawContractCard(ctx, c, client, this.line, { width: 344, attempt: this.historyOf(c.id).attempts });
    const progress = this.progressFor(c, run);
    drawRouteBar(ctx, this.ledger, c, progress);
    const cost = this.editor.blueprint.cost(this.ledger.upgrades()).total + run.crisis.spent;
    drawGoals(ctx, liveGoals(c, run, cost), { width: 340 });
    const counts = run.census();
    drawCensus(ctx, counts, 862, 112, { recentSnap: run.time - this.recentSnap < 1.2 && counts.snapped > 0 });
    drawStressSparkline(ctx, run, 862, 250, 152, 84);
    drawLegend(ctx, toolsFor(c), 862, 342);
    if (run.crisis.active) drawCrisisPanel(ctx, this.ui, run.crisis.active, run.crisis.timeLeft(), 10, 196);
    drawStateStrip(ctx, run.stateMachine(), 10, 508);
    drawCallouts(ctx, run.callouts, run.time);
    const modeTag = this.paused ? 'PAUSED' : run.crisis.active ? `CRISIS SLOW-MO ×${CRISIS_TIME_SCALE}` : this.slowmo ? 'SLOW-MO ×0.25' : 'LIVE ×1.0';
    drawSimStats(ctx, this.rig.world.stats(), `t ${run.time.toFixed(1)} s · ${modeTag}`, 500);
    if (this.paused || this.slowmo) outlinedText(ctx, modeTag, 512, 300, headFont(30), PAPER, '#1d1724', 6, 'center', 'middle');
    drawToolbar(ctx, this.ui, c, this.editor.tool, this.editor.blueprint.counts(), { dim: true, title: 'TESTING', subtitle: 'SPACE to edit', keys: TEST_KEYS });
  }

  progressFor(c, run) {
    if (c.kind === 'tower') return { value: run.holdTime, max: c.holdSeconds, label: `${c.mountStyle === 'bell' ? 'BELL' : 'LAMP'} HELD ${run.holdTime.toFixed(1)} / ${c.holdSeconds} s` };
    if (c.kind === 'demolition') {
      const top = c.prebuilt.nodes.reduce((m, n) => Math.max(m, n[1]), 0);
      const h = run.towerHeight ?? top;
      return { value: Math.max(0, top - h), max: top - c.targetHeight, label: `MILL TOP ${h.toFixed(1)} m · TARGET < ${c.targetHeight} m` };
    }
    const start = c.kind === 'flight' ? c.mounts[0].x : c.vehicle.x;
    const x = run.vehicleCenter ? run.vehicleCenter.x : start;
    const total = c.goalX - start;
    const name = c.kind === 'flight' ? 'PROBE' : c.vehicle ? 'CARGO' : '';
    return { value: Math.max(0, x - start), max: total, label: `${name} ${Math.max(0, x - start).toFixed(1)} / ${total.toFixed(1)} m` };
  }

  // ---- loop --------------------------------------------------------------------------------

  start() {
    let last = performance.now();
    const loop = (now) => {
      // Schedule the next frame first: one bad frame must never stop the game.
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.update(dt);
      this.render();
    };
    requestAnimationFrame(loop);
  }
}

function drawTip(ctx, client, line, ed) {
  if (!line) return;
  const tip = ed.blueprint.members.length === 0 ? line : client.lines.build;
  ctx.save();
  ctx.globalAlpha = 0.95;
  text(ctx, `${client.name.split(' ')[0]}: “${tip}”`, 512, 540, 12, PAPER, 800, 'center');
  ctx.restore();
}

function safeStorage() {
  try {
    const s = window.localStorage;
    s.setItem('gg-probe', '1');
    s.removeItem('gg-probe');
    return s;
  } catch {
    return null;
  }
}

// Boot: a ?shot= query sets up one deterministic scene for the screenshots and renders it once.
const canvas = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const app = new App(canvas, { shot });
if (shot) setupShot(app, shot);
else app.start();
window.girderGale = app;
