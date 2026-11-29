// Takes the entry's screenshots: serves game/ on a local port, opens each scene listed in
// shots.json in headless Chromium at 1024 x 640, waits for the game to say the frame is ready and
// saves a JPEG, lowering its quality until it fits the 256 KiB cap.
//   node tools/capture-shots.mjs [outDir] [--only name] [--png]
import { createServer } from 'node:http';
import { readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const repo = resolve(fileURLToPath(new URL('..', import.meta.url)));
const gameRoot = join(repo, 'game');
const args = process.argv.slice(2);
const outDir = resolve(args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--only') ?? join(repo, 'screenshots'));
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const png = args.includes('--png');
const MAX_BYTES = 256 * 1024;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = resolve(join(gameRoot, path.endsWith('/') ? path + 'index.html' : path));
  if (!file.startsWith(gameRoot + sep) && file !== gameRoot) return res.writeHead(403).end();
  try {
    statSync(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
for (const s of shots) {
  if (only && !s.name.startsWith(only)) continue;
  await page.goto(`http://localhost:${port}/index.html${s.query}`);
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
  await page.waitForTimeout(150);
  if (png) {
    const file = join(outDir, s.name.replace(/\.jpe?g$/, '.png'));
    writeFileSync(file, await page.screenshot({ type: 'png' }));
    console.log(`${file}`);
    continue;
  }
  let quality = 92;
  let buf = await page.screenshot({ type: 'jpeg', quality });
  while (buf.length > MAX_BYTES && quality > 40) {
    quality -= 4;
    buf = await page.screenshot({ type: 'jpeg', quality });
  }
  writeFileSync(join(outDir, s.name), buf);
  console.log(`${s.name}: ${buf.length} bytes at quality ${quality}`);
}
if (errors.length) console.log('PAGE ERRORS:\n' + errors.join('\n'));
await browser.close();
server.close();
