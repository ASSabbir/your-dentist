// Storage primitives shared by every data module: localStorage read/write, ids, date helpers.
// BACKEND: replace load/save with API calls when the server exists.
import { EMPTY } from './defaults.js';

// DATASTORE: the ONLY file that reads or writes data. Backend developer: replace the body of each function in `base`
// with API calls (keep names and return shapes). Remove the bridge/seed helpers when the backend is ready.
export const K = 'yd_demo_v1_';

export const delay = (ms = 0) => new Promise((r) => setTimeout(r, ms));

export const sync = { dirty: false }; // set when local data changed, so the dev bridge only syncs when needed

export const hasLS = () => typeof window !== 'undefined' && !!window.localStorage;

export const fmtD = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

export const dowD = (s) => new Date(s + 'T12:00:00+06:00').getUTCDay();

export function load(key) {
  if (!hasLS()) return EMPTY(key);
  try {
    const v = localStorage.getItem(K + key);
    if (v !== null) return JSON.parse(v);
  } catch {}
  return EMPTY(key);
}

export const touch = () => {
  sync.dirty = true;
  try {
    localStorage.setItem('yd_rev', Date.now() + '.' + Math.random().toString(36).slice(2));
  } catch {}
};

export function save(key, v) {
  try {
    localStorage.setItem(K + key, JSON.stringify(v));
    touch();
  } catch (e) {
    throw new Error(
      'Browser storage is full. Use a smaller file or clear old demo data (Data page).',
    );
  }
  return v;
}

export const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 9);

export const iso = (d) => d.toISOString();

export const dayKey = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

// ---- public API ----
export const base = {};
