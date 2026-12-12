// Builds the fixed course as a stream of authored segment instances.
// The only inputs are the data files and the travelled x, so the stream is repeatable.

import { TAU, clamp } from '../shared/math.js';

function coinOffsets(c) {
  const n = Math.max(1, c.n || 6);
  const gap = c.gap || 44;
  const amp = c.amp || 40;
  const out = [];
  if (c.pattern === 'ring') {
    const r = c.r || 32;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU - Math.PI / 2;
      out.push({ dx: Math.cos(a) * r, dy: Math.sin(a) * r });
    }
    return out;
  }
  for (let i = 0; i < n; i += 1) {
    const t = n === 1 ? 0 : i / (n - 1);
    let dy = 0;
    if (c.pattern === 'arc') dy = -Math.sin(t * Math.PI) * amp;
    else if (c.pattern === 'wave') dy = Math.sin(i * 0.9) * amp;
    else if (c.pattern === 'rise') dy = t * amp;
    else if (c.pattern === 'fall') dy = -t * amp;
    out.push({ dx: i * gap, dy });
  }
  return out;
}

function sparkAngle(h, time) {
  return ((h.angle || 0) + (h.spin || 0) * time) * (Math.PI / 180);
}

export function createCourseStream({ course, segments, tuning }) {
  const byId = new Map(segments.map((s) => [s.id, s]));
  const instances = [];
  let nextStartX = 0;
  let slot = 0;
  let loop = 0;

  function segmentIdFor(slotIndex, loopIndex) {
    let id = course.sequence[slotIndex];
    for (const rule of course.loopOverrides || []) {
      if (loopIndex >= rule.minLoop && rule.slots[slotIndex]) id = rule.slots[slotIndex];
    }
    return id;
  }

  function makeHazard(h, startX) {
    if (h.type === 'spark') {
      return {
        kind: 'spark',
        x: startX + h.at,
        h: h.y,
        len: h.len,
        angle: h.angle || 0,
        spin: h.spin || 0,
        thickness: h.thickness || tuning.hazards.sparkThickness,
        passed: false,
      };
    }
    if (h.type === 'sunbeam') {
      return {
        kind: 'beam',
        x: startX + h.at,
        h: h.y,
        span: h.span || 340,
        cycle: { ...h.cycle },
        crossed: false,
        phase: 'dark',
      };
    }
    return {
      kind: 'rocket',
      triggerX: startX + h.at,
      h: h.y,
      warn: h.warn == null ? tuning.hazards.rocketWarn : h.warn,
      speed: h.speed || tuning.hazards.rocketSpeed,
      sway: h.sway || 0,
      phase: 'idle',
      t: 0,
      x: 0,
      y: 0,
      counted: false,
    };
  }

  function build(def, startX, slotIndex, loopIndex) {
    const inst = {
      id: def.id,
      theme: def.theme,
      tier: def.tier,
      startX,
      endX: startX + def.length,
      slot: slotIndex,
      loop: loopIndex,
      def,
      roofs: (def.roofs || []).map((r) => ({ x0: startX + r.at, x1: startX + r.at + r.w, h: r.h })),
      coins: [],
      hazards: [],
    };
    for (const pattern of def.coins || []) {
      const value = pattern.value || tuning.scoring.coinDirhams;
      for (const o of coinOffsets(pattern)) {
        inst.coins.push({
          x: startX + pattern.at + o.dx,
          h: clamp(pattern.y + o.dy, 24, 336),
          value,
          taken: false,
          phase: (startX + pattern.at + o.dx) * 0.013,
        });
      }
    }
    for (const hz of def.hazards || []) inst.hazards.push(makeHazard(hz, startX));
    instances.push(inst);
    nextStartX = inst.endX;
    return inst;
  }

  function ensure(untilX) {
    let guard = 0;
    while (nextStartX < untilX && guard < 200) {
      const def = byId.get(segmentIdFor(slot, loop));
      build(def, nextStartX, slot, loop);
      slot += 1;
      if (slot >= course.sequence.length) {
        slot = 0;
        loop += 1;
      }
      guard += 1;
    }
  }

  function instanceAt(x) {
    ensure(x + tuning.course.lookahead);
    for (let i = instances.length - 1; i >= 0; i -= 1) {
      const inst = instances[i];
      if (x >= inst.startX && x < inst.endX) return inst;
    }
    return instances.length ? instances[instances.length - 1] : null;
  }

  function roofAt(x) {
    const inst = instanceAt(x);
    if (!inst) return 0;
    for (const r of inst.roofs) {
      if (x >= r.x0 && x < r.x1) return r.h;
    }
    return 0;
  }

  function roofUnder(x) {
    // Roof height at any x, after making sure the segment exists.
    ensure(x + 10);
    for (let i = instances.length - 1; i >= 0; i -= 1) {
      const inst = instances[i];
      if (x >= inst.startX && x < inst.endX) {
        for (const r of inst.roofs) if (x >= r.x0 && x < r.x1) return r.h;
        return 0;
      }
    }
    return 0;
  }

  function themeAt(x) {
    const inst = instanceAt(x);
    if (!inst) return { from: 'souk', to: 'souk', t: 0, key: 'souk' };
    const idx = instances.indexOf(inst);
    const prev = idx > 0 ? instances[idx - 1] : null;
    if (prev && x - inst.startX < tuning.course.themeBlend) {
      return {
        from: prev.theme,
        to: inst.theme,
        t: clamp((x - inst.startX) / tuning.course.themeBlend, 0, 1),
        key: inst.theme,
      };
    }
    return { from: inst.theme, to: inst.theme, t: 0, key: inst.theme };
  }

  function spansIn(x0, x1) {
    ensure(x1 + 40);
    const out = [];
    for (const inst of instances) {
      if (inst.endX < x0) continue;
      if (inst.startX > x1) break;
      for (const r of inst.roofs) {
        if (r.x1 < x0 || r.x0 > x1) continue;
        out.push({ ...r, theme: inst.theme, tier: inst.tier, segId: inst.id });
      }
    }
    return out;
  }

  function coinsIn(x0, x1) {
    ensure(x1 + 40);
    const out = [];
    for (const inst of instances) {
      if (inst.endX < x0) continue;
      if (inst.startX > x1) break;
      for (const c of inst.coins) if (c.x >= x0 && c.x <= x1) out.push(c);
    }
    return out;
  }

  function hazardsIn(x0, x1) {
    ensure(x1 + 40);
    const out = [];
    for (const inst of instances) {
      if (inst.endX < x0) continue;
      if (inst.startX > x1) break;
      for (const h of inst.hazards) {
        const hx = h.kind === 'rocket' ? h.triggerX : h.x;
        if (hx >= x0 && hx <= x1) out.push(h);
      }
    }
    return out;
  }

  function rockets() {
    const out = [];
    for (const inst of instances) for (const h of inst.hazards) if (h.kind === 'rocket') out.push(h);
    return out;
  }

  return {
    instances,
    ensure,
    roofAt,
    roofUnder,
    themeAt,
    spansIn,
    coinsIn,
    hazardsIn,
    rockets,
    get endX() {
      return nextStartX;
    },
  };
}

export { coinOffsets, sparkAngle };
