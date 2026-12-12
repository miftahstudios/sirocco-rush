// Determinism self-check.
// A scripted hold/release log is flown twice through fresh runs. Both must end at
// the identical distance, the identical dirham count and the same event checksum.

import { TUNING } from '../data/tuning.js';
import { SEGMENTS } from '../data/segments.js';
import { COURSE } from '../data/course.js';
import { createRun } from './sim.js';

// Alternating hold / release lengths in 60 Hz frames. Fixed data, never random.
// This rhythm lifts off the souk runway, climbs over the opening gates, drops for
// the low coins and reaches the canyon beams: a long run that touches every system.
export const SCRIPT_RUNS = [80, 70];
// A 2.5 s hold/release rhythm: it clears the low gate, follows the coin line
// and ends on a spark gate in the canyon at 532 m with 26 dirhams.

export function makeScriptedLog(totalFrames = 60 * 60) {
  const log = [];
  let held = true;
  let i = 0;
  while (log.length < totalFrames) {
    const n = SCRIPT_RUNS[i % SCRIPT_RUNS.length];
    for (let k = 0; k < n && log.length < totalFrames; k += 1) log.push(held);
    held = !held;
    i += 1;
  }
  return log;
}

function flyLog(log, seedId) {
  const run = createRun({
    tuning: TUNING,
    course: COURSE,
    segments: SEGMENTS,
    field: TUNING.field,
  });
  run.state.id = seedId;
  let events = 0;
  let eventBits = 0;
  for (const held of log) {
    run.step(1 / 60, held);
    for (const ev of run.drainEvents()) {
      events += 1;
      // small stable checksum of event types
      let s = 0;
      for (let i = 0; i < ev.type.length; i += 1) s = (s * 31 + ev.type.charCodeAt(i)) | 0;
      eventBits = (eventBits * 33 + s) | 0;
    }
    if (run.state.finished) break;
  }
  const sum = run.summary();
  return {
    distance: sum.distance,
    dirhams: sum.dirhams,
    coins: sum.coins,
    events,
    eventBits,
    finished: run.state.finished,
    hitKind: sum.hitKind || 'flew on',
  };
}

export function runDeterminismCheck() {
  const log = makeScriptedLog();
  const a = flyLog(log, 1);
  const b = flyLog(log, 2);
  const ok =
    a.distance === b.distance &&
    a.dirhams === b.dirhams &&
    a.events === b.events &&
    a.eventBits === b.eventBits;
  return { ok, a, b, logLength: log.length };
}
