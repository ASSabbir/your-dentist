'use client';
import { useEffect, useState } from 'react';
const KEY = 'yd_session',
  TTL = 30 * 60 * 1000; // 30 min inactivity timeout
export function getSession() {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY));
    if (!s) return null;
    if (Date.now() - s.last > TTL) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}
export function setSession(s) {
  sessionStorage.setItem(KEY, JSON.stringify({ ...s, last: Date.now() }));
  window.dispatchEvent(new Event('yd-session'));
}
export function clearSession() {
  sessionStorage.removeItem(KEY);
  window.dispatchEvent(new Event('yd-session'));
}
// undefined = still checking, null = signed out
export function useSession() {
  const [s, setS] = useState(undefined);
  useEffect(() => {
    const u = () => {
      const x = getSession();
      if (x) sessionStorage.setItem(KEY, JSON.stringify({ ...x, last: Date.now() }));
      setS(x);
    };
    u();
    window.addEventListener('yd-session', u);
    const t = setInterval(() => setS(getSession()), 30000);
    return () => {
      window.removeEventListener('yd-session', u);
      clearInterval(t);
    };
  }, []);
  return s;
}
