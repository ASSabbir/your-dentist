'use client';
import { useState } from 'react';

export function useRun() {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setErr('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };
  return { err, setErr, busy, run };
}

export const Field = ({ label, children }) => (
  <div style={{ marginBottom: 14 }}>
    <label>{label}</label>
    {children}
  </div>
);
