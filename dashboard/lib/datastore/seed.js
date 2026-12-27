// Path: lib/datastore/seed.js
// Sample data: loaded from public/seed/<key>.json the first time the app opens (see public/seed/README.txt).
import { ALL_KEYS, EMPTY } from './defaults.js';
import { dowD, fmtD, hasLS, K, load, save, touch } from './core.js';

function wd(n) {
  let cur = Date.now();
  const st = n > 0 ? 1 : -1;
  let left = Math.abs(n);
  while (left > 0) {
    cur += st * 864e5;
    if (dowD(fmtD(cur)) !== 5) left--;
  }
  return fmtD(cur);
} // day 0 = today (even on a Friday, so there is always data for 'today'); other offsets skip Fridays

function resolveTokens(v) {
  if (typeof v === 'string')
    return v.replace(/\{\{(.+?)\}\}/g, (m, t) => {
      const i = t.indexOf(':');
      const k = t.slice(0, i),
        a = t.slice(i + 1);
      if (k === 'day') return wd(+a);
      if (k === 'ymd') return wd(+a).replaceAll('-', '').slice(2);
      if (k === 'ago') return new Date(Date.now() - parseFloat(a) * 36e5).toISOString();
      if (k === 'at') {
        const [n, hm] = a.split('@');
        return new Date(`${wd(+n)}T${hm}:00+06:00`).toISOString();
      }
      return m;
    });
  if (Array.isArray(v)) return v.map(resolveTokens);
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolveTokens(x)]));
  return v;
}

let seeding = null;

async function seedAll() {
  if (!hasLS()) return;
  if (ALL_KEYS.every((key) => localStorage.getItem(K + key) !== null)) return;
  // One bundled chunk; the per-file fetch below is only a fallback.
  const bundle = await import('./seedBundle.js').then((m) => m.default).catch(() => ({}));
  await Promise.all(
    ALL_KEYS.map(async (key) => {
      if (localStorage.getItem(K + key) !== null) return;
      let v;
      try {
        let raw = bundle[key];
        if (raw === undefined) {
          const r = await fetch(`/seed/${key}.json`);
          if (!r.ok) throw new Error('no seed');
          raw = await r.json();
        }
        v = resolveTokens(raw);
      } catch {
        v = EMPTY(key);
      }
      if (localStorage.getItem(K + key) === null) localStorage.setItem(K + key, JSON.stringify(v));
    }),
  );
  touch();
}

// Older saved demo data used PENDING_PAYMENT / CONFIRMED. Bookings are now simply BOOKED (no payment at booking).
function migrate() {
  if (!hasLS()) return;
  try {
    const a = load('appointments');
    let ch = false;
    a.forEach((x) => {
      if (x.status === 'PENDING_PAYMENT' || x.status === 'CONFIRMED') {
        x.status = 'BOOKED';
        ch = true;
      }
      if ('holdExpiresAt' in x) {
        delete x.holdExpiresAt;
        ch = true;
      }
      (x.log || []).forEach((l) => {
        if (l.to === 'PENDING_PAYMENT' || l.to === 'CONFIRMED') {
          l.to = 'BOOKED';
          ch = true;
        }
      });
    });
    if (ch) save('appointments', a);
  } catch {}
}

export const ensureSeeded = () => (seeding ||= seedAll().then(migrate));

export const resetSeeding = () => {
  seeding = null;
};