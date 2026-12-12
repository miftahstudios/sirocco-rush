// Run with: node play/sirocco-rush/tools/check.mjs
import { runDeterminismCheck } from '../src/selftest.js';

const result = runDeterminismCheck();
const line = (label, r) =>
  `${label}: ${r.distance} m, ${r.dirhams} dirhams, ${r.coins} coins, ${r.events} events, ended: ${r.hitKind}`;

console.log(`Sirocco Rush determinism check (${result.logLength} fixed input frames)`);
console.log(line('run A', result.a));
console.log(line('run B', result.b));
console.log(result.ok ? 'PASS: both runs are identical' : 'FAIL: the runs differ');

if (!result.ok) process.exit(1);
