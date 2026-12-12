// DOM layer: HUD numbers, mission lists, results, workshop, pause and sound.
// The game calls in; the HUD sends actions back through onAction.

import { ITEMS } from '../data/items.js';

const HIT_TEXT = {
  spark: 'A spark gate snagged the sail.',
  beam: 'A sunbeam caught him in the open.',
  rocket: 'A festival rocket found the satchel.',
  '': 'The wind-pack sputters out. The satchel spills across the rooftop.',
};

const byId = (id) => document.getElementById(id);

function missionRow({ label, current, target, done, reward }) {
  const row = document.createElement('div');
  row.className = `mission${done ? ' done' : ''}`;
  const top = document.createElement('div');
  top.className = 'mission-top';
  const name = document.createElement('b');
  name.textContent = label;
  const count = document.createElement('span');
  count.textContent = done ? `complete +${reward}` : `${Math.floor(current)} / ${target}`;
  top.append(name, count);
  const bar = document.createElement('div');
  bar.className = 'bar';
  const fill = document.createElement('i');
  fill.style.width = `${Math.round((done ? 1 : Math.min(1, current / target)) * 100)}%`;
  bar.append(fill);
  row.append(top, bar);
  return row;
}

export function createHud({ onAction, items = ITEMS }) {
  const stage = byId('stage');
  const screens = {
    title: byId('screen-title'),
    results: byId('screen-results'),
    shop: byId('screen-shop'),
    pause: byId('screen-pause'),
  };
  const el = {
    hud: byId('hud'),
    distance: byId('hud-distance'),
    dirhams: byId('hud-dirhams'),
    best: byId('hud-best'),
    rank: byId('hud-rank'),
    hint: byId('hud-hint'),
    toast: byId('toast'),
    titleBest: byId('title-best'),
    titleRank: byId('title-rank'),
    titleDirhams: byId('title-dirhams'),
    titleMissions: byId('title-missions'),
    resultCause: byId('result-cause'),
    resultDistance: byId('result-distance'),
    resultDirhams: byId('result-dirhams'),
    resultCoins: byId('result-coins'),
    resultBest: byId('result-best'),
    resultRank: byId('result-rank'),
    resultMissions: byId('result-missions'),
    shopWallet: byId('shop-wallet'),
    shopItems: byId('shop-items'),
  };

  let toastTimer = 0;
  let lastDistance = -1;
  let lastDirhams = -1;

  function fitStage() {
    const w = stage.clientWidth || 900;
    stage.style.fontSize = `${Math.max(11, (w / 900) * 16)}px`;
  }

  stage.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn || btn.disabled) return;
    e.preventDefault();
    btn.blur();
    const action = btn.dataset.action;
    if (action.startsWith('buy:')) onAction('buy', action.slice(4));
    else if (action.startsWith('select:')) onAction('select', action.slice(7));
    else onAction(action);
  });

  window.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', () => setTimeout(fitStage, 120));

  function setScreen(name) {
    for (const [key, node] of Object.entries(screens)) node.hidden = key !== name;
    el.hud.hidden = name !== 'run';
  }

  function setSound(muted) {
    for (const btn of stage.querySelectorAll('[data-action="mute"]')) {
      btn.classList.toggle('off', muted);
      btn.setAttribute('aria-pressed', String(!muted));
      btn.title = muted ? 'Sound off' : 'Sound on';
    }
  }

  function toast(text, ms = 2100) {
    el.toast.textContent = text;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, ms);
  }

  function updateRun(state, bestDistance) {
    const dist = Math.floor(state.distance);
    if (dist !== lastDistance) {
      el.distance.textContent = dist.toLocaleString('en-GB');
      lastDistance = dist;
    }
    if (state.dirhams !== lastDirhams) {
      el.dirhams.textContent = state.dirhams;
      lastDirhams = state.dirhams;
    }
    if (bestDistance > 0 && dist > bestDistance) el.best.textContent = `new best · ${dist.toLocaleString('en-GB')} m`;
    else if (bestDistance > 0) el.best.textContent = `best ${Math.floor(bestDistance).toLocaleString('en-GB')} m`;
    else el.best.textContent = 'first flight';
    el.hint.classList.toggle('dim', state.distance > 12);
  }

  function setRunMeta(bestDistance, rankName) {
    el.rank.textContent = rankName;
    el.best.textContent = `best ${Math.floor(bestDistance).toLocaleString('en-GB')} m`;
    lastDistance = -1;
    lastDirhams = -1;
    el.hint.classList.remove('dim');
  }

  function updateTitle(save, rank, missions) {
    el.titleBest.textContent = `${Math.floor(save.bestDistance).toLocaleString('en-GB')} m`;
    el.titleRank.textContent = rank.rank.name;
    el.titleDirhams.textContent = save.lifetimeDirhams.toLocaleString('en-GB');
    el.titleMissions.replaceChildren();
    if (!missions.length) el.titleMissions.textContent = 'Every mission complete. Now fly further!';
    for (const m of missions) {
      el.titleMissions.append(
        missionRow({
          label: m.mission.label,
          current: m.progress,
          target: m.mission.target,
          done: false,
          reward: m.mission.reward,
        })
      );
    }
  }

  function showResults(summary, result, rank, missions) {
    el.resultCause.textContent = HIT_TEXT[summary.hitKind] || HIT_TEXT[''];
    el.resultDistance.textContent = summary.distance.toLocaleString('en-GB');
    el.resultDirhams.textContent = summary.dirhams.toLocaleString('en-GB');
    el.resultCoins.textContent = summary.coins.toLocaleString('en-GB');
    el.resultBest.hidden = !result.newBest;

    el.resultRank.replaceChildren();
    const rankText = document.createTextNode('Rank: ');
    const rankName = document.createElement('b');
    rankName.textContent = rank.rank.name;
    el.resultRank.append(rankText, rankName);
    if (rank.next) {
      const next = document.createElement('span');
      next.textContent = ` · next at ${rank.next.at} m`;
      next.style.color = 'rgba(244,230,203,0.45)';
      el.resultRank.append(next);
    }

    const sorted = missions
      .filter((u) => u.before < u.mission.target)
      .sort((a, b) => Number(b.completed) - Number(a.completed) || b.progress - a.progress)
      .slice(0, 4);
    el.resultMissions.replaceChildren();
    for (const u of sorted) {
      el.resultMissions.append(
        missionRow({
          label: u.mission.label,
          current: u.after,
          target: u.mission.target,
          done: u.completed,
          reward: u.mission.reward,
        })
      );
    }
  }

  function renderShop(save) {
    el.shopWallet.textContent = save.wallet.toLocaleString('en-GB');
    el.shopItems.replaceChildren();
    for (const item of items) {
      const card = document.createElement('div');
      card.className = `item${save.selected === item.id ? ' selected' : ''}`;

      const head = document.createElement('div');
      head.className = 'item-head';
      const swatch = document.createElement('span');
      swatch.className = 'swatch';
      swatch.style.background = `radial-gradient(circle at 34% 30%, ${item.pal.sail}, ${item.pal.pack} 72%)`;
      const name = document.createElement('div');
      name.className = 'item-name';
      name.textContent = item.name;
      head.append(swatch, name);

      const note = document.createElement('p');
      note.className = 'item-note';
      note.textContent = item.note;

      const foot = document.createElement('div');
      foot.className = 'item-foot';
      const price = document.createElement('span');
      price.className = 'price';
      const owned = save.owned.includes(item.id);
      price.textContent = owned ? (save.selected === item.id ? 'worn now' : 'owned') : `${item.cost} dirhams`;
      const btn = document.createElement('button');
      btn.className = 'btn btn--small';
      if (save.selected === item.id) {
        btn.textContent = 'Worn';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = 'Wear';
        btn.dataset.action = `select:${item.id}`;
      } else {
        btn.textContent = 'Buy';
        btn.dataset.action = `buy:${item.id}`;
        btn.disabled = save.wallet < item.cost;
      }
      foot.append(price, btn);
      card.append(head, note, foot);
      el.shopItems.append(card);
    }
  }

  fitStage();

  return {
    isOpen: (name) => !screens[name].hidden,
    setScreen,
    setSound,
    updateRun,
    setRunMeta,
    updateTitle,
    showResults,
    renderShop,
    toast,
    fitStage,
  };
}
