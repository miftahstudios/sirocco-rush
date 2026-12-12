// localStorage helpers that never throw (private mode, quota, disabled storage).

export const clone = (value) => JSON.parse(JSON.stringify(value));

export function readJSON(key, fallback) {
  try {
    const raw = globalThis.localStorage && globalThis.localStorage.getItem(key);
    if (!raw) return clone(fallback);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return clone(fallback);
    return parsed;
  } catch (err) {
    return clone(fallback);
  }
}

export function writeJSON(key, value) {
  try {
    globalThis.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    return false;
  }
}

// Shallow fill of missing fields, keeping stored values.
export function withDefaults(stored, defaults) {
  const out = { ...defaults, ...(stored || {}) };
  return out;
}
