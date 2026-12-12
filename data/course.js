// The authored play order. After the last slot the sequence repeats from slot 0.
// loopOverrides swap fixed slots for harder-tier segments as the distance grows.

export const COURSE = {
  name: 'The wind road',
  sequence: [
    'souk-start',
    'souk-awning-hop',
    'souk-lantern-run',
    'wall-gate',
    'canyon-glide',
    'canyon-arches',
    'canyon-rockets',
    'canyon-beam',
    'canyon-narrows',
    'wind-road',
  ],
  loopOverrides: [
    {
      minLoop: 1,
      note: 'second pass: spark web and a rocket pair',
      slots: { 4: 'hard-spark-web', 7: 'hard-rocket-pair' },
    },
    {
      minLoop: 2,
      note: 'third pass and later: beams, deep narrows, more rockets',
      slots: { 2: 'hard-beam-gauntlet', 6: 'hard-rocket-pair', 8: 'hard-narrows' },
    },
  ],
  loopLengthMeters: 1160,
};
