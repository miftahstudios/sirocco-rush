// Courier missions. `metric` reads the run summary (stats) or the save.
// cumulative: progress adds up across runs; otherwise it keeps the best single run.

export const MISSIONS = [
  {
    id: 'first-flight',
    label: 'Fly 300 m in one run',
    metric: 'runDistance',
    target: 300,
    reward: 60,
  },
  {
    id: 'courier-purse',
    label: 'Collect 25 dirhams in one run',
    metric: 'runCoins',
    target: 25,
    reward: 80,
  },
  {
    id: 'gate-runner',
    label: 'Pass 12 spark gates',
    metric: 'sparkPasses',
    target: 12,
    reward: 120,
    cumulative: true,
  },
  {
    id: 'rocket-dodger',
    label: 'Dodge 6 festival rockets',
    metric: 'dodges',
    target: 6,
    reward: 140,
    cumulative: true,
  },
  {
    id: 'beam-reader',
    label: 'Slip past 8 sunbeam gates',
    metric: 'beamCrossings',
    target: 8,
    reward: 120,
    cumulative: true,
  },
  {
    id: 'seasoned',
    label: 'Make 5 flights',
    metric: 'runs',
    target: 5,
    reward: 90,
  },
  {
    id: 'long-haul',
    label: 'Reach 900 m',
    metric: 'bestDistance',
    target: 900,
    reward: 250,
  },
];
