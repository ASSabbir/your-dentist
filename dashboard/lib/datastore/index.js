// Public entry of the data layer. Every call runs one at a time: sync from the dev bridge, make sure
// sample data exists, run, then sync back.
import './bookings.js';
import './billing.js';
import './accounts.js';
import './clinical.js';
import './lab.js';
import './catalogue.js';
import './patients.js';
import './patient-accounts.js';
import './staff.js';
import './system.js';
import './legacy.js';
import './old-records.js';
import { base } from './core.js';
import { ensureSeeded } from './seed.js';
import { pull, push } from './bridge.js';

// Every public call runs one at a time: sync from the bridge (if any), make sure sample data exists, run, then sync back.
let chain = Promise.resolve();

function wrapAll(b) {
  const out = {};
  for (const [k, fn] of Object.entries(b)) {
    if (typeof fn !== 'function' || k.startsWith('_')) {
      out[k] = fn;
      continue;
    }
    out[k] = (...a) => {
      const run = async () => {
        await pull();
        await ensureSeeded();
        try {
          return await fn(...a);
        } finally {
          await push();
        }
      };
      const p = chain.then(run, run);
      chain = p.catch(() => {});
      return p;
    };
  }
  return out;
}

export const store = wrapAll(base);
