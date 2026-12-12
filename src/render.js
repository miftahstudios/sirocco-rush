// Canvas renderer: sky, parallax, rooftops and mesas, sky wires, hazards,
// dirhams, the courier and deterministic particles. Reads the run, never changes it.

import { fitCanvas } from '../shared/canvas.js';
import { TUNING } from '../data/tuning.js';
import { clamp, hash01, makeRng, mixHex, rgba, TAU } from '../shared/math.js';
import {
  paintFor,
  drawBeam,
  drawCoin,
  drawCourier,
  drawDome,
  drawLantern,
  drawRocket,
  drawRoofProp,
  drawSpark,
  drawWarningMarker,
} from './art.js';

const FIELD = TUNING.field;
const W = FIELD.viewW;
const H = FIELD.viewH;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function createRenderer(canvas, pack) {
  let ctx = null;
  let packPal = pack;
  const fx = {
    time: 0,
    particles: [],
    shake: 0,
    flash: 0,
    rng: makeRng(7),
  };

  function resize() {
    const fit = fitCanvas(canvas, W, H, 2);
    ctx = fit.ctx;
    return fit;
  }

  function resetRun() {
    fx.particles.length = 0;
    fx.shake = 0;
    fx.flash = 0;
    fx.rng = makeRng(7);
  }

  function burst(list, count, x, y, spread, speed, life, size, colors) {
    for (let i = 0; i < count; i += 1) {
      const a = fx.rng() * TAU;
      const sp = speed * (0.35 + fx.rng() * 0.9);
      list.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - spread,
        life: life * (0.6 + fx.rng() * 0.7),
        max: life,
        size: size * (0.5 + fx.rng()),
        color: colors[Math.floor(fx.rng() * colors.length) % colors.length],
        kind: 'spark',
        grav: 300,
      });
    }
  }

  function event(ev) {
    if (ev.type === 'coin') {
      burst(fx.particles, ev.value > 1 ? 10 : 5, ev.x, ev.y, 40, 90, 0.4, 2.2, ['#ffe6a1', '#f0c060', '#fff4c8']);
      fx.flash = Math.max(fx.flash, 0.05);
    } else if (ev.type === 'die') {
      fx.shake = 13;
      fx.flash = 0.7;
      burst(fx.particles, 26, ev.x, ev.y, 120, 260, 0.9, 3, ['#ffd27a', '#e7b74f', '#b8482f', '#efe2c6']);
      for (let i = 0; i < 12; i += 1) {
        const a = fx.rng() * TAU;
        fx.particles.push({
          x: ev.x + Math.cos(a) * 6,
          y: ev.y + Math.sin(a) * 6,
          vx: Math.cos(a) * 40,
          vy: -30 - fx.rng() * 60,
          life: 1.2 + fx.rng() * 0.7,
          max: 1.9,
          size: 5 + fx.rng() * 7,
          color: 'rgba(70,60,52,0.5)',
          kind: 'smoke',
          grav: -20,
        });
      }
    } else if (ev.type === 'scrape') {
      burst(fx.particles, 4, ev.x, ev.y - 4, 70, 120, 0.32, 1.6, ['#fff3c0', '#ffd27a', '#fffdf0']);
    } else if (ev.type === 'land') {
      burst(fx.particles, ev.hard ? 8 : 4, ev.x - 10, ev.y + 20, 30, 70, 0.45, 2.4, ['#d8b48a', '#e6c8a0', '#b8936c']);
    } else if (ev.type === 'launch') {
      fx.shake = Math.max(fx.shake, 4);
    } else if (ev.type === 'lift') {
      fx.flash = Math.max(fx.flash, 0.1);
    }
  }

  function updateParticles(dt) {
    const list = fx.particles;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'smoke') {
        p.vx *= 1 - dt * 0.8;
        p.size += dt * 14;
      }
    }
  }

  function drawSky(pal, cam, themeKey) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, pal.skyTop);
    sky.addColorStop(0.52, pal.skyMid);
    sky.addColorStop(1, pal.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // sun
    const sunX = 716;
    const sunY = 138;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 130);
    glow.addColorStop(0, rgba('#fff4cd', 0.66));
    glow.addColorStop(0.35, rgba('#ffe4a8', 0.22));
    glow.addColorStop(1, rgba('#ffe4a8', 0));
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
    ctx.fillStyle = rgba(pal.sun, 0.92);
    ctx.beginPath();
    ctx.arc(sunX, sunY, 27, 0, TAU);
    ctx.fill();

    // high cirrus
    ctx.strokeStyle = rgba(pal.cloth3, 0.22);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i += 1) {
      const y = 64 + i * 22 + hash01(i, 14) * 10;
      const x = ((i * 233 - cam * 0.02) % (W + 260)) - 80;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 90, y - 7, x + 190, y + 1);
      ctx.stroke();
    }

    // a few distant birds
    ctx.strokeStyle = rgba(pal.line, 0.4);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i += 1) {
      const bx = ((i * 291 - cam * 0.06 + fx.time * 7) % (W + 240)) - 120;
      const by = 190 + hash01(i, 17) * 120 + Math.sin(fx.time * 0.6 + i) * 4;
      const s = 3 + hash01(i, 18) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - s, by);
      ctx.quadraticCurveTo(bx - s * 0.4, by - s * 0.7, bx, by);
      ctx.quadraticCurveTo(bx + s * 0.4, by - s * 0.7, bx + s, by);
      ctx.stroke();
    }

    // thin clouds
    ctx.fillStyle = rgba(pal.cloth3, 0.16);
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 271 - cam * 0.03) % (W + 320)) - 120;
      const y = 110 + hash01(i, 8) * 120;
      const w = 90 + hash01(i, 9) * 130;
      ctx.beginPath();
      ctx.ellipse(x, y, w, 7 + hash01(i, 10) * 5, 0, 0, TAU);
      ctx.fill();
    }
  }

  function drawFar(cam, pal, themeKey) {
    const haze = ctx.createLinearGradient(0, 360, 0, H);
    haze.addColorStop(0, rgba(pal.haze, 0));
    haze.addColorStop(1, rgba(pal.haze, 0.42));
    ctx.fillStyle = haze;
    ctx.fillRect(0, 360, W, H - 360);

    if (themeKey === 'canyon') {
      for (let layer = 0; layer < 2; layer += 1) {
        const par = layer === 0 ? 0.06 : 0.13;
        const p = cam * par;
        const base = layer === 0 ? 420 : 448;
        const hMax = layer === 0 ? 150 : 96;
        ctx.fillStyle = layer === 0 ? rgba(pal.far, 0.72) : rgba(pal.mid, 0.9);
        const step = layer === 0 ? 200 : 150;
        const start = Math.floor(p / step) - 1;
        for (let i = start; i < start + W / step + 3; i += 1) {
          const x = i * step - p;
          const hh = hMax * (0.45 + hash01(i, layer + 2) * 0.8);
          const w = step * (0.72 + hash01(i, layer + 5) * 0.6);
          ctx.beginPath();
          ctx.moveTo(x, base);
          ctx.lineTo(x + w * 0.1, base - hh);
          ctx.lineTo(x + w * 0.52, base - hh * 0.96);
          ctx.lineTo(x + w * 0.6, base - hh * 0.72);
          ctx.lineTo(x + w, base - hh * 0.6);
          ctx.lineTo(x + w, base);
          ctx.closePath();
          ctx.fill();
          if (layer === 1) {
            ctx.fillStyle = rgba(pal.trim, 0.16);
            ctx.fillRect(x + w * 0.1, base - hh, w * 0.42, 3);
            ctx.fillStyle = rgba(pal.mid, 0.9);
          }
        }
      }
      return;
    }

    // far palms and towers behind the city row
    const palmP = cam * 0.05;
    ctx.strokeStyle = rgba(pal.near, 0.4);
    ctx.lineWidth = 2;
    for (let i = Math.floor(palmP / 230) - 1; i < Math.floor(palmP / 230) + W / 230 + 2; i += 1) {
      const px = i * 230 - palmP + hash01(i, 20) * 100;
      const ph = 40 + hash01(i, 21) * 50;
      ctx.beginPath();
      ctx.moveTo(px, 424);
      ctx.lineTo(px + 2, 424 - ph);
      ctx.stroke();
      for (let k = 0; k < 4; k += 1) {
        const a = -2.4 + k * 0.6;
        ctx.beginPath();
        ctx.moveTo(px + 2, 424 - ph);
        ctx.quadraticCurveTo(px + 2 + Math.cos(a) * 13, 424 - ph - 10, px + 2 + Math.cos(a) * 20, 424 - ph + 2);
        ctx.stroke();
      }
    }

    // distant souk skyline: blocks, domes, minarets, lamps
    const p = cam * 0.09;
    const base = 426;
    const step = 104;
    const start = Math.floor(p / step) - 1;
    for (let i = start; i < start + W / step + 3; i += 1) {
      const x = i * step - p;
      const hh = 34 + hash01(i, 3) * 84;
      const bw = step * (0.66 + hash01(i, 2) * 0.3);
      ctx.fillStyle = rgba(pal.far, 0.82);
      ctx.fillRect(x, base - hh, bw, hh);
      if (hash01(i, 4) > 0.42) {
        ctx.beginPath();
        ctx.arc(x + bw * 0.5, base - hh, bw * 0.34, Math.PI, TAU);
        ctx.fill();
      }
      if (hash01(i, 6) > 0.72) {
        const tx = x + bw * 0.16;
        const th = 54 + hash01(i, 7) * 46;
        ctx.fillRect(tx, base - hh - th, 7, th);
        ctx.fillRect(tx - 5, base - hh - th + 8, 17, 3);
        ctx.fillStyle = rgba(pal.far, 0.95);
        ctx.beginPath();
        ctx.arc(tx + 3.5, base - hh - th, 7, Math.PI, TAU);
        ctx.fill();
        ctx.fillRect(tx + 2.5, base - hh - th - 15, 2, 10);
      }
      ctx.fillStyle = rgba(pal.lantern, 0.55);
      for (let k = 0; k < 3; k += 1) {
        if (hash01(i * 7 + k, 11) > 0.55) {
          ctx.fillRect(x + 12 + k * 16, base - hh + 18 + hash01(i + k, 12) * 26, 2.2, 2.8);
        }
      }
    }
  }

  function roofBuilding(span, cam, pal, themeKey) {
    const x = span.x0 - cam;
    const w = span.x1 - span.x0;
    if (x > W + 40 || x + w < -40) return;
    const top = FIELD.groundY - span.h;
    const seed = Math.floor(span.x0 / 41) + span.h * 3;
    const isRock = themeKey === 'canyon' || span.theme === 'canyon';

    if (isRock) {
      const g = ctx.createLinearGradient(0, top, 0, H);
      g.addColorStop(0, mixHex(pal.wall1, pal.trim, 0.2));
      g.addColorStop(0.3, pal.wall2);
      g.addColorStop(1, pal.wall3);
      ctx.fillStyle = g;
      ctx.fillRect(x, top, w, H - top);
      ctx.strokeStyle = rgba(pal.shadow, 0.4);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 5; i += 1) {
        const yy = top + 20 + i * (28 + hash01(seed, i) * 20);
        if (yy > H) break;
        ctx.beginPath();
        ctx.moveTo(x, yy);
        for (let xx = 0; xx <= w; xx += 26) {
          ctx.lineTo(x + xx, yy + Math.sin((xx + seed * 13) * 0.03) * 3.5);
        }
        ctx.stroke();
        ctx.fillStyle = rgba(pal.trim, 0.07);
        ctx.fillRect(x, yy + 2, w, 3);
      }
      ctx.strokeStyle = rgba(pal.shadow, 0.55);
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        const cx = x + hash01(seed, i + 5) * w;
        ctx.beginPath();
        ctx.moveTo(cx, top + 6);
        ctx.lineTo(cx + 9, top + 46);
        ctx.lineTo(cx + 1, top + 88);
        ctx.stroke();
      }
      ctx.fillStyle = pal.trim;
      ctx.fillRect(x, top, w, 4);
      ctx.fillStyle = rgba(pal.shadow, 0.5);
      ctx.fillRect(x, top + 4, w, 4);
      // rubble at the rim
      ctx.fillStyle = pal.wall3;
      for (let i = 0; i < 4; i += 1) {
        const rx = x + hash01(seed, i + 20) * w;
        const rs = 4 + hash01(seed, i + 22) * 7;
        ctx.beginPath();
        ctx.moveTo(rx, top);
        ctx.lineTo(rx + rs, top);
        ctx.lineTo(rx + rs * 0.5, top - rs * 0.8);
        ctx.closePath();
        ctx.fill();
      }
      drawRoofProp(ctx, x + w * 0.22, top, seed, pal, 'canyon');
      drawRoofProp(ctx, x + w * 0.78, top, seed + 7, pal, 'canyon');
    } else {
      const g = ctx.createLinearGradient(0, top, 0, H);
      g.addColorStop(0, mixHex(pal.wall1, pal.trim, 0.1));
      g.addColorStop(0.35, pal.wall2);
      g.addColorStop(1, pal.wall3);
      ctx.fillStyle = g;
      ctx.fillRect(x, top, w, H - top);

      // plaster patches and stains
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = rgba(pal.trim, 0.05 + hash01(seed, i + 30) * 0.06);
        const sw = 30 + hash01(seed, i + 31) * 70;
        ctx.fillRect(x + hash01(seed, i + 32) * Math.max(1, w - sw), top + 16 + hash01(seed, i + 33) * 90, sw, 14);
      }

      // two rows of arched windows with shutters
      const cols = Math.max(1, Math.floor(w / 62));
      for (let row = 0; row < 2; row += 1) {
        const wy = top + 32 + row * 46;
        if (wy > H - 32) break;
        for (let i = 0; i < cols; i += 1) {
          if (hash01(seed + i + row * 9, 2) < 0.24) continue;
          const wx = x + 18 + i * (w / cols);
          const lit = hash01(seed + i + row * 9, 4) > 0.6;
          ctx.fillStyle = rgba(pal.shadow, 0.7);
          ctx.beginPath();
          ctx.moveTo(wx, wy + 26);
          ctx.lineTo(wx, wy + 7);
          ctx.quadraticCurveTo(wx + 9, wy - 6, wx + 18, wy + 7);
          ctx.lineTo(wx + 18, wy + 26);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = lit ? rgba(pal.lantern, 0.55) : rgba(pal.line, 0.55);
          ctx.fillRect(wx + 3, wy + 8, 12, 16);
          if (hash01(seed + i + row * 9, 8) > 0.55) {
            ctx.fillStyle = rgba(pal.accent, 0.75);
            ctx.fillRect(wx - 3, wy + 6, 3, 18);
            ctx.fillRect(wx + 18, wy + 6, 3, 18);
          }
          ctx.strokeStyle = rgba(pal.trim, 0.4);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(wx - 2, wy + 27);
          ctx.lineTo(wx + 20, wy + 27);
          ctx.stroke();
        }
      }

      // hanging rug
      if (hash01(seed, 40) > 0.5) {
        const rx = x + 24 + hash01(seed, 41) * Math.max(10, w - 80);
        const ry = top + 14;
        const rh = 38 + hash01(seed, 42) * 22;
        ctx.fillStyle = hash01(seed, 43) > 0.5 ? pal.cloth1 : pal.cloth2;
        ctx.fillRect(rx, ry, 24, rh);
        ctx.fillStyle = rgba(pal.cloth3, 0.75);
        ctx.fillRect(rx + 3, ry + 6, 18, 3);
        ctx.fillRect(rx + 3, ry + rh - 9, 18, 3);
        ctx.fillStyle = rgba(pal.shadow, 0.4);
        ctx.fillRect(rx, ry, 24, 3);
      }

      // striped shop awning just under the parapet
      if (w > 190 && hash01(seed, 6) > 0.3) {
        const aw = 84 + hash01(seed, 15) * 46;
        const ax = x + 16 + hash01(seed, 16) * Math.max(1, w - aw - 40);
        const ay = top + 12;
        ctx.fillStyle = pal.cloth1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + aw, ay);
        ctx.lineTo(ax + aw - 8, ay + 16);
        ctx.lineTo(ax + 8, ay + 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = pal.cloth3;
        for (let i = 0; i < Math.floor(aw / 16); i += 1) {
          ctx.fillRect(ax + 8 + i * 16, ay + 1, 7, 13);
        }
        ctx.fillStyle = rgba(pal.shadow, 0.35);
        for (let i = 0; i < Math.floor(aw / 16); i += 1) {
          ctx.beginPath();
          ctx.arc(ax + 12 + i * 16, ay + 16, 5, 0, Math.PI);
          ctx.fill();
        }
      }

      // crates by the roof edge
      if (hash01(seed, 50) > 0.55) {
        const bx = x + w * 0.66;
        for (let i = 0; i < 3; i += 1) {
          ctx.fillStyle = i % 2 ? '#8a5a32' : '#9c6a3d';
          ctx.fillRect(bx + i * 13, top - 12, 12, 12);
          ctx.strokeStyle = rgba(pal.line, 0.6);
          ctx.lineWidth = 1;
          ctx.strokeRect(bx + i * 13, top - 12, 12, 12);
        }
      }

      // parapet
      ctx.fillStyle = mixHex(pal.trim, '#ffffff', 0.15);
      ctx.fillRect(x, top, w, 7);
      ctx.fillStyle = rgba(pal.shadow, 0.45);
      ctx.fillRect(x, top + 7, w, 4);
      ctx.strokeStyle = rgba(pal.shadow, 0.16);
      ctx.lineWidth = 1;
      for (let yy = top + 24; yy < H; yy += 28) {
        ctx.beginPath();
        ctx.moveTo(x, yy);
        ctx.lineTo(x + w, yy);
        ctx.stroke();
      }

      if (w > 240 && hash01(seed, 8) > 0.55) {
        drawDome(ctx, x + w * 0.7, top, 26 + hash01(seed, 9) * 14, pal);
      }
      drawRoofProp(ctx, x + w * 0.18, top, seed, pal, span.theme);
      if (w > 300) drawRoofProp(ctx, x + w * 0.5, top, seed + 4, pal, span.theme);
    }
  }

  function drawWires(cam, pal, themeKey) {
    const y = FIELD.ceilingY;
    ctx.strokeStyle = rgba(pal.wire, 0.85);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, y - 4);
    ctx.quadraticCurveTo(W / 2, y + 4, W, y - 4);
    ctx.stroke();
    ctx.strokeStyle = rgba(pal.wire, 0.5);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, y - 10);
    ctx.quadraticCurveTo(W / 2, y - 2, W, y - 10);
    ctx.stroke();

    const spacing = 148;
    const start = Math.floor((cam - 100) / spacing) - 1;
    for (let i = start; i < start + W / spacing + 2; i += 1) {
      const wx = i * spacing + hash01(i, 3) * 36 - cam;
      drawLantern(ctx, wx, y + 2 + Math.sin((wx + 200) / W * Math.PI) * 4, pal, fx.time, i);
      if (themeKey !== 'canyon' && i % 3 === 0) {
        const cols = [pal.cloth1, pal.cloth2, pal.cloth3, pal.accent];
        for (let k = 0; k < 5; k += 1) {
          const bx = wx + 34 + k * 19;
          const by = y + 4 + Math.sin((bx + 140) / W * Math.PI) * 4 + 6;
          ctx.fillStyle = cols[(k + i) % cols.length];
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + 12, by);
          ctx.lineTo(bx + 6, by + 11);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  function drawDust(cam, pal) {
    for (let i = 0; i < 34; i += 1) {
      const speed = 0.2 + hash01(i, 31) * 0.45;
      let x = (i * 151 - cam * speed) % (W + 80);
      if (x < 0) x += W + 80;
      x -= 40;
      const y = 110 + hash01(i, 32) * 330 + Math.sin(fx.time * 0.7 + i) * 7;
      const s = 0.8 + hash01(i, 33) * 1.7;
      ctx.globalAlpha = 0.15 + hash01(i, 34) * 0.22;
      ctx.fillStyle = pal.cloth3;
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
  }

  function drawWorld(run, cam, pal, themeKey) {
    const spans = run.stream.spansIn(cam - 140, cam + W + 140);
    for (const span of spans) roofBuilding(span, cam, pal, span.theme || themeKey);

    // coins
    for (const c of run.stream.coinsIn(cam - 30, cam + W + 60)) {
      if (c.taken) continue;
      drawCoin(ctx, c.x - cam, FIELD.groundY - c.h, fx.time, c.value);
    }

    // hazards (world x -> screen x)
    for (const hz of run.stream.hazardsIn(cam - 420, cam + W + 280)) {
      const onScreen = { ...hz, x: hz.x - cam };
      // the run's own clock, so a spinning gate is drawn exactly where it hits
      if (hz.kind === 'spark') drawSpark(ctx, onScreen, FIELD.groundY, run.state.time, pal);
      else if (hz.kind === 'beam') {
        drawBeam(
          ctx,
          onScreen,
          FIELD.groundY,
          (sx) => run.stream.roofUnder(sx + cam),
          fx.time,
          pal
        );
      } else if (hz.kind === 'rocket' && hz.phase === 'fly') {
        drawRocket(ctx, onScreen, fx.time);
      }
    }
  }

  function drawCourierAndFx(run, cam, pal) {
    const s = run.state;
    const screenX = s.x - cam;
    const roofH = run.stream.roofAt(s.x);
    const floor = FIELD.groundY - roofH;

    // shadow
    const air = clamp((floor - (s.y + 13)) / 240, 0, 1);
    ctx.fillStyle = rgba('#3a2518', 0.24 * (1 - air * 0.7));
    ctx.beginPath();
    ctx.ellipse(screenX - 2, floor + 1, 17 - air * 7, 4.6 - air * 2, 0, 0, TAU);
    ctx.fill();

    if (s.scrape > 0.05) {
      ctx.save();
      ctx.globalAlpha = s.scrape * 0.8;
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#ffe6a0';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const a = fx.time * 20 + i;
        ctx.beginPath();
        ctx.moveTo(screenX - 20 + i * 9, FIELD.ceilingY + 4);
        ctx.lineTo(screenX - 26 + i * 9 + Math.sin(a) * 5, FIELD.ceilingY + 12 + Math.cos(a) * 5);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawCourier(
      ctx,
      {
        screenX,
        screenY: s.y,
        pitch: s.pitch,
        running: s.running,
        crashed: s.crashed,
        crashT: s.crashT,
        x: s.x,
      },
      { ...pal, ...packPal },
      fx.time
    );
  }

  function drawParticles(cam, additive) {
    ctx.save();
    if (additive) ctx.globalCompositeOperation = 'lighter';
    for (const p of fx.particles) {
      if ((p.kind === 'spark') !== additive) continue;
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = additive ? a : a * 0.8;
      ctx.fillStyle = p.color;
      if (p.kind === 'smoke') {
        ctx.beginPath();
        ctx.arc(p.x - cam, p.y, p.size, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillRect(p.x - cam - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
    }
    ctx.restore();
  }

  function drawSpeedLines(run, cam) {
    const speed = run.state.speed;
    const k = clamp((speed - 250) / 190, 0, 1);
    if (k <= 0) return;
    ctx.save();
    ctx.strokeStyle = rgba('#fff4d8', 0.25 * k);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i += 1) {
      const t = (fx.time * (0.6 + k) + i * 0.37) % 1;
      const y = 90 + ((i * 71 + 40) % 330);
      const x = W - t * W;
      const len = 40 + k * 70;
      ctx.globalAlpha = 0.25 * k * (0.4 + t);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y + 1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(run, dt) {
    fx.time += dt;
    updateParticles(dt);
    fx.shake = Math.max(0, fx.shake - dt * 26);
    fx.flash = Math.max(0, fx.flash - dt * 1.8);

    const cam = run.state.x - FIELD.courierX;
    const themeInfo = run.stream.themeAt(cam + W * 0.55);
    const pal = paintFor(themeInfo);
    const themeKey = themeInfo.key;

    if (calm.matches) {
      fx.shake = 0;
      fx.flash = 0;
    }
    const shakeX = fx.shake ? (hash01(Math.floor(fx.time * 90), 1) - 0.5) * fx.shake : 0;
    const shakeY = fx.shake ? (hash01(Math.floor(fx.time * 90), 2) - 0.5) * fx.shake : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawSky(pal, cam, themeKey);
    drawFar(cam, pal, themeKey);
    drawDust(cam, pal);
    drawWorld(run, cam, pal, themeKey);
    drawCourierAndFx(run, cam, pal);
    drawWires(cam, pal, themeKey);
    drawParticles(cam, false);
    drawParticles(cam, true);

    // rocket warning at the right edge
    for (const hz of run.stream.hazardsIn(cam - 40, cam + W + 1200)) {
      if (hz.kind === 'rocket' && hz.phase === 'warn') {
        drawWarningMarker(ctx, hz.t, FIELD.groundY - hz.h); // at the height the rocket will fly
      }
    }

    drawSpeedLines(run, cam);
    ctx.restore();

    // soft top scrim keeps the HUD readable over bright sky
    const scrim = ctx.createLinearGradient(0, 0, 0, 138);
    scrim.addColorStop(0, 'rgba(34,21,13,0.32)');
    scrim.addColorStop(1, 'rgba(34,21,13,0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, 138);

    // flash and vignette
    if (fx.flash > 0) {
      ctx.fillStyle = rgba('#fff3cf', Math.min(0.55, fx.flash));
      ctx.fillRect(0, 0, W, H);
    }
    const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.95);
    vig.addColorStop(0, 'rgba(30,18,10,0)');
    vig.addColorStop(1, 'rgba(30,18,10,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  return {
    resize,
    draw,
    resetRun,
    event,
    fx,
    setPack(pal) {
      packPal = pal;
    },
  };
}
