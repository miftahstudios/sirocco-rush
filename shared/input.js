// One hold input for a one-button game: pointer, touch, Space, ArrowUp or W.
// The game reads `held` once per fixed step, so a tap and a long press both work.

const HOLD_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);

export function bindHoldInput({ onFirstHold, isUiTarget } = {}) {
  let held = false;
  let fired = false;

  const ignored = (target) => {
    if (!target || !target.closest) return false;
    if (isUiTarget) return isUiTarget(target);
    return !!target.closest('[data-ui]');
  };

  const press = () => {
    if (held) return;
    held = true;
    if (!fired) {
      fired = true;
      if (onFirstHold) onFirstHold();
    }
  };
  const release = () => {
    held = false;
  };

  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button > 0) return;
    if (ignored(e.target)) return;
    if (e.cancelable) e.preventDefault();
    press();
  };
  const onPointerUp = () => release();

  const onKeyDown = (e) => {
    if (!HOLD_KEYS.has(e.code) || e.repeat) return;
    if (ignored(e.target)) return;
    e.preventDefault();
    press();
  };
  const onKeyUp = (e) => {
    if (!HOLD_KEYS.has(e.code)) return;
    release();
  };

  const win = globalThis;
  win.addEventListener('pointerdown', onPointerDown, { passive: false });
  win.addEventListener('pointerup', onPointerUp);
  win.addEventListener('pointercancel', onPointerUp);
  win.addEventListener('blur', release);
  win.addEventListener('keydown', onKeyDown);
  win.addEventListener('keyup', onKeyUp);
  win.addEventListener('contextmenu', (e) => {
    if (!ignored(e.target)) e.preventDefault();
  });

  return {
    get held() {
      return held;
    },
    reset() {
      held = false;
      fired = false;
    },
    dispose() {
      win.removeEventListener('pointerdown', onPointerDown);
      win.removeEventListener('pointerup', onPointerUp);
      win.removeEventListener('pointercancel', onPointerUp);
      win.removeEventListener('keydown', onKeyDown);
      win.removeEventListener('keyup', onKeyUp);
    },
  };
}
