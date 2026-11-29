# physics-sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/hhsan666/physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/hhsan666/physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

**Girder & Gale: Skyport Engineering Contracts** is a physics sandbox game for desktop browsers. You are the new apprentice of a guild that builds bridges, towers and flying rigs between the floating islands of Driftmark Skyport. Draw members of wood, steel, rope, rubber and road on a blueprint grid, mount wheels, balloons and thrusters, then press SPACE and watch your design carry the client's load: every member flexes and turns from green to red as it nears its limit, then snaps, splinters and sometimes drags its neighbours down in a chain reaction.

- **Campaign**: five contracts from five named clients (a heron ferry captain, a tortoise tea merchant, a badger mayor, an owl scholar and a pair of fennec rail engineers), each with a budget, the parts the guild allows and three star goals: crossings for trams and a 1.3 t steam engine, a lighthouse tower in a gusting gale, a balloon-and-thruster probe flight.
- **Free Yard sandbox**: every part, no budget.
- **Crisis Call**: the first time a member passes 90% stress, time slows and you get one emergency decision (clamp a brace, dump a crate, full throttle), each with a price and a collapse risk.
- **Results**: grade, stars, a points breakdown, a chart of peak stress over the run with every snap marked, and a guild upgrade to carry into the next contract.
- **Physics written for this game** (no engine or library): extended position-based dynamics (XPBD) with particles and distance joints at 600 Hz (60 Hz steps, 10 substeps), Coulomb friction, rolling motorised wheels, balloon lift, thrusters, wind gusts, stress tracking and fracture into stubs. Seeded and deterministic: the same design always fails the same way.
- **Sound**: every effect is synthesised with Web Audio (creaks, splinters, ringing steel, the engine, the gale).

Controls: mouse to place (left) and delete (right), 1-9 to pick a part, Ctrl+Z / Ctrl+Y undo and redo, G grid snap, K load the guild's sample design, SPACE test, S slow motion, P pause, R restart, mouse wheel to zoom, V sound, ESC menu.

Source layout (`game/src/`): `physics/` (world, constraints, collision, wheels, forces, fracture), `build/` (blueprint, editor, assembler, toolbar), `parts/` (materials, vehicles), `campaign/` (contracts, clients, test runs, crisis, scoring, progress, designs), `render/` (camera, backdrop, terrain, members, vehicles, particles, portraits, scene), `ui/` (widgets, hud, graph, results, title), `audio/synth.js`, `input/controls.js`, `shots/presets.js` (the screenshot scenes).

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome

# hand-in check (what the grader runs): writes out/game, out/screenshots and out/dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

# retake the screenshots (needs Playwright with Chromium)
node tools/capture-shots.mjs
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
