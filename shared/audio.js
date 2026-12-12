// Tiny synth. No audio files and no Math.random: every sound is built from
// oscillators and a seeded noise buffer, so replays sound the same.

import { makeRng } from './math.js';

export function createAudio() {
  let ctx = null;
  let master = null;
  let windGain = null;
  let windFilter = null;
  let noiseBuffer = null;
  let muted = false;
  let unlocked = false;

  function buildNoise() {
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    const rng = makeRng(1337);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      last = last * 0.72 + (rng() * 2 - 1) * 0.28;
      data[i] = last;
    }
    return buf;
  }

  function ensure() {
    if (ctx) return true;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ctx.destination);
      noiseBuffer = buildNoise();

      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 500;
      windFilter.Q.value = 0.7;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      src.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      src.start();
      return true;
    } catch (err) {
      ctx = null;
      return false;
    }
  }

  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    unlocked = true;
  }

  function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0, attack = 0.005 } = {}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noise(dur, { gain = 0.1, freq = 900, q = 1.2, type = 'bandpass', delay = 0, slide = 0 } = {}) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    if (slide) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  const sounds = {
    coin() {
      tone(1180, 0.07, { type: 'triangle', gain: 0.09 });
      tone(1760, 0.11, { type: 'triangle', gain: 0.07, delay: 0.055 });
    },
    medal() {
      tone(880, 0.09, { type: 'triangle', gain: 0.09 });
      tone(1320, 0.1, { type: 'triangle', gain: 0.08, delay: 0.07 });
      tone(1760, 0.16, { type: 'sine', gain: 0.08, delay: 0.14 });
    },
    lift() {
      noise(0.5, { gain: 0.07, freq: 500, slide: 1400, q: 0.8 });
      tone(240, 0.35, { type: 'sawtooth', gain: 0.03, slide: 260 });
    },
    land() {
      tone(92, 0.12, { type: 'sine', gain: 0.09, slide: -30 });
      noise(0.08, { gain: 0.04, freq: 500 });
    },
    scrape() {
      noise(0.12, { gain: 0.05, freq: 3200, q: 2 });
    },
    warn() {
      noise(0.45, { gain: 0.06, freq: 1500, q: 3 });
      tone(760, 0.07, { type: 'square', gain: 0.035, delay: 0.16 });
      tone(760, 0.07, { type: 'square', gain: 0.035, delay: 0.3 });
    },
    launch() {
      noise(0.5, { gain: 0.09, freq: 900, slide: -500, q: 0.7 });
      tone(420, 0.3, { type: 'sawtooth', gain: 0.04, slide: -260 });
    },
    charge() {
      tone(420, 0.5, { type: 'sine', gain: 0.03, slide: 520 });
      noise(0.5, { gain: 0.03, freq: 2400, q: 4 });
    },
    beam() {
      noise(0.18, { gain: 0.07, freq: 1100, q: 1.5 });
      tone(130, 0.16, { type: 'sawtooth', gain: 0.05 });
    },
    die() {
      noise(0.6, { gain: 0.14, freq: 700, slide: -480, q: 0.6 });
      tone(180, 0.5, { type: 'sawtooth', gain: 0.06, slide: -130 });
      tone(70, 0.7, { type: 'sine', gain: 0.1, slide: -30 });
    },
    mission() {
      tone(660, 0.09, { type: 'triangle', gain: 0.08 });
      tone(880, 0.09, { type: 'triangle', gain: 0.08, delay: 0.09 });
      tone(1320, 0.18, { type: 'triangle', gain: 0.08, delay: 0.18 });
    },
    buy() {
      tone(520, 0.07, { type: 'triangle', gain: 0.07 });
      tone(1040, 0.14, { type: 'triangle', gain: 0.06, delay: 0.06 });
    },
    ui() {
      tone(560, 0.05, { type: 'sine', gain: 0.04 });
    },
  };

  return {
    unlock,
    get muted() {
      return muted;
    },
    setMuted(value) {
      muted = !!value;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.03);
    },
    play(name) {
      if (!unlocked || muted) return;
      const fn = sounds[name];
      if (fn) {
        try {
          fn();
        } catch (err) {
          /* audio is never allowed to break a run */
        }
      }
    },
    // Wind bed: speed 0..1, thrust 0..1.
    setWind(speed, thrust) {
      if (!ctx || !unlocked || !windGain) return;
      try {
        const now = ctx.currentTime;
        windGain.gain.setTargetAtTime(muted ? 0 : 0.012 + speed * 0.055, now, 0.15);
        windFilter.frequency.setTargetAtTime(320 + speed * 900 + thrust * 400, now, 0.2);
      } catch (err) {
        /* ignore */
      }
    },
  };
}
