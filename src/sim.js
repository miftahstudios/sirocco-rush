// The flight simulation. Pure functions and plain data: no DOM, no canvas, no audio.
// Same inputs and same data always give the same distance, coins and result.

import { clamp, damp } from '../shared/math.js';
import { createCourseStream, sparkAngle } from './course.js';

export function speedAt(tuning, meters) {
  let px = tuning.speed.steps[0].pxPerSec;
  for (const step of tuning.speed.steps) {
    if (meters >= step.atMeters) px = step.pxPerSec;
  }
  return Math.min(px, tuning.speed.cap);
}

function pointSegmentDist(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const len2 = vx * vx + vy * vy;
  let t = len2 > 0 ? (wx * vx + wy * vy) / len2 : 0;
  t = clamp(t, 0, 1);
  const dx = px - (ax + vx * t);
  const dy = py - (ay + vy * t);
  return Math.hypot(dx, dy);
}

export function createRun({ tuning, course, segments, field = tuning.field }) {
  const P = tuning.physics;
  const fieldIn = {
    viewW: field.viewW,
    viewH: field.viewH,
    groundY: field.groundY,
    ceilingY: field.ceilingY,
    courierX: field.courierX,
  };

  const stream = createCourseStream({ course, segments, tuning });
  stream.ensure(fieldIn.viewW * 2);

  const state = {
    id: 0,
    time: 0,
    x: 0,
    distance: 0,
    speed: speedAt(tuning, 0),
    y: fieldIn.groundY - P.radius,
    vy: 0,
    pitch: 0.06,
    running: true,
    alive: true,
    crashed: false,
    finished: false,
    crashT: 0,
    crashX: 0,
    crashVx: 0,
    hitKind: '',
    liftOff: false,
    thrust: false,
    scrape: 0,
    dirhams: 0,
    coins: 0,
    coinCount: 0,
    stats: {
      sparkPasses: 0,
      beamCrossings: 0,
      dodges: 0,
    },
  };

  const events = [];
  const playerR = P.radius;

  function emit(type, extra) {
    events.push({ type, ...extra });
  }

  function die(kind) {
    if (!state.alive) return;
    state.alive = false;
    state.crashed = true;
    state.crashT = 0;
    state.hitKind = kind;
    state.vy = Math.max(state.vy, 40) - 150;
    state.crashVx = state.speed * 0.34;
    emit('die', { kind, x: state.x, y: state.y });
  }

  function roofHeightAt(x) {
    return stream.roofAt(x);
  }

  function updateRockets(dt) {
    const far = state.x + fieldIn.viewW - fieldIn.courierX + 140;
    for (const hz of stream.hazardsIn(state.x - 300, state.x + tuning.hazards.rocketLead + 200)) {
      if (hz.kind !== 'rocket') continue;
      if (hz.phase === 'idle') {
        if (state.x >= hz.triggerX - tuning.hazards.rocketLead) {
          hz.phase = 'warn';
          hz.t = 0;
          emit('warn', { h: hz.h });
        }
        continue;
      }
      if (hz.phase === 'warn') {
        hz.t += dt;
        if (hz.t >= hz.warn) {
          hz.phase = 'fly';
          hz.t = 0;
          hz.x = far;
          hz.y = fieldIn.groundY - hz.h;
          emit('launch', { x: hz.x, y: hz.y });
        }
        continue;
      }
      if (hz.phase === 'fly') {
        hz.t += dt;
        hz.x -= hz.speed * dt;
        hz.y = fieldIn.groundY - hz.h + (hz.sway ? Math.sin(hz.t * 3.4) * hz.sway : 0);
        if (hz.x < state.x - 340) {
          hz.phase = 'done';
          continue;
        }
        if (!hz.counted && hz.x < state.x - 46) {
          hz.counted = true;
          state.stats.dodges += 1;
        }
        if (state.alive) {
          const hit = tuning.hazards.rocketRadius + playerR;
          const dx = hz.x - state.x;
          const dy = hz.y - state.y;
          if (dx * dx + dy * dy < hit * hit) die('rocket');
        }
      }
    }
  }

  function updateHazards(dt) {
    const list = stream.hazardsIn(state.x - 520, state.x + 800);
    for (const hz of list) {
      if (hz.kind === 'spark') {
        const ang = sparkAngle(hz, state.time);
        const half = hz.len / 2;
        const cy = fieldIn.groundY - hz.h;
        const ax = hz.x - Math.cos(ang) * half;
        const ay = cy - Math.sin(ang) * half;
        const bx = hz.x + Math.cos(ang) * half;
        const by = cy + Math.sin(ang) * half;
        if (state.alive) {
          const reach = playerR + hz.thickness / 2 + tuning.hazards.sparkPad;
          if (pointSegmentDist(state.x, state.y, ax, ay, bx, by) < reach) die('spark');
        }
        if (!hz.passed && state.x > hz.x + half + 20) {
          hz.passed = true;
          state.stats.sparkPasses += 1;
        }
      } else if (hz.kind === 'beam') {
        const c = hz.cycle;
        const t = (state.time + c.offset) % c.period;
        let phase = 'dark';
        if (t < c.charge) phase = 'charge';
        else if (t < c.charge + c.beam) phase = 'beam';
        if (phase !== hz.phase) {
          if (phase === 'charge') emit('beamCharge', { x: hz.x + hz.span / 2 });
          else if (phase === 'beam') emit('beamFire', { x: hz.x + hz.span / 2 });
          hz.phase = phase;
        }
        hz.phaseT = t;
        if (phase === 'beam' && state.alive) {
          const by = fieldIn.groundY - hz.h;
          const half = tuning.hazards.beamHalfThickness;
          if (
            state.x > hz.x - playerR &&
            state.x < hz.x + hz.span + playerR &&
            Math.abs(state.y - by) < half + playerR
          ) {
            die('beam');
          }
        }
        if (!hz.crossed && state.x > hz.x + hz.span + 20) {
          hz.crossed = true;
          state.stats.beamCrossings += 1;
        }
      }
    }
    updateRockets(dt);
  }

  function collectCoins() {
    const list = stream.coinsIn(state.x - 60, state.x + 100);
    const reach = tuning.coins.pickupRadius;
    for (const coin of list) {
      if (coin.taken) continue;
      const cy = fieldIn.groundY - coin.h;
      const dx = coin.x - state.x;
      const dy = cy - state.y;
      if (dx * dx + dy * dy < reach * reach) {
        coin.taken = true;
        state.coins += 1;
        state.coinCount += 1;
        state.dirhams += coin.value;
        emit('coin', { x: coin.x, y: cy, value: coin.value });
      }
    }
  }

  function updateCrash(dt) {
    state.crashT += dt;
    state.crashVx = damp(state.crashVx, 0, 1.4, dt);
    state.x += state.crashVx * dt;
    state.vy = Math.min(state.vy + P.gravity * 1.15 * dt, 620);
    state.y += state.vy * dt;
    const floor = fieldIn.groundY - roofHeightAt(state.x) - playerR;
    if (state.y > floor) {
      state.y = floor;
      if (state.vy > 120) emit('land', { y: state.y, hard: true });
      state.vy = 0;
      state.crashVx = damp(state.crashVx, 0, 5, dt);
    }
    if (state.crashT >= tuning.crash.duration) {
      state.finished = true;
      emit('finished');
    }
  }

  function step(dt, held) {
    if (state.finished) return;
    if (state.crashed) {
      updateCrash(dt);
      return;
    }

    state.time += dt;
    state.thrust = !!held;

    const speed = speedAt(tuning, state.distance);
    state.speed = speed;
    const dx = speed * dt;
    state.x += dx;
    state.distance += dx / tuning.speed.pxPerMeter;
    stream.ensure(state.x + tuning.course.lookahead);

    if (held) {
      state.vy = Math.max(state.vy - P.thrust * dt, -P.climbMax);
      if (!state.liftOff && state.vy < -30) {
        state.liftOff = true;
        emit('lift');
      }
    } else {
      state.vy = Math.min(state.vy + P.gravity * dt, P.sinkMax);
    }

    state.y += state.vy * dt;

    const roof = roofHeightAt(state.x);
    const floor = fieldIn.groundY - roof - playerR;
    if (state.y > floor) {
      if (state.vy > 240) emit('land', { y: floor, hard: true });
      else if (state.vy > 40) emit('land', { y: floor, hard: false });
      state.y = floor;
      state.vy = 0;
      state.running = true;
    } else {
      state.running = false;
    }

    const ceil = fieldIn.ceilingY + playerR;
    if (state.y < ceil) {
      state.y = ceil;
      if (state.vy < -20) emit('scrape', { x: state.x, y: ceil });
      if (state.vy < 0) state.vy = 0;
      state.scrape = 1;
    } else {
      state.scrape = Math.max(0, state.scrape - dt * 2.6);
    }

    const targetPitch = state.running ? 0.06 : state.vy < -6 ? P.pitchUp : P.pitchDown;
    state.pitch = damp(state.pitch, targetPitch, P.pitchRate, dt);

    collectCoins();
    updateHazards(dt);

    if (state.alive) {
      emit('tick', {});
    }
  }

  function summary() {
    return {
      distance: Math.floor(state.distance),
      dirhams: state.dirhams,
      coins: state.coinCount,
      hitKind: state.hitKind,
      finished: state.finished,
      stats: { ...state.stats },
    };
  }

  return {
    state,
    stream,
    field: fieldIn,
    events,
    step,
    summary,
    drainEvents() {
      const out = events.slice();
      events.length = 0;
      return out;
    },
  };
}
