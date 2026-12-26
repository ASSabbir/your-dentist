// Dev data bridge: lets the dashboard (another port/subdomain) use the website's browser storage.
// Needs NEXT_PUBLIC_DATA_BRIDGE=<website>/bridge in .env. DELETE this file when the real backend arrives.
import { hasLS, K, sync } from './core.js';

const BRIDGE = process.env.NEXT_PUBLIC_DATA_BRIDGE || ''; // dev only: read/write the website's browser storage (see /bridge page)

// ===== Dev data bridge: lets the dashboard (another port/subdomain) use the website's browser storage. =====
// Needs NEXT_PUBLIC_DATA_BRIDGE=<website>/bridge in the dashboard's .env. DELETE this block when the real backend arrives.
let bReady = null,
  bSeq = 0,
  bRev = '',
  bDown = 0,
  bState = 'idle',
  bPulled = 0;

const bWait = {};

const mirror = {};

const bOrigin = () => {
  try {
    return new URL(BRIDGE).origin;
  } catch {
    return '';
  }
};

function bridgeOpen() {
  if (bReady) return bReady;
  bReady = new Promise((resolve, reject) => {
    const f = document.createElement('iframe');
    f.src = BRIDGE;
    f.title = 'data bridge';
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
    window.addEventListener('message', (e) => {
      if (e.origin !== bOrigin()) return;
      const m = e.data;
      if (!m || m.yd !== 1) return;
      if (m.ready) return resolve(f);
      const w = bWait[m.id];
      if (w) {
        delete bWait[m.id];
        w(m);
      }
    });
    document.body.appendChild(f);
    setTimeout(() => reject(new Error('bridge timeout')), 4000);
  });
  bReady.catch(() => {
    bReady = null;
  });
  return bReady;
}

const bCall = (op, payload) =>
  bridgeOpen().then(
    (f) =>
      new Promise((res, rej) => {
        const id = ++bSeq;
        bWait[id] = res;
        f.contentWindow.postMessage({ yd: 1, id, op, ...payload }, bOrigin());
        setTimeout(() => {
          if (bWait[id]) {
            delete bWait[id];
            rej(new Error('bridge timeout'));
          }
        }, 4000);
      }),
  );

export async function pull() {
  if (!BRIDGE || !hasLS() || bDown > Date.now() || Date.now() - bPulled < 2500) return;
  bPulled = Date.now();
  try {
    const m = await bCall('getAll', { since: bRev });
    bState = 'ok';
    if (m.same) return;
    bRev = m.rev;
    const data = m.data || {};
    for (const [k, v] of Object.entries(data)) {
      localStorage.setItem(k, v);
      mirror[k] = v;
    }
    for (const k of Object.keys(mirror))
      if (!(k in data)) {
        localStorage.removeItem(k);
        delete mirror[k];
      }
  } catch {
    bDown = Date.now() + 60000;
    bState = 'down';
  }
}

export async function push() {
  if (!BRIDGE || !hasLS() || bDown > Date.now() || !sync.dirty) return;
  sync.dirty = false;
  const diff = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k.startsWith(K)) continue;
    const v = localStorage.getItem(k);
    if (mirror[k] !== v) diff[k] = v;
  }
  for (const k of Object.keys(mirror)) if (localStorage.getItem(k) === null) diff[k] = null;
  if (!Object.keys(diff).length) return;
  try {
    const m = await bCall('setMany', { data: diff });
    bRev = m.rev;
    for (const [k, v] of Object.entries(diff)) {
      if (v === null) delete mirror[k];
      else mirror[k] = v;
    }
  } catch {
    bDown = Date.now() + 60000;
    bState = 'down';
  }
}

export const dataSource = () => ({
  mode: BRIDGE ? 'bridge' : 'local',
  ok: bState !== 'down',
  url: BRIDGE,
});
