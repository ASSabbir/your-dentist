'use client';
import { useEffect } from 'react';
// DEV ONLY. Lets the dashboard (another port or subdomain) read/write this site's browser storage, so a booking made here
// shows up there with no backend. In production it is disabled unless NEXT_PUBLIC_BRIDGE_ALLOWED lists the dashboard origin.
// Delete this page when the real backend arrives.
const K = 'yd_demo_v1_';
export default function Bridge() {
  useEffect(() => {
    const allowed = (process.env.NEXT_PUBLIC_BRIDGE_ALLOWED || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!allowed.length && process.env.NODE_ENV === 'production') return;
    const rev = () => localStorage.getItem('yd_rev') || '';
    const h = (e) => {
      const m = e.data;
      if (!m || m.yd !== 1 || !m.op) return;
      if (allowed.length && !allowed.includes(e.origin)) return;
      const reply = (x) => e.source.postMessage({ yd: 1, id: m.id, ...x }, e.origin);
      if (m.op === 'getAll') {
        if (m.since && m.since === rev()) return reply({ same: true, rev: rev() });
        const data = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k.startsWith(K)) data[k] = localStorage.getItem(k);
        }
        return reply({ rev: rev(), data });
      }
      if (m.op === 'setMany') {
        for (const [k, v] of Object.entries(m.data || {})) {
          if (!k.startsWith(K)) continue;
          if (v === null) localStorage.removeItem(k);
          else localStorage.setItem(k, v);
        }
        localStorage.setItem('yd_rev', Date.now() + '.' + Math.random().toString(36).slice(2));
        return reply({ rev: rev() });
      }
    };
    window.addEventListener('message', h);
    if (window.parent !== window) window.parent.postMessage({ yd: 1, ready: true }, '*');
    return () => window.removeEventListener('message', h);
  }, []);
  return null;
}
