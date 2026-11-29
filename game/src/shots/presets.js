// Screenshot scenes. index.html?shot=<name> starts the game fresh and plays it with a script of
// ordinary input (keys, clicks on the 0.5 m blueprint grid, wheel notches) at 60 frames a second,
// then draws the frame the script ends on. Every design here is drawn member by member the way a
// player draws it, so each scene can be reached by hand with the same keys and clicks.
//   cover    Ashfall Span in Cinder Reach: the Crisis Call open as the engine noses into the span,
//            force arrows switched off with F for a clear view
//   build    Teacup Viaduct after a collapse: last test's heat and snaps, a steel strut being placed
//   results  a later attempt that cracks but delivers every crate, with an upgrade picked
//   title    the title screen after three contracts

import { ShotPlayer, warrenMembers } from './replay.js';

/** Gull Gap by hand: five 2 m panels, 2.5 m deep, all wood on a plank road. */
const GULL_GAP = warrenMembers(0, 10, 5, 2.5);
/** Teacup, a first try: a shallow 1 m truss over the whole 16 m. */
const TEACUP_FIRST = warrenMembers(0, 16, 8, 1);
/** Teacup, attempt two: 2.5 m deep, with rope stays from both pillar anchors to mid-deck. */
const TEACUP_ROPED = [...warrenMembers(0, 16, 8, 2.5), [[7.3, -4.2], [8, 0], 'rope'], [[8.7, -4.2], [8, 0], 'rope']];
/** Teacup, the one that holds: 1.5 m deep, a steel strut from the east pillar, a rope from the west. */
const TEACUP_STRUT = [...warrenMembers(0, 16, 8, 1.5), [[8.7, -4.2], [10, 0], 'steel'], [[7.3, -4.2], [8, 0], 'rope']];

/**
 * Ashfall Span, a first try on a budget: a 3 m truss with a steel top chord over wooden diagonals
 * and a plank road, rope stays from all four pillar anchors. The Ironhorn is too heavy for planks.
 */
const ASHFALL_FIRST = [
  ...warrenMembers(0, 20, 10, 3, 'road', 'steel', 'wood'),
  [[6.5, -3.5], [6, 0], 'rope'], [[7.5, -3.5], [8, 0], 'rope'], [[12.5, -3.5], [12, 0], 'rope'], [[13.5, -3.5], [14, 0], 'rope'],
];

/** Pass a contract with the guild's sample design (K), answering any Crisis Call with a brace. */
function passWithSample(p) {
  p.key('KeyK');
  p.testToResults('Digit1');
  p.frames(20);
  p.key('KeyN');
  p.frames(10);
}

function playGullGap(p, pickFirstUpgrade) {
  p.frames(30);
  p.key('KeyC');
  p.frames(10);
  p.drawMembers(GULL_GAP);
  p.testToResults('Digit1');
  p.frames(20);
  if (pickFirstUpgrade) p.key('Digit1');
  p.key('KeyN');
  p.frames(10);
}

function redraw(p, members) {
  p.key('KeyE');
  p.frames(5);
  p.clickButton('build:clear');
  p.drawMembers(members);
}

export function setupShot(app, name) {
  const p = new ShotPlayer(app);
  if (name === 'cover') {
    // The whole first world and the demolition by the book, then Ashfall Span by hand: the
    // planks give under the Ironhorn's front wheels just as the Crisis Call comes.
    playGullGap(p, false);
    for (let i = 0; i < 5; i++) passWithSample(p);
    p.drawMembers(ASHFALL_FIRST);
    p.key('Space');
    p.wheel(-1, 5); // zoom in on the engine, five wheel notches
    p.key('KeyF'); // force arrows off (F): nothing in front of the engine and the breaking span
    p.until((a) => a.run?.crisis.active || a.screen !== 'test', 60 * 30);
    p.frames(330); // 5.5 s into the call: time crawls while the engine noses down
  } else if (name === 'build') {
    // Teacup, after a roped truss collapsed: its heat and snaps over the design, a steel strut
    // being drawn from the east pillar to the deck node that failed.
    playGullGap(p, false);
    p.drawMembers(TEACUP_FIRST);
    p.testToResults('Digit1');
    redraw(p, TEACUP_ROPED);
    p.testToResults(null);
    p.frames(20);
    p.key('KeyE');
    p.frames(5);
    p.key('Digit2'); // steel
    p.clickWorld(8.7, -4.2);
    p.moveWorld(10, 0);
    p.frames(5);
  } else if (name === 'results') {
    playGullGap(p, false);
    p.drawMembers(TEACUP_ROPED);
    p.testToResults(null);
    redraw(p, TEACUP_STRUT);
    p.testToResults('Digit1', 30);
    p.frames(40);
    p.key('Digit1'); // take the first guild upgrade offered
    p.frames(10);
  } else if (name === 'title') {
    playGullGap(p, true);
    p.key('KeyK');
    p.testToResults('Digit1');
    p.frames(20);
    p.key('Digit1');
    p.key('KeyN');
    p.frames(10);
    p.key('KeyK');
    p.testToResults('Digit1');
    p.frames(20);
    p.key('KeyM');
    p.frames(240);
  }
  app.render();
  window.__shotReady = true;
  window.__shotFrames = p.frameCount;
}
