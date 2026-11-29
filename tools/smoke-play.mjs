// Plays the game like a person would, headless: title, campaign, draw a bridge with the mouse,
// test it, wait for the results, take an upgrade, go on; then the sandbox and the probe flight.
// Fails on any page error. Prints what it saw.
//   node tools/smoke-play.mjs [shotDir]
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const repo = resolve(fileURLToPath(new URL('..', import.meta.url)));
const gameRoot = join(repo, 'game');
const shotDir = process.argv[2] ?? null;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = resolve(join(gameRoot, p.endsWith('/') ? p + 'index.html' : p));
  if (!file.startsWith(gameRoot + sep)) return res.writeHead(403).end();
  try { statSync(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }); res.end(readFileSync(file)); } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e.stack ?? e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(`http://localhost:${port}/index.html`);
await page.waitForTimeout(600);
const state = () => page.evaluate(() => ({ screen: window.girderGale.screen, contract: window.girderGale.contract?.id ?? null }));
const snap = async (name) => { if (shotDir) writeFileSync(join(shotDir, `smoke-${name}.png`), await page.screenshot()); };
await snap('title');
// The game canvas fills the 1024 x 640 viewport exactly, so logical and page pixels match.
const toScreen = (wx, wy) => page.evaluate(([x, y]) => {
  const cam = window.girderGale.camera;
  return { x: cam.sx(x), y: cam.sy(y) };
}, [wx, wy]);
const clickWorld = async (wx, wy, button = 'left') => {
  const p = await toScreen(wx, wy);
  await page.mouse.move(p.x, p.y);
  await page.waitForTimeout(40);
  await page.mouse.click(p.x, p.y, { button });
  await page.waitForTimeout(40);
};
await page.keyboard.press('KeyC');
await page.waitForTimeout(300);
console.log('after C:', await state());
// Draw a simple Warren truss over Gull Gap with the mouse: road deck then wood truss.
await page.keyboard.press('Digit5');
for (const x of [0, 2.5, 5, 7.5, 10]) await clickWorld(x, 0);
await page.mouse.click(5, 5, { button: 'right' });
await page.keyboard.press('Digit1');
const tops = [1.25, 3.75, 6.25, 8.75];
for (let i = 0; i < 4; i++) {
  await clickWorld(i * 2.5, 0);
  await clickWorld(tops[i], 2);
  await clickWorld((i + 1) * 2.5, 0);
  await page.mouse.click(5, 5, { button: 'right' });
}
for (let i = 0; i < 3; i++) {
  await clickWorld(tops[i], 2);
  await clickWorld(tops[i + 1], 2);
  await page.mouse.click(5, 5, { button: 'right' });
}
const design = await page.evaluate(() => ({ members: window.girderGale.editor.blueprint.members.length, cost: window.girderGale.editor.blueprint.cost().total }));
console.log('drawn design:', design);
await snap('build');
await page.keyboard.press('Control+KeyZ');
await page.keyboard.press('Control+KeyY');
await page.keyboard.press('Space');
await page.waitForTimeout(3500);
console.log('testing:', await state());
await snap('test');
for (let i = 0; i < 40; i++) {
  const s = await state();
  if (s.screen === 'results') break;
  const crisis = await page.evaluate(() => Boolean(window.girderGale.run?.crisis.active));
  if (crisis) await page.keyboard.press('Digit1');
  await page.waitForTimeout(500);
}
const res = await page.evaluate(() => {
  const r = window.girderGale.results;
  return r ? { passed: r.result.passed, stars: r.result.stars, grade: r.result.grade, total: r.result.total, snaps: r.summary.breaks.length } : null;
});
console.log('results:', await state(), res);
await snap('results');
await page.keyboard.press('Digit1');
await page.keyboard.press('KeyN');
await page.waitForTimeout(300);
console.log('after next:', await state());
// Load the guild sample on contract 2 and test it.
await page.keyboard.press('KeyK');
await page.keyboard.press('Space');
for (let i = 0; i < 40; i++) {
  if ((await state()).screen === 'results') break;
  const crisis = await page.evaluate(() => Boolean(window.girderGale.run?.crisis.active));
  if (crisis) await page.keyboard.press('Digit3');
  await page.waitForTimeout(500);
}
console.log('contract 2 sample:', await state(), await page.evaluate(() => window.girderGale.results?.result.grade));
await page.keyboard.press('KeyM');
await page.waitForTimeout(200);
await page.keyboard.press('KeyF');
await page.waitForTimeout(200);
console.log('sandbox:', await state());
await page.keyboard.press('KeyK');
await page.keyboard.press('Digit7');
await page.keyboard.press('Digit9');
await page.keyboard.press('Space');
await page.waitForTimeout(2500);
await page.mouse.wheel(0, -200);
await page.keyboard.press('KeyS');
await page.waitForTimeout(800);
await page.keyboard.press('KeyP');
await snap('sandbox');
console.log('sandbox test:', await state());
await page.keyboard.press('Escape');
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
console.log('back:', await state());
// Contract 4, the probe flight, straight from the title by number.
await page.evaluate(() => { window.girderGale.ledger.data.unlocked = 5; });
await page.keyboard.press('Digit4');
await page.waitForTimeout(200);
await page.keyboard.press('KeyK');
await page.keyboard.press('Space');
for (let i = 0; i < 30; i++) {
  if ((await state()).screen === 'results') break;
  await page.waitForTimeout(500);
}
console.log('probe:', await state(), await page.evaluate(() => window.girderGale.results?.result.grade));
await snap('probe');
// Contract 3, the lamp tower in the gale, with the force view toggled off and on again.
await page.keyboard.press('KeyM');
await page.waitForTimeout(200);
await page.keyboard.press('Digit3');
await page.waitForTimeout(200);
await page.keyboard.press('KeyK');
await page.keyboard.press('Space');
await page.waitForTimeout(1500);
await page.keyboard.press('KeyF');
await page.keyboard.press('KeyF');
await snap('tower');
for (let i = 0; i < 50; i++) {
  if ((await state()).screen === 'results') break;
  const crisis = await page.evaluate(() => Boolean(window.girderGale.run?.crisis.active));
  if (crisis) await page.keyboard.press('Digit2');
  await page.waitForTimeout(500);
}
console.log('tower:', await state(), await page.evaluate(() => window.girderGale.results?.result.grade));
await page.keyboard.press('KeyE');
await page.waitForTimeout(300);
await snap('tower-rebuild');
await page.keyboard.press('KeyH');
console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
await browser.close();
server.close();
process.exitCode = errors.length ? 1 : 0;
