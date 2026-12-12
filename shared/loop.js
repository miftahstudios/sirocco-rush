// Fixed-step game loop. A fixed step keeps every run identical on any refresh rate.

export function createLoop({ onStep, onFrame, step = 1 / 60, maxSteps = 5 }) {
  let raf = 0;
  let last = 0;
  let acc = 0;
  let running = false;

  const frame = (now) => {
    if (!running) return;
    if (!last) last = now;
    let delta = (now - last) / 1000;
    last = now;
    if (delta > 0.25) delta = 0.25; // tab switch guard
    acc += delta;
    let steps = 0;
    while (acc >= step && steps < maxSteps) {
      onStep(step);
      acc -= step;
      steps += 1;
    }
    if (steps === maxSteps) acc = 0; // do not build a debt
    if (onFrame) onFrame(delta);
    raf = requestAnimationFrame(frame);
  };

  return {
    start() {
      if (running) return;
      running = true;
      last = 0;
      acc = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    get running() {
      return running;
    },
  };
}
