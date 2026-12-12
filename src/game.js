// Game controller: one fixed-step run, the title attract flight, saves and sound.

import { TUNING } from '../data/tuning.js';
import { SEGMENTS } from '../data/segments.js';
import { COURSE } from '../data/course.js';
import { ITEMS, ITEM_BY_ID } from '../data/items.js';
import { createRun } from './sim.js';
import { createRenderer } from './render.js';
import { createHud } from './hud.js';
import {
  buyItem,
  commitRun,
  loadSave,
  nextMissions,
  persistSave,
  rankInfo,
  selectItem,
  toggleMuted,
} from './save.js';
import { makeScriptedLog } from './selftest.js';
import { bindHoldInput } from '../shared/input.js';
import { createLoop } from '../shared/loop.js';
import { createAudio } from '../shared/audio.js';

const SCRIPT = makeScriptedLog(60 * 60);

export function startGame(canvas) {
  let save = loadSave();
  const audio = createAudio();
  audio.setMuted(save.muted);

  const selectedPal = () => (ITEM_BY_ID.get(save.selected) || ITEMS[0]).pal;
  const renderer = createRenderer(canvas, selectedPal());
  const hud = createHud({ onAction });

  const input = bindHoldInput({
    onFirstHold: () => audio.unlock(),
  });

  let mode = 'title'; // title | run | paused | results | shop
  let shopReturn = 'title';
  let run = null;
  let committed = false;
  let scriptIndex = 0;
  let attractWait = 0;

  renderer.resize();
  hud.setSound(save.muted);

  function newAttract() {
    scriptIndex = 0;
    attractWait = 0;
    renderer.resetRun();
    return createRun({
      tuning: TUNING,
      course: COURSE,
      segments: SEGMENTS,
      field: TUNING.field,
    });
  }

  function newRun() {
    committed = false;
    renderer.resetRun();
    return createRun({
      tuning: TUNING,
      course: COURSE,
      segments: SEGMENTS,
      field: TUNING.field,
    });
  }

  function refreshTitle() {
    hud.updateTitle(save, rankInfo(save), nextMissions(save, 3));
    hud.setSound(save.muted);
  }

  function flushEvents(target) {
    for (const ev of target.drainEvents()) {
      renderer.event(ev);
      if (target !== run || mode !== 'run') continue;
      if (ev.type === 'coin') audio.play(ev.value > 1 ? 'medal' : 'coin');
      else if (ev.type === 'die') audio.play('die');
      else if (ev.type === 'scrape') audio.play('scrape');
      else if (ev.type === 'warn') audio.play('warn');
      else if (ev.type === 'launch') audio.play('launch');
      else if (ev.type === 'lift') audio.play('lift');
      else if (ev.type === 'land') audio.play('land');
      else if (ev.type === 'beamCharge') audio.play('charge');
      else if (ev.type === 'beamFire') audio.play('beam');
    }
  }

  function startRun() {
    audio.unlock();
    mode = 'run';
    run = newRun();
    const info = rankInfo(save);
    hud.setRunMeta(save.bestDistance, info.rank.name);
    hud.setScreen('run');
    input.reset();
  }

  function goTitle() {
    mode = 'title';
    run = newAttract();
    hud.setScreen('title');
    refreshTitle();
  }

  function finishRun() {
    if (committed) return;
    committed = true;
    const summary = run.summary();
    const result = commitRun(save, summary);
    save = result.save;
    const info = rankInfo(save);
    hud.showResults(summary, result, info, result.updates);
    hud.setScreen('results');
    hud.setSound(save.muted);
    mode = 'results';
    if (result.updates.some((u) => u.completed && u.reward)) {
      setTimeout(() => {
        if (mode === 'results') {
          audio.play('mission');
          if (!result.rankUp) hud.toast('Mission complete');
        }
      }, 450);
    }
    if (result.rankUp) hud.toast(`New rank: ${result.rankAfter.name}`, 2600);
  }

  function pause() {
    if (mode !== 'run') return;
    mode = 'paused';
    hud.setScreen('pause');
    input.reset();
  }

  function resume() {
    if (mode !== 'paused') return;
    mode = 'run';
    hud.setScreen('run');
    input.reset();
  }

  function openShop(from) {
    shopReturn = from;
    hud.renderShop(save);
    hud.setScreen('shop');
  }

  function closeShop() {
    if (shopReturn === 'results') {
      hud.setScreen('results');
      mode = 'results';
      return;
    }
    hud.setScreen('title');
    mode = 'title';
    refreshTitle();
  }

  function onAction(action, arg) {
    if (action !== 'mute') audio.play('ui');
    switch (action) {
      case 'start':
        startRun();
        break;
      case 'shop':
        openShop(mode === 'results' ? 'results' : 'title');
        break;
      case 'back':
        closeShop();
        break;
      case 'title':
        goTitle();
        break;
      case 'pause':
        pause();
        break;
      case 'resume':
        resume();
        break;
      case 'mute':
        save = toggleMuted(save);
        audio.setMuted(save.muted);
        hud.setSound(save.muted);
        break;
      case 'buy': {
        const item = ITEM_BY_ID.get(arg);
        if (!item) break;
        const res = buyItem(save, item);
        if (res.ok) {
          save = res.save;
          audio.play('buy');
          hud.renderShop(save);
          hud.toast(`${item.name} bought`);
        } else if (res.reason === 'funds') {
          hud.toast(`Not enough dirhams. ${item.name} costs ${item.cost}.`);
        } else {
          save = selectItem(save, item.id);
          renderer.setPack(selectedPal());
          hud.renderShop(save);
        }
        break;
      }
      case 'select': {
        const before = save.selected;
        save = selectItem(save, arg);
        if (save.selected !== before) {
          renderer.setPack(selectedPal());
          hud.toast(`${ITEM_BY_ID.get(arg).name} fitted`);
        }
        hud.renderShop(save);
        break;
      }
      default:
        break;
    }
  }

  function step(dt) {
    if (mode === 'run') {
      run.step(dt, input.held);
      flushEvents(run);
      if (run.state.finished) finishRun();
      return;
    }
    if (mode === 'title') {
      if (attractWait > 0) {
        attractWait -= dt;
        if (attractWait <= 0) run = newAttract();
        return;
      }
      if (scriptIndex >= SCRIPT.length) scriptIndex = 0;
      run.step(dt, SCRIPT[scriptIndex]);
      scriptIndex += 1;
      flushEvents(run);
      if (run.state.finished) attractWait = 1.8;
    }
  }

  function frame(dt) {
    if (run) renderer.draw(run, dt);
    if (mode === 'run' && run) {
      hud.updateRun(run.state, save.bestDistance);
      audio.setWind(run.state.speed / TUNING.speed.cap, input.held ? 1 : 0);
    } else {
      audio.setWind(0, 0);
    }
  }

  // keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (mode === 'run') pause();
      else if (mode === 'paused') resume();
    } else if (e.code === 'KeyM') {
      save = toggleMuted(save);
      persistSave(save);
      audio.setMuted(save.muted);
      hud.setSound(save.muted);
    } else if (e.code === 'Enter' && !e.repeat && !e.target.closest?.('button')) {
      // Enter starts or restarts, unless the workshop is open or a button has the focus
      if ((mode === 'title' || mode === 'results') && !hud.isOpen('shop')) startRun();
      else if (mode === 'paused') resume();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  // Clicking outside the arcade frame lets go of the hold, so pause instead of sinking.
  window.addEventListener('blur', pause);

  window.addEventListener('resize', () => renderer.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => renderer.resize(), 150));

  run = newAttract();
  hud.setScreen('title');
  refreshTitle();

  const loop = createLoop({
    onStep: step,
    onFrame: frame,
    step: 1 / 60,
  });
  loop.start();

  // Let a first gesture unlock audio without starting the run.
  window.addEventListener(
    'pointerdown',
    () => {
      audio.unlock();
    },
    { once: true }
  );

  return { save: () => save, loop };
}
