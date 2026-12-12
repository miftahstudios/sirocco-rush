// Courier progress and saved career.

import { readJSON, writeJSON, withDefaults } from '../shared/storage.js';
import { MISSIONS } from '../data/missions.js';
import { RANKS, rankFor } from '../data/ranks.js';

export const SAVE_KEY = 'sirocco-rush.save.v1';

export function defaultSave() {
  return {
    v: 1,
    bestDistance: 0,
    bestCoins: 0,
    lifetimeDirhams: 0,
    wallet: 0,
    runs: 0,
    missions: {},
    completed: [],
    owned: ['brass'],
    selected: 'brass',
    muted: false,
  };
}

export function loadSave() {
  const stored = readJSON(SAVE_KEY, {});
  const save = withDefaults(stored, defaultSave());
  save.missions = { ...(stored.missions || {}) };
  save.completed = Array.isArray(stored.completed) ? stored.completed.slice() : [];
  save.owned = Array.isArray(stored.owned) && stored.owned.length ? stored.owned.slice() : ['brass'];
  if (!save.owned.includes('brass')) save.owned.unshift('brass');
  if (!save.owned.includes(save.selected)) save.selected = 'brass';
  save.bestDistance = Number(save.bestDistance) || 0;
  save.bestCoins = Number(save.bestCoins) || 0;
  save.lifetimeDirhams = Number(save.lifetimeDirhams) || 0;
  save.wallet = Number(save.wallet) || 0;
  save.runs = Number(save.runs) || 0;
  return save;
}

export function persistSave(save) {
  writeJSON(SAVE_KEY, save);
  return save;
}

export function rankInfo(save) {
  return {
    rank: rankFor(save.bestDistance),
    next: RANKS.find((r) => save.bestDistance < r.at) || null,
  };
}

function metricValue(metric, save, summary) {
  switch (metric) {
    case 'runs':
      return save.runs;
    case 'bestDistance':
      return save.bestDistance;
    case 'runDistance':
      return summary.distance;
    case 'runCoins':
      return summary.coins;
    case 'sparkPasses':
      return summary.stats.sparkPasses;
    case 'dodges':
      return summary.stats.dodges;
    case 'beamCrossings':
      return summary.stats.beamCrossings;
    default:
      return 0;
  }
}

// Apply one finished run to the career. Returns the new save plus mission/rank news.
export function commitRun(save, summary) {
  const next = { ...save, missions: { ...save.missions }, completed: save.completed.slice() };
  const beforeRank = rankFor(next.bestDistance);

  next.runs += 1;
  next.lifetimeDirhams += summary.dirhams;
  next.wallet += summary.dirhams;
  next.bestCoins = Math.max(next.bestCoins, summary.coins);
  const newBest = summary.distance > next.bestDistance;
  if (newBest) next.bestDistance = summary.distance;
  const afterRank = rankFor(next.bestDistance);

  const updates = [];
  for (const m of MISSIONS) {
    const done = next.completed.includes(m.id);
    const prev = Number(next.missions[m.id]) || 0;
    if (done) {
      updates.push({ mission: m, before: m.target, after: m.target, progress: 1, completed: true, reward: 0 });
      continue;
    }
    const raw = metricValue(m.metric, next, summary);
    const value = m.cumulative ? prev + raw : Math.max(prev, raw);
    const capped = Math.min(value, m.target);
    next.missions[m.id] = capped;
    const completed = capped >= m.target;
    if (completed) {
      next.completed.push(m.id);
      next.wallet += m.reward;
      next.lifetimeDirhams += m.reward;
    }
    updates.push({
      mission: m,
      before: Math.min(prev, m.target),
      after: capped,
      progress: m.target ? capped / m.target : 0,
      completed,
      reward: completed ? m.reward : 0,
    });
  }

  persistSave(next);
  return {
    save: next,
    newBest,
    rankBefore: beforeRank,
    rankAfter: afterRank,
    rankUp: afterRank.name !== beforeRank.name,
    updates,
  };
}

export function buyItem(save, item) {
  if (save.owned.includes(item.id)) return { ok: false, reason: 'owned', save };
  if (save.wallet < item.cost) return { ok: false, reason: 'funds', save };
  const next = { ...save, wallet: save.wallet - item.cost, owned: [...save.owned, item.id] };
  persistSave(next);
  return { ok: true, save: next };
}

export function selectItem(save, itemId) {
  if (!save.owned.includes(itemId)) return save;
  const next = { ...save, selected: itemId };
  persistSave(next);
  return next;
}

export function toggleMuted(save) {
  const next = { ...save, muted: !save.muted };
  persistSave(next);
  return next;
}

export function nextMissions(save, limit = 3) {
  return MISSIONS.filter((m) => !save.completed.includes(m.id))
    .map((m) => {
      const progress = Math.min(Number(save.missions[m.id]) || 0, m.target);
      return { mission: m, progress, ratio: m.target ? progress / m.target : 0 };
    })
    .sort((a, b) => b.ratio - a.ratio)
    .slice(0, limit);
}
