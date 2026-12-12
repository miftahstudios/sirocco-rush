// All flight, speed, scoring and field numbers live here.
// The field is a fixed 900 x 540 virtual stage, so every run sees the same geometry.

export const TUNING = {
  version: 1,

  field: {
    viewW: 900,
    viewH: 540,
    groundY: 428, // street / lowest rooftop line
    ceilingY: 68, // sky-lantern wires
    courierX: 252, // screen x of the courier
  },

  physics: {
    radius: 13,
    gravity: 1300, // sink acceleration on release
    thrust: 1950, // climb acceleration on hold
    climbMax: 300, // capped rise speed
    sinkMax: 345, // a little faster than the climb
    pitchUp: -0.36,
    pitchDown: 0.3,
    pitchRate: 10,
    runSpeed: 190,
  },

  // Fixed forward-speed steps. Gentle start, capped top speed.
  speed: {
    pxPerMeter: 14,
    steps: [
      { atMeters: 0, pxPerSec: 190 },
      { atMeters: 260, pxPerSec: 210 },
      { atMeters: 520, pxPerSec: 235 },
      { atMeters: 780, pxPerSec: 258 },
      { atMeters: 1080, pxPerSec: 282 },
      { atMeters: 1420, pxPerSec: 308 },
      { atMeters: 1800, pxPerSec: 335 },
      { atMeters: 2250, pxPerSec: 365 },
      { atMeters: 2800, pxPerSec: 398 },
      { atMeters: 3400, pxPerSec: 430 },
    ],
    cap: 430,
  },

  coins: {
    radius: 11,
    pickupRadius: 27,
  },

  hazards: {
    sparkThickness: 7,
    sparkPad: 3,
    beamHalfThickness: 8,
    rocketRadius: 13,
    rocketSpeed: 720,
    rocketLead: 900,
    rocketWarn: 1.2,
  },

  course: {
    lookahead: 2800,
    themeBlend: 380,
  },

  crash: {
    duration: 1.65,
    tumbleRate: 6.4,
  },

  scoring: {
    coinDirhams: 1,
    medalDirhams: 5,
  },
};
