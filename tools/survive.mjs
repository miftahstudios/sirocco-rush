// Can the course be flown? A planner looks for hold/release choices that stay alive.
// Run with: node tools/survive.mjs [metres]
import { TUNING } from '../data/tuning.js';
import { SEGMENTS } from '../data/segments.js';
import { COURSE } from '../data/course.js';
import { createRun } from '../src/sim.js';

const GOAL = Number(process.argv[2]) || 4800;
const CHUNK = 9; // frames per decision (0.15 s), about as fast as a person reacts
const WIDTH = 60; // different heights and speeds kept alive at each step

const fresh = () => createRun({ tuning: TUNING, course: COURSE, segments: SEGMENTS, field: TUNING.field });

// One shared run; each candidate restores the flyer and every hazard before it flies on.
const run = fresh();
const { state, stream } = run;
const grab = () => ({
  s: { ...state, stats: { ...state.stats } },
  hz: stream.hazardsIn(state.x - 700, state.x + 1400).map((h) => [h, { ...h }]),
});
const put = (g) => {
  Object.assign(state, g.s, { stats: { ...g.s.stats } });
  for (const [h, v] of g.hz) Object.assign(h, v);
};

let beam = [{ g: grab(), log: null }];
let far = 0;
while (beam.length && far < GOAL) {
  const seen = new Map();
  for (const node of beam) {
    for (const held of [true, false]) {
      put(node.g);
      for (let i = 0; i < CHUNK; i += 1) run.step(1 / 60, held);
      run.events.length = 0;
      if (!state.alive) continue;
      const key = `${Math.round(state.y / 9)}|${Math.round(state.vy / 90)}`;
      if (!seen.has(key)) seen.set(key, { g: grab(), log: { held, prev: node.log } });
      far = Math.max(far, state.distance);
    }
  }
  beam = [...seen.values()].slice(0, WIDTH);
  if (!beam.length) {
    const inst = stream.instances.find((i) => state.x >= i.startX && state.x < i.endX);
    console.log(`FAIL: every path ends at ${Math.round(far)} m, in "${inst && inst.id}" (pass ${inst && inst.loop + 1})`);
    process.exit(1);
  }
}

// Replay the winning choices in a clean run and report what the missions counted.
const keys = [];
for (let n = beam[0].log; n; n = n.prev) keys.unshift(n.held);
const replay = fresh();
for (const held of keys) for (let i = 0; i < CHUNK; i += 1) replay.step(1 / 60, held);
const s = replay.summary();
console.log(`${replay.state.alive ? 'PASS' : 'FAIL'}: flew ${s.distance} m, coins ${s.coins}, gates ${s.stats.sparkPasses}, rockets ${s.stats.dodges}, sunbeams ${s.stats.beamCrossings}`);
if (!replay.state.alive || !s.stats.beamCrossings) process.exit(1);
