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
      default:
        break;
    }
    return { ...goal, met, detail };
  });
}

export function scoreRun(contract, summary, cost) {
  const goals = evaluateGoals(contract, summary, cost);
  const passed = goals[0].met;
  const stars = passed ? goals.filter((g) => g.met).length : 0;
  const rows = [];
  if (passed) rows.push({ label: contract.kind === 'tower' ? 'Lamp held' : contract.kind === 'flight' ? 'Probe landed' : 'Delivery', points: 1000 });
  else rows.push({ label: 'Contract failed', points: 0 });
  if (summary.crates > 0) rows.push({ label: `Cargo ${summary.delivered}/${summary.crates}`, points: summary.delivered * 150 });
  if (contract.kind === 'flight') rows.push({ label: `Distance ${summary.distance.toFixed(1)} m`, points: Math.round(summary.distance * 12) });
  if (Number.isFinite(contract.budget)) rows.push({ label: `Budget left $${Math.max(0, contract.budget - cost)}`, points: passed ? Math.round(Math.max(0, contract.budget - cost) * 0.5) : 0 });
  const margin = Math.max(0, 1 - summary.peakStress);
  rows.push({ label: `Stress margin ${Math.round(margin * 100)}%`, points: passed ? Math.round(margin * 400) : 0 });
  if (summary.breaks.length) rows.push({ label: `Snapped members ×${summary.breaks.length}`, points: -25 * summary.breaks.length });
  if (summary.crisis) rows.push({ label: `Crisis call: ${summary.crisis.label}`, points: -summary.crisis.price * 2 });
  const total = Math.max(0, rows.reduce((s, r) => s + r.points, 0));
  const grade = !passed ? 'F' : total >= 1900 ? 'S' : total >= 1600 ? 'A' : total >= 1300 ? 'B' : total >= 1000 ? 'C' : 'D';
  return { goals, passed, stars, rows, total, grade };
}
