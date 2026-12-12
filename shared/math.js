// Small deterministic math helpers shared by the /play games.
// Nothing here may call Math.random: courses, particles and audio stay repeatable.

export const TAU = Math.PI * 2;

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export const lerp = (a, b, t) => a + (b - a) * t;

// Frame-rate independent smoothing.
export const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));

export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

// Stable 0..1 hash of one number. Used for visual variety only.
export function hash01(n, seed = 0) {
  const x = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export const hash11 = (n, seed = 0) => hash01(n, seed) * 2 - 1;

// Small seeded generator (LCG) for dust, sparks and audio noise.
export function makeRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const range = (rng, a, b) => a + rng() * (b - a);

export function hexToRgb(color) {
  if (typeof color !== 'string') return [0, 0, 0];
  const s = color.trim();
  if (s.startsWith('rgb')) {
    const nums = s.match(/-?\d+(?:\.\d+)?/g);
    if (nums && nums.length >= 3) return [Number(nums[0]), Number(nums[1]), Number(nums[2])];
  }
  const h = s.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const v = parseInt(full, 16);
  if (Number.isNaN(v)) return [0, 0, 0];
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const k = clamp(t, 0, 1);
  const r = Math.round(lerp(ca[0], cb[0], k));
  const g = Math.round(lerp(ca[1], cb[1], k));
  const bl = Math.round(lerp(ca[2], cb[2], k));
  return `rgb(${r},${g},${bl})`;
}

export const rgba = (hex, alpha) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
};

export const dist2 = (ax, ay, bx, by) => {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
};

export function formatMeters(m) {
  return Math.max(0, Math.floor(m)).toLocaleString('en-GB');
}
