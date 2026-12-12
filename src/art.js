// Code-drawn art: the courier and wind-pack, dirhams, spark gates, sunbeams,
// festival rockets, roof props. No image files, no Math.random.

import { TAU, clamp, hash01, lerp, mixHex, rgba } from '../shared/math.js';

export const THEMES = {
  souk: {
    skyTop: '#e9d3a6',
    skyMid: '#efc184',
    skyLow: '#d99a63',
    sun: '#fff3cd',
    haze: '#e7b57c',
    far: '#c79470',
    mid: '#ad7a58',
    near: '#8f6047',
    wall1: '#cd905c',
    wall2: '#b57348',
    wall3: '#9c5c3a',
    trim: '#f0cfa0',
    shadow: '#653d24',
    line: '#4f2f1c',
    accent: '#2f7d78',
    accent2: '#c0543f',
    cloth1: '#c8553d',
    cloth2: '#e0a13c',
    cloth3: '#efe3c2',
    wire: '#5c3b28',
    lantern: '#ffd27a',
    rock: false,
  },
  cliff: {
    skyTop: '#e6c691',
    skyMid: '#e7ab7b',
    skyLow: '#ca8461',
    sun: '#ffeeC4',
    haze: '#dc9f74',
    far: '#bc8466',
    mid: '#a06851',
    near: '#82503f',
    wall1: '#bb7a54',
    wall2: '#a66546',
    wall3: '#8f5339',
    trim: '#e6b383',
    shadow: '#5c3323',
    line: '#49281c',
    accent: '#347a73',
    accent2: '#b94f3c',
    cloth1: '#c8553d',
    cloth2: '#dda041',
    cloth3: '#ece0c0',
    wire: '#53362a',
    lantern: '#ffcf82',
    rock: false,
  },
  canyon: {
    skyTop: '#e3ac78',
    skyMid: '#dc9264',
    skyLow: '#ba6a50',
    sun: '#ffedc6',
    haze: '#cd8a66',
    far: '#a55f49',
    mid: '#8b4937',
    near: '#70372b',
    wall1: '#ad6043',
    wall2: '#98503a',
    wall3: '#814231',
    trim: '#d28e60',
    shadow: '#4f281f',
    line: '#3f1f18',
    accent: '#2f827c',
    accent2: '#bf5334',
    cloth1: '#b84833',
    cloth2: '#d99b3c',
    cloth3: '#e9dcc0',
    wire: '#4b2f25',
    lantern: '#ffc978',
    rock: true,
  },
};

function themePalette(key) {
  return THEMES[key] || THEMES.souk;
}

// Blend two palettes for the souk-to-canyon transition.
export function paintFor(themeInfo) {
  const a = themePalette(themeInfo.from);
  const b = themePalette(themeInfo.to);
  const t = themeInfo.from === themeInfo.to ? 0 : clamp(themeInfo.t, 0, 1);
  if (t <= 0) return a;
  if (t >= 1) return b;
  const out = {};
  for (const key of Object.keys(b)) {
    const va = a[key];
    const vb = b[key];
    out[key] = typeof va === 'string' && typeof vb === 'string' ? mixHex(va, vb, t) : vb;
  }
  return out;
}

const circle = (ctx, x, y, r) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
};

const roundRect = (ctx, x, y, w, h, r) => {
  const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
};

export function drawCourier(ctx, s, pal, time) {
  const tumble = s.crashed ? s.crashT * 6.4 : 0;
  const scale = s.crashed ? 1 : 1;
  ctx.save();
  ctx.translate(s.screenX, s.screenY);
  ctx.rotate(s.crashed ? tumble : s.pitch);
  ctx.scale(scale, scale);

  const skin = '#a9714c';
  const skinLit = '#c48a5f';
  const tunic = '#efe2c6';
  const tunicShade = '#d8c6a2';
  const sash = pal.accent;
  const trouser = '#6e4a34';
  const boot = '#3d2a20';
  const cloth = pal.cloth3;
  const band = pal.accent2;

  // Ground shadow is drawn by the renderer; this is the body.
  const runPhase = s.x * 0.11;
  const legSwing = s.running && !s.crashed ? Math.sin(runPhase) * 0.75 : 0;
  const legSwing2 = s.running && !s.crashed ? Math.sin(runPhase + Math.PI) * 0.75 : 0;

  // --- back arm ---
  ctx.strokeStyle = skin;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -6);
  ctx.lineTo(-10, 2);
  ctx.stroke();

  // --- legs ---
  ctx.strokeStyle = trouser;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(-1, 6);
  ctx.lineTo(Math.sin(legSwing) * 10 - 1, 15);
  ctx.lineTo(Math.sin(legSwing) * 14 - 2, 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.lineTo(Math.sin(legSwing2) * 10 + 3, 15);
  ctx.lineTo(Math.sin(legSwing2) * 14 + 4, 22);
  ctx.stroke();

  ctx.fillStyle = boot;
  circle(ctx, Math.sin(legSwing) * 14 - 2, 22, 3.4);
  circle(ctx, Math.sin(legSwing2) * 14 + 4, 22, 3.4);

  // --- wind-pack frame (behind the body) ---
  ctx.fillStyle = pal.pack;
  roundRect(ctx, -14, -15, 9, 24, 3);
  ctx.fill();
  ctx.strokeStyle = pal.metal;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // brass bands
  ctx.fillStyle = pal.metal;
  ctx.fillRect(-14.5, -8, 10, 2);
  ctx.fillRect(-14.5, 2, 10, 2);

  // sail above the pack
  const flutter = Math.sin(time * 9 + s.x * 0.01) * 3;
  const sailX = -17;
  ctx.beginPath();
  ctx.moveTo(sailX, -37);
  ctx.quadraticCurveTo(-34 + flutter, -24, -33 + flutter * 0.5, 0);
  ctx.lineTo(-15, -6);
  ctx.closePath();
  ctx.fillStyle = pal.sail;
  ctx.fill();
  ctx.strokeStyle = pal.sailShade;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // sail ribs
  ctx.strokeStyle = rgba(pal.sailShade, 0.75);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-18, -28);
  ctx.quadraticCurveTo(-24 + flutter * 0.6, -18, -25 + flutter * 0.4, -6);
  ctx.stroke();

  // propellers: one top, one side
  const spin = time * (s.running ? 34 : 26) + s.x * 0.02;
  const prop = (px, py, rad) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.strokeStyle = pal.metal;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-rad, 0);
    ctx.lineTo(rad, 0);
    ctx.stroke();
    ctx.fillStyle = pal.prop;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(0, 0, rad, 2.2, spin, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.metal;
    circle(ctx, 0, 0, 1.7);
    ctx.restore();
  };
  prop(-19, -31, 8);
  prop(-21, -9, 7);

  // --- satchel on the back hip ---
  ctx.fillStyle = '#7a5133';
  roundRect(ctx, -13, 4, 12, 13, 3);
  ctx.fill();
  ctx.strokeStyle = '#5a3a24';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = pal.metal;
  ctx.fillRect(-9, 7, 3, 3);
  ctx.strokeStyle = '#5a3a24';
  ctx.beginPath();
  ctx.moveTo(-12, 5);
  ctx.lineTo(2, -9);
  ctx.stroke();

  // --- torso ---
  ctx.fillStyle = tunic;
  roundRect(ctx, -7, -14, 16, 22, 6);
  ctx.fill();
  ctx.fillStyle = tunicShade;
  roundRect(ctx, -7, 2, 16, 6, 4);
  ctx.fill();
  // sash
  ctx.fillStyle = sash;
  ctx.save();
  ctx.translate(1, -5);
  ctx.rotate(-0.5);
  ctx.fillRect(-8, 0, 17, 3.4);
  ctx.restore();

  // front arm holding the strap
  ctx.strokeStyle = skin;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(3, -8);
  ctx.lineTo(9, -1);
  ctx.lineTo(4, 5);
  ctx.stroke();
  ctx.fillStyle = skinLit;
  circle(ctx, 4, 5, 2.2);

  // --- head and keffiyeh ---
  ctx.fillStyle = skin;
  circle(ctx, 4, -21, 6.2);
  ctx.fillStyle = pal.cloth3;
  ctx.beginPath();
  ctx.arc(4, -22, 7.4, Math.PI * 0.86, Math.PI * 2.14);
  ctx.lineTo(9, -18);
  ctx.lineTo(-2, -19);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = band;
  ctx.fillRect(-1, -27.5, 10, 2.6);
  // scarf tail
  const tail = Math.sin(time * 10 + 0.5) * 3;
  ctx.fillStyle = pal.cloth3;
  ctx.beginPath();
  ctx.moveTo(-1, -22);
  ctx.quadraticCurveTo(-12, -23 + tail, -18, -18 + tail);
  ctx.lineTo(-16, -14 + tail);
  ctx.quadraticCurveTo(-9, -18, -1, -18);
  ctx.closePath();
  ctx.fill();
  // eye
  ctx.fillStyle = '#2b1c14';
  circle(ctx, 8.2, -21, 1.1);
  if (s.crashed) {
    ctx.strokeStyle = '#2b1c14';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(6.4, -23);
    ctx.lineTo(9.8, -19.5);
    ctx.moveTo(9.8, -23);
    ctx.lineTo(6.4, -19.5);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawCoin(ctx, x, y, time, value) {
  const spin = Math.cos(time * 4.2 + x * 0.02);
  const sx = 0.32 + Math.abs(spin) * 0.68;
  const r = value > 1 ? 14 : 11;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, 1);
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#ffd97a';
  circle(ctx, 0, 0, r + 5);
  ctx.globalAlpha = 1;
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#ffe6a1');
  g.addColorStop(0.55, '#e7b74f');
  g.addColorStop(1, '#b7812c');
  ctx.fillStyle = g;
  circle(ctx, 0, 0, r);
  ctx.strokeStyle = '#8d5f1f';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#f6d98b';
  circle(ctx, 0, 0, r * 0.62);
  ctx.fillStyle = '#caa04a';
  circle(ctx, 0, 0, r * 0.2);
  ctx.restore();
  if (value > 1) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#fff6c8';
    const s = 2 + Math.sin(time * 7) * 0.7;
    ctx.fillRect(x - s, y - r - 6, s * 2, 1.4);
    ctx.fillRect(x - r - 6, y - s, 1.4, s * 2);
    ctx.fillRect(x + r + 3, y - s, 1.4, s * 2);
    ctx.restore();
  }
}

export function drawSpark(ctx, hz, groundY, time, pal) {
  const rad = (hz.angle + hz.spin * time) * (Math.PI / 180);
  const half = hz.len / 2;
  const cx = hz.x;
  const cy = groundY - hz.h;
  const ax = cx - Math.cos(rad) * half;
  const ay = cy - Math.sin(rad) * half;
  const bx = cx + Math.cos(rad) * half;
  const by = cy + Math.sin(rad) * half;

  // support pylons
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#6f4a26';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax - Math.cos(rad) * 8, ay - Math.sin(rad) * 8);
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + Math.cos(rad) * 8, by + Math.sin(rad) * 8);
  ctx.stroke();

  for (const [px, py] of [
    [ax, ay],
    [bx, by],
  ]) {
    ctx.fillStyle = '#8f6136';
    circle(ctx, px, py, 5.2);
    ctx.strokeStyle = '#e3c07a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#3b2a1c';
    circle(ctx, px, py, 2.1);
  }

  const seed = Math.floor(hz.x * 0.37 + hz.h);
  const flicker = time * 33;
  const pts = [];
  const N = 9;
  for (let i = 0; i <= N; i += 1) {
    const t = i / N;
    const jx = (hash01(seed + i, 1) - 0.5) * 7 * (i === 0 || i === N ? 0 : 1);
    const jy = (hash01(seed + i, 2) - 0.5) * 7 * (i === 0 || i === N ? 0 : 1);
    const wob = Math.sin(flicker + i * 1.7) * 1.6;
    pts.push([lerp(ax, bx, t) + jx, lerp(ay, by, t) + jy + wob]);
  }

  // glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255,190,90,0.20)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,160,0.55)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#fffdf0';
  ctx.lineWidth = 1.7;
  ctx.stroke();
  // branch arcs
  ctx.strokeStyle = 'rgba(255,220,140,0.5)';
  ctx.lineWidth = 1;
  for (let i = 2; i < 7; i += 2) {
    const p = pts[i];
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(p[0] + (hash01(seed + i, 3) - 0.5) * 26, p[1] + (hash01(seed + i, 4) - 0.5) * 26);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBeam(ctx, hz, groundY, roofUnder, time, pal) {
  const x0 = hz.x;
  const x1 = hz.x + hz.span;
  const y = groundY - hz.h;
  const phase = hz.phase || 'dark';
  const live = phase === 'beam';
  const charge = phase === 'charge';

  const tower = (tx, flip) => {
    const base = groundY - roofUnder(tx);
    const top = Math.min(base, y + 4);
    const h = Math.max(8, base - top);
    ctx.fillStyle = '#8a5e33';
    roundRect(ctx, tx - 6, top, 12, h, 3);
    ctx.fill();
    ctx.strokeStyle = '#5e3d21';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#d9b266';
    ctx.fillRect(tx - 7, top + 2, 14, 3);
    ctx.fillRect(tx - 7, top + h * 0.5, 14, 2);
    // mirror disc
    ctx.save();
    ctx.translate(tx, top - 2);
    ctx.rotate(flip * 0.5);
    ctx.fillStyle = live ? '#fff4cc' : '#cfe6e2';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 6.5, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#e3c07a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
    // bracket
    ctx.strokeStyle = '#e3c07a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tx, top + 4);
    ctx.lineTo(tx, y);
    ctx.stroke();
  };

  tower(x0, -1);
  tower(x1, 1);

  if (phase === 'dark') {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#ffcf82';
    circle(ctx, x0, y, 2.4);
    circle(ctx, x1, y, 2.4);
    ctx.restore();
    return;
  }

  const pulse = charge ? 0.4 + 0.6 * Math.abs(Math.sin(time * 14)) : 1;
  const core = charge ? 1.1 : 3.2;
  const glow = charge ? 5 : 26;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = pulse;
  ctx.strokeStyle = charge ? 'rgba(255,240,190,0.5)' : 'rgba(255,190,110,0.35)';
  ctx.lineWidth = glow;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  ctx.stroke();
  ctx.strokeStyle = charge ? 'rgba(255,250,220,0.9)' : 'rgba(255,230,170,0.95)';
  ctx.lineWidth = core;
  ctx.stroke();
  ctx.strokeStyle = '#fffdf2';
  ctx.lineWidth = charge ? 0.8 : 1.8;
  ctx.stroke();
  if (live) {
    for (let i = 0; i < 10; i += 1) {
      const t = i / 10;
      const fx = lerp(x0, x1, t);
      const fy = y + Math.sin(time * 9 + i * 2.1) * 8;
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffe6a6';
      circle(ctx, fx, fy, 1.2);
    }
  }
  // charge glint in the middle
  if (charge) {
    const cx = (x0 + x1) / 2;
    ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(time * 20));
    ctx.fillStyle = '#fffbe8';
    circle(ctx, cx, y, 3 + pulse * 2);
  }
  ctx.restore();
}

export function drawRocket(ctx, hz, time) {
  ctx.save();
  ctx.translate(hz.x, hz.y);
  ctx.rotate(Math.sin(hz.t * 3.4) * 0.08);

  // smoke trail
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 1; i <= 7; i += 1) {
    const d = i * 13;
    ctx.fillStyle = i % 2 ? 'rgba(236,222,198,0.5)' : 'rgba(198,178,158,0.4)';
    circle(ctx, d, Math.sin(hz.t * 6 + i) * 3, 7 - i * 0.6);
  }
  ctx.restore();

  // body: a festival rocket pointing left
  ctx.fillStyle = '#b8482f';
  roundRect(ctx, -16, -5, 26, 10, 3);
  ctx.fill();
  ctx.fillStyle = '#e0d2b4';
  ctx.fillRect(-8, -5, 5, 10);
  ctx.fillStyle = '#e3b45c';
  ctx.beginPath();
  ctx.moveTo(-16, -5);
  ctx.lineTo(-25, 0);
  ctx.lineTo(-16, 5);
  ctx.closePath();
  ctx.fill();
  // fins
  ctx.fillStyle = '#7a3a24';
  ctx.beginPath();
  ctx.moveTo(6, -5);
  ctx.lineTo(13, -11);
  ctx.lineTo(11, -2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 5);
  ctx.lineTo(13, 11);
  ctx.lineTo(11, 2);
  ctx.closePath();
  ctx.fill();
  // fuse spark at the tail
  const fs = 2 + Math.abs(Math.sin(time * 22)) * 2;
  ctx.fillStyle = '#ffe28a';
  circle(ctx, 11, 0, fs);
  ctx.fillStyle = '#fff6cf';
  circle(ctx, 11, 0, fs * 0.45);
  ctx.restore();
}

export function drawWarningMarker(ctx, warnT, y) {
  const x = 868;
  const pulse = 0.45 + 0.55 * Math.abs(Math.sin(warnT * 12));
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#2a1a12';
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(24, 0);
  ctx.lineTo(0, 26);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  ctx.font = '700 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 6, 1);
  ctx.globalAlpha = pulse * 0.7;
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i += 1) {
    const off = 30 + i * 9 + Math.sin(warnT * 12 - i) * 3;
    ctx.beginPath();
    ctx.moveTo(off, -10);
    ctx.lineTo(off + 9, 0);
    ctx.lineTo(off, 10);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRoofProp(ctx, x, roofY, seed, pal, themeKey) {
  const pick = hash01(seed, 5);
  if (themeKey === 'souk' || (themeKey !== 'canyon' && pick > 0.55)) {
    if (pick > 0.82) {
      // water tank
      ctx.fillStyle = '#4b3a2c';
      ctx.fillRect(x - 9, roofY - 16, 18, 12);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(x - 10, roofY - 17, 20, 3);
      ctx.fillStyle = '#3a2c22';
      ctx.fillRect(x - 6, roofY - 4, 3, 5);
      ctx.fillRect(x + 3, roofY - 4, 3, 5);
    } else if (pick > 0.6) {
      // potted palm
      ctx.strokeStyle = '#6d4a2d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, roofY - 2);
      ctx.lineTo(x, roofY - 22);
      ctx.stroke();
      ctx.strokeStyle = '#3f6b4a';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i += 1) {
        const a = -1.8 + i * 0.7;
        ctx.beginPath();
        ctx.moveTo(x, roofY - 22);
        ctx.quadraticCurveTo(x + Math.cos(a) * 12, roofY - 28, x + Math.cos(a) * 17, roofY - 20);
        ctx.stroke();
      }
    } else if (pick > 0.42) {
      // hanging laundry line
      const w = 54;
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, roofY - 26);
      ctx.quadraticCurveTo(x, roofY - 19, x + w / 2, roofY - 26);
      ctx.stroke();
      const cols = [pal.cloth1, pal.cloth2, pal.cloth3];
      for (let i = 0; i < 3; i += 1) {
        const cx = x - w / 3 + i * (w / 3);
        ctx.fillStyle = cols[i % 3];
        ctx.fillRect(cx - 5, roofY - 24, 10, 11);
      }
    }
  } else if (pick > 0.7) {
    // canyon spire
    ctx.fillStyle = pal.wall3;
    ctx.beginPath();
    ctx.moveTo(x - 8, roofY);
    ctx.lineTo(x - 3, roofY - 26);
    ctx.lineTo(x + 2, roofY - 20);
    ctx.lineTo(x + 8, roofY);
    ctx.closePath();
    ctx.fill();
  } else if (pick > 0.45) {
    // dry shrub
    ctx.strokeStyle = '#7d5c3b';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x, roofY - 8);
      ctx.lineTo(x + (i - 1.5) * 7, roofY - 13 - (i % 2) * 4);
      ctx.stroke();
    }
  }
}

export function drawDome(ctx, x, roofY, r, pal) {
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.arc(x, roofY, r, Math.PI, TAU);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, roofY, r, Math.PI, TAU);
  ctx.stroke();
  ctx.fillStyle = pal.trim;
  ctx.fillRect(x - 1.5, roofY - r - 7, 3, 8);
  circle(ctx, x, roofY - r - 8, 2);
}

export function drawMinaret(ctx, x, roofY, pal) {
  const h = 120 + hash01(x, 1) * 60;
  ctx.fillStyle = pal.wall1;
  ctx.fillRect(x - 7, roofY - h, 14, h);
  ctx.fillStyle = pal.trim;
  ctx.fillRect(x - 10, roofY - h * 0.62, 20, 4);
  ctx.fillRect(x - 9, roofY - h - 2, 18, 4);
  ctx.fillStyle = pal.wall2;
  ctx.beginPath();
  ctx.moveTo(x - 8, roofY - h);
  ctx.lineTo(x, roofY - h - 16);
  ctx.lineTo(x + 8, roofY - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.accent;
  ctx.fillRect(x - 2, roofY - h * 0.45, 4, 10);
}

export function drawLantern(ctx, x, y, pal, time, seed) {
  const swing = Math.sin(time * 1.3 + seed) * 0.09;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(swing);
  ctx.strokeStyle = pal.wire;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(-3.4, 0, 6.8, 2);
  const g = ctx.createRadialGradient(0, 6, 1, 0, 6, 11);
  g.addColorStop(0, 'rgba(255,226,150,0.85)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g;
  circle(ctx, 0, 6, 11);
  ctx.fillStyle = pal.lantern;
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.lineTo(4, 2);
  ctx.lineTo(3, 11);
  ctx.lineTo(-3, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,30,0.6)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
}
