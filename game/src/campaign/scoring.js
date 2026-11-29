// Grading a test: each contract has three goals, the first of them the pass condition; stars are
// the goals met, points come from a breakdown (delivery, cargo, budget left, stress margin, chain
// penalties) and the grade letter from the points.

export function evaluateGoals(contract, summary, cost) {
  return contract.stars.map((goal) => {
    let met = false;
    let detail = '';
    switch (goal.id) {
      case 'deliver':
        met = summary.won && summary.delivered >= goal.crates;
        detail = summary.won ? `${summary.delivered}/${summary.crates} crates` : 'did not arrive';
        break;
      case 'cargo':
        met = summary.won && summary.delivered >= goal.crates;
        detail = `${summary.delivered}/${goal.crates} crates`;
        break;
      case 'budget':
        met = cost <= goal.limit;
        detail = `$${cost.toLocaleString('en-US')}`;
        break;
      case 'stress':
        met = summary.won && summary.peakStress < goal.limit;
        detail = `peak ${Math.round(summary.peakStress * 100)}%`;
        break;
      case 'hold':
        met = summary.won;
        detail = `${summary.holdTime.toFixed(1)} s held`;
        break;
      case 'sway':
        met = summary.won && summary.maxSway < goal.limit;
        detail = `${summary.maxSway.toFixed(2)} m sway`;
        break;
      case 'land':
        met = summary.won;
        detail = `${summary.distance.toFixed(1)} m flown`;
        break;
      case 'intact':
        met = summary.won && summary.breaks.length === 0;
        detail = `${summary.breaks.length} snapped`;
        break;
      case 'down':
        met = summary.won;
        detail = summary.towerHeight !== null ? `top at ${summary.towerHeight.toFixed(1)} m` : '';
        break;
      case 'charges':
        met = summary.won && summary.charges <= goal.limit;
        detail = `${summary.charges} used`;
        break;
      case 'side':
        met = summary.won && summary.fellAway === true;
        detail = summary.fellAway ? 'fell east' : 'fell west';
        break;
      default:
        break;
    }
    return { ...goal, met, detail };
  });
}

/** Goals as the HUD shows them during a test: met, failed or still pending, with a live reading. */
export function liveGoals(contract, run, cost) {
  const ended = run && (run.state === 'won' || run.state === 'lost');
  const won = run?.state === 'won';
  return contract.stars.map((g) => {
    let state = 'pending';
    let detail = '';
    switch (g.id) {
      case 'deliver':
      case 'cargo': {
        const aboard = run?.rig.vehicle ? run.rig.vehicle.crates.length - run.cratesLost : 0;
        detail = g.crates > 0 ? `${aboard} aboard` : '';
        if (ended) state = won && aboard >= g.crates ? 'met' : 'failed';
        else if (aboard < g.crates) state = 'failed';
        break;
      }
      case 'budget':
        state = cost <= g.limit ? 'met' : 'failed';
        detail = `$${cost.toLocaleString('en-US')}`;
        break;
      case 'stress':
        detail = `peak ${Math.round((run?.peakStress ?? 0) * 100)}%`;
        state = (run?.peakStress ?? 0) >= g.limit ? 'failed' : ended ? (won ? 'met' : 'failed') : 'pending';
        break;
      case 'hold':
        detail = `${(run?.holdTime ?? 0).toFixed(1)} / ${contract.holdSeconds} s`;
        if (ended) state = won ? 'met' : 'failed';
        break;
      case 'sway':
        detail = `${(run?.maxSway ?? 0).toFixed(2)} m`;
        state = (run?.maxSway ?? 0) >= g.limit ? 'failed' : ended ? (won ? 'met' : 'failed') : 'pending';
        break;
      case 'land':
        detail = `${(run?.maxDistance ?? 0).toFixed(1)} m`;
        if (ended) state = won ? 'met' : 'failed';
        break;
      case 'intact': {
        const n = run ? run.world.fracture.events.filter((e) => !e.stub).length : 0;
        detail = `${n} snapped`;
        state = n > 0 ? 'failed' : ended ? (won ? 'met' : 'failed') : 'pending';
        break;
      }
      case 'down':
        detail = run?.towerHeight !== undefined ? `top ${run.towerHeight.toFixed(1)} m` : '';
        if (ended) state = won ? 'met' : 'failed';
        break;
      case 'charges': {
        const n = run ? run.rig.charges.length : 0;
        detail = `${n} placed`;
        state = n <= g.limit ? (ended && !won ? 'failed' : 'met') : 'failed';
        break;
      }
      case 'side': {
        const moved = run && run.oldStartX !== undefined ? run.vehicleCenter.x - run.oldStartX : 0;
        detail = moved > 0.5 ? 'leaning east' : moved < -0.5 ? 'leaning west' : 'upright';
        if (ended) state = won && moved > 0.5 ? 'met' : 'failed';
        break;
      }
      default:
        break;
    }
    return { ...g, state, detail };
  });
}

export function scoreRun(contract, summary, cost) {
  const goals = evaluateGoals(contract, summary, cost);
  const passed = goals[0].met;
  const stars = passed ? goals.filter((g) => g.met).length : 0;
  const rows = [];
  const passLabel = { tower: 'Load held', flight: 'Payload arrived', demolition: 'Building down' };
  if (passed) rows.push({ label: passLabel[contract.kind] ?? 'Delivery', points: 1000 });
  else rows.push({ label: 'Contract failed', points: 0 });
  if (passed && contract.kind === 'demolition' && summary.bestChain > 1) rows.push({ label: `Chain reaction ×${summary.bestChain}`, points: summary.bestChain * 40 });
  if (summary.crates > 0) rows.push({ label: `Cargo ${summary.delivered}/${summary.crates}`, points: summary.delivered * 150 });
  if (contract.kind === 'flight') {
    const reach = Math.min(summary.distance, contract.goalX - contract.mounts[0].x);
    rows.push({ label: `Distance ${summary.distance.toFixed(1)} m`, points: Math.round(Math.max(0, reach) * 12) });
  }
  if (Number.isFinite(contract.budget)) rows.push({ label: `Budget left $${Math.max(0, contract.budget - cost)}`, points: passed ? Math.round(Math.max(0, contract.budget - cost) * 0.5) : 0 });
  const margin = Math.max(0, 1 - summary.peakStress);
  rows.push({ label: `Stress margin ${Math.round(margin * 100)}%`, points: passed ? Math.round(margin * 400) : 0 });
  if (summary.breaks.length) rows.push({ label: `Snapped members ×${summary.breaks.length}`, points: -25 * summary.breaks.length });
  if (summary.crisis) rows.push({ label: `Crisis call: ${summary.crisis.label}`, points: -summary.crisis.price * 2 });
  const total = Math.max(0, rows.reduce((s, r) => s + r.points, 0));
  const grade = !passed ? 'F' : total >= 1900 ? 'S' : total >= 1600 ? 'A' : total >= 1300 ? 'B' : total >= 1000 ? 'C' : 'D';
  return { goals, passed, stars, rows, total, grade };
}
