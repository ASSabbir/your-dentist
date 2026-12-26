'use client';
import { useEffect, useState } from 'react';
import { dataSource } from '@/lib/datastore';

export function DataChip() {
  const [s, setS] = useState(dataSource());
  useEffect(() => {
    const i = setInterval(() => setS(dataSource()), 2500);
    return () => clearInterval(i);
  }, []);
  const label =
    s.mode === 'local'
      ? 'Local sample data'
      : s.ok
        ? 'Live · shared with website'
        : 'Website offline · local data';
  const cls = s.mode === 'local' ? '' : s.ok ? 'ok' : 'warn';
  return (
    <span
      className={`chip ${cls}`}
      title={s.mode === 'bridge' ? `Data source: ${s.url}` : 'Data is stored in this browser'}
    >
      <i />
      {label}
    </span>
  );
}
