// The fixed segment library. No generation, no dice.
//
// Heights are above the baseline rooftop (0) up to the sky wires (360).
// Every segment: id, theme, tier, length (world px), roofs, coins, hazards.
//
// roofs:   { at, w, h }      at = px from segment start; h = rooftop height
// coins:   { pattern, at, n, gap, y, amp, value, r }
//          pattern: line | arc | wave | rise | fall | ring
// hazards: spark  { at, y, len, angle (deg), thickness, spin (deg/s) }
//          sunbeam{ at, y, span, cycle: { period, charge, beam, dark, offset } }
//          rocket { at, y, warn, speed, sway }

export const SEGMENTS = [
  {
    id: 'souk-start',
    title: 'The courier leaves the workshop',
    theme: 'souk',
    tier: 0,
    length: 1700,
    roofs: [
      { at: 0, w: 760, h: 0 },
      { at: 760, w: 480, h: 34 },
      { at: 1240, w: 460, h: 6 },
    ],
    coins: [
      { pattern: 'line', at: 380, n: 5, gap: 44, y: 76 },
      { pattern: 'arc', at: 760, n: 7, gap: 44, y: 128, amp: 46 },
      { pattern: 'line', at: 1330, n: 5, gap: 44, y: 96 },
    ],
    hazards: [{ type: 'spark', at: 1120, y: 84, len: 150, angle: 90, thickness: 7 }],
  },

  {
    id: 'souk-awning-hop',
    title: 'Awnings over the spice lane',
    theme: 'souk',
    tier: 0,
    length: 1650,
    roofs: [
      { at: 0, w: 460, h: 0 },
      { at: 460, w: 340, h: 52 },
      { at: 800, w: 420, h: 22 },
      { at: 1220, w: 430, h: 74 },
    ],
    coins: [
      { pattern: 'wave', at: 260, n: 8, gap: 44, y: 104, amp: 34 },
      { pattern: 'line', at: 900, n: 5, gap: 46, y: 170 },
      { pattern: 'arc', at: 1250, n: 6, gap: 40, y: 130, amp: 40 },
    ],
    hazards: [
      { type: 'spark', at: 940, y: 150, len: 240, angle: 90, thickness: 7 },
      { type: 'spark', at: 1380, y: 100, len: 200, angle: 0, thickness: 6 },
    ],
  },

  {
    id: 'souk-lantern-run',
    title: 'Lanterns and brass wires',
    theme: 'souk',
    tier: 0,
    length: 1700,
    roofs: [
      { at: 0, w: 620, h: 20 },
      { at: 620, w: 500, h: 0 },
      { at: 1120, w: 580, h: 44 },
    ],
    coins: [
      { pattern: 'arc', at: 320, n: 6, gap: 44, y: 150, amp: 40 },
      { pattern: 'ring', at: 880, n: 8, gap: 30, y: 248, r: 34 },
      { pattern: 'line', at: 1180, n: 5, gap: 44, y: 80 },
    ],
    hazards: [
      {
        type: 'sunbeam',
        at: 760,
        y: 150,
        span: 340,
        cycle: { period: 3.6, charge: 1.25, beam: 0.85, dark: 1.5, offset: 0.4 },
      },
      { type: 'spark', at: 1460, y: 300, len: 220, angle: 90, thickness: 7 },
    ],
  },

  {
    id: 'wall-gate',
    title: 'Out through the wall gate',
    theme: 'cliff',
    tier: 0,
    length: 1500,
    roofs: [
      { at: 0, w: 520, h: 0 },
      { at: 520, w: 980, h: 26 },
    ],
    coins: [
      { pattern: 'line', at: 250, n: 5, gap: 44, y: 90 },
      { pattern: 'arc', at: 900, n: 7, gap: 44, y: 160, amp: 40 },
    ],
    hazards: [
      { type: 'spark', at: 640, y: 210, len: 130, angle: 90, thickness: 7 },
      { type: 'rocket', at: 1120, y: 130, warn: 1.8, speed: 640 },
    ],
  },

  {
    id: 'canyon-glide',
    title: 'First canyon glide',
    theme: 'canyon',
    tier: 1,
    length: 1800,
    roofs: [
      { at: 0, w: 620, h: 0 },
      { at: 620, w: 480, h: 62 },
      { at: 1100, w: 700, h: 18 },
    ],
    coins: [
      { pattern: 'wave', at: 300, n: 10, gap: 44, y: 160, amp: 42 },
      { pattern: 'line', at: 1500, n: 5, gap: 44, y: 90 },
    ],
    hazards: [
      { type: 'spark', at: 930, y: 150, len: 230, angle: 90, thickness: 7 },
      {
        type: 'sunbeam',
        at: 1290,
        y: 210,
        span: 330,
        cycle: { period: 3.2, charge: 1.0, beam: 0.85, dark: 1.35, offset: 0.9 },
      },
    ],
  },

  {
    id: 'canyon-arches',
    title: 'Under the rock arches',
    theme: 'canyon',
    tier: 1,
    length: 1750,
    roofs: [
      { at: 0, w: 700, h: 30 },
      { at: 700, w: 640, h: 90 },
      { at: 1340, w: 410, h: 0 },
    ],
    coins: [
      { pattern: 'line', at: 340, n: 6, gap: 44, y: 130 },
      { pattern: 'arc', at: 1080, n: 6, gap: 44, y: 250, amp: 40 },
    ],
    hazards: [
      { type: 'spark', at: 820, y: 130, len: 170, angle: 90, thickness: 7 },
      { type: 'spark', at: 1280, y: 260, len: 140, angle: -30, thickness: 6 },
      { type: 'rocket', at: 1560, y: 170, warn: 1.4, speed: 700 },
    ],
  },

  {
    id: 'canyon-rockets',
    title: 'Festival rockets',
    theme: 'canyon',
    tier: 1,
    length: 1600,
    roofs: [
      { at: 0, w: 820, h: 0 },
      { at: 820, w: 780, h: 44 },
    ],
    coins: [
      { pattern: 'wave', at: 240, n: 8, gap: 44, y: 190, amp: 40 },
      { pattern: 'line', at: 1300, n: 5, gap: 44, y: 110 },
    ],
    hazards: [
      { type: 'rocket', at: 560, y: 130, warn: 1.3, speed: 720 },
      { type: 'rocket', at: 1180, y: 230, warn: 1.3, speed: 720 },
    ],
  },

  {
    id: 'canyon-beam',
    title: 'Mirror-watch of the canyon',
    theme: 'canyon',
    tier: 1,
    length: 1650,
    roofs: [
      { at: 0, w: 560, h: 0 },
      { at: 560, w: 560, h: 70 },
      { at: 1120, w: 530, h: 10 },
    ],
    coins: [
      { pattern: 'ring', at: 320, n: 8, gap: 30, y: 180, r: 34 },
      { pattern: 'arc', at: 1260, n: 6, gap: 44, y: 130, amp: 40 },
    ],
    hazards: [
      {
        type: 'sunbeam',
        at: 640,
        y: 140,
        span: 340,
        cycle: { period: 3.0, charge: 1.1, beam: 1.0, dark: 1.2, offset: 0.2 },
      },
      { type: 'spark', at: 1300, y: 210, len: 170, angle: 90, thickness: 7 },
    ],
  },

  {
    id: 'canyon-narrows',
    title: 'The narrows',
    theme: 'canyon',
    tier: 2,
    length: 1550,
    roofs: [
      { at: 0, w: 520, h: 110 },
      { at: 520, w: 540, h: 60 },
      { at: 1060, w: 490, h: 30 },
    ],
    coins: [
      { pattern: 'line', at: 260, n: 5, gap: 44, y: 250 },
      { pattern: 'line', at: 880, n: 5, gap: 44, y: 100 },
    ],
    hazards: [
      { type: 'spark', at: 700, y: 250, len: 170, angle: 90, thickness: 7 },
      { type: 'spark', at: 1020, y: 90, len: 200, angle: 0, thickness: 6 },
      { type: 'rocket', at: 1380, y: 190, warn: 1.2, speed: 720 },
    ],
  },

  {
    id: 'wind-road',
    title: 'The wind road opens',
    theme: 'canyon',
    tier: 1,
    length: 1600,
    roofs: [
      { at: 0, w: 820, h: 0 },
      { at: 820, w: 780, h: 40 },
    ],
    coins: [
      { pattern: 'ring', at: 420, n: 8, gap: 30, y: 190, r: 34 },
      { pattern: 'wave', at: 1000, n: 8, gap: 44, y: 170, amp: 40 },
    ],
    hazards: [{ type: 'spark', at: 900, y: 300, len: 180, angle: 90, thickness: 7 }],
  },

  // ---- hard tier: substituted into later loops ----
  {
    id: 'hard-spark-web',
    title: 'The spark web',
    theme: 'canyon',
    tier: 2,
    length: 1600,
    roofs: [{ at: 0, w: 1600, h: 10 }],
    coins: [
      { pattern: 'arc', at: 620, n: 8, gap: 44, y: 250, amp: 50 },
      { pattern: 'line', at: 1380, n: 5, gap: 44, y: 120 },
    ],
    hazards: [
      { type: 'spark', at: 520, y: 180, len: 200, angle: 20, thickness: 7, spin: 18 },
      { type: 'spark', at: 940, y: 96, len: 240, angle: 0, thickness: 6 },
      { type: 'spark', at: 1320, y: 270, len: 250, angle: 90, thickness: 7 },
    ],
  },

  {
    id: 'hard-rocket-pair',
    title: 'A volley of festival rockets',
    theme: 'canyon',
    tier: 2,
    length: 1600,
    roofs: [
      { at: 0, w: 800, h: 0 },
      { at: 800, w: 800, h: 50 },
    ],
    coins: [
      { pattern: 'wave', at: 200, n: 8, gap: 44, y: 210, amp: 36 },
      { pattern: 'line', at: 1150, n: 5, gap: 44, y: 90 },
    ],
    hazards: [
      { type: 'rocket', at: 480, y: 110, warn: 1.1, speed: 760 },
      { type: 'rocket', at: 860, y: 240, warn: 1.1, speed: 760 },
      { type: 'rocket', at: 1340, y: 170, warn: 1.1, speed: 760 },
    ],
  },

  {
    id: 'hard-beam-gauntlet',
    title: 'The gauntlet of mirrors',
    theme: 'canyon',
    tier: 2,
    length: 1700,
    roofs: [{ at: 0, w: 1700, h: 20 }],
    coins: [
      { pattern: 'line', at: 430, n: 6, gap: 44, y: 90 },
      { pattern: 'ring', at: 1120, n: 8, gap: 30, y: 130, r: 30 },
    ],
    hazards: [
      {
        type: 'sunbeam',
        at: 400,
        y: 170,
        span: 360,
        cycle: { period: 2.8, charge: 0.9, beam: 0.9, dark: 1.0, offset: 0.15 },
      },
      {
        type: 'sunbeam',
        at: 1040,
        y: 250,
        span: 350,
        cycle: { period: 3.1, charge: 0.9, beam: 1.0, dark: 1.2, offset: 1.2 },
      },
      { type: 'spark', at: 1540, y: 120, len: 180, angle: 90, thickness: 7 },
    ],
  },

  {
    id: 'hard-narrows',
    title: 'The deep narrows',
    theme: 'canyon',
    tier: 2,
    length: 1500,
    roofs: [
      { at: 0, w: 520, h: 80 },
      { at: 520, w: 500, h: 130 },
      { at: 1020, w: 480, h: 40 },
    ],
    coins: [
      { pattern: 'line', at: 260, n: 5, gap: 44, y: 220 },
      { pattern: 'arc', at: 900, n: 6, gap: 44, y: 240, amp: 30 },
    ],
    hazards: [
      { type: 'spark', at: 620, y: 260, len: 140, angle: 45, thickness: 6, spin: 25 },
      { type: 'spark', at: 1020, y: 80, len: 260, angle: 0, thickness: 7 },
      { type: 'rocket', at: 1320, y: 200, warn: 1.0, speed: 760 },
    ],
  },
];

export const SEGMENT_BY_ID = new Map(SEGMENTS.map((s) => [s.id, s]));
