'use client';
import { gsap } from 'gsap';
import { useEffect, useRef } from 'react';

// Ranked horizontal bars. The top row is drawn in gold; the bars slide in when first shown.
export function HBars({ rows, money = false }) {
  const root = useRef(null);
  const max = Math.max(1, ...rows.map((r) => r.v));
  useEffect(() => {
    if (!root.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = gsap.fromTo(
      root.current.querySelectorAll('.hb-fill'),
      { scaleX: 0 },
      { scaleX: 1, duration: 0.9, stagger: 0.07, ease: 'power3.out', clearProps: 'transform' },
    );
    return () => t.kill();
  }, [rows.length]);
  return (
    <div className="hbars" ref={root}>
      {!rows.length && <p style={{ color: 'var(--muted)' }}>No data yet.</p>}
      {rows.map((r) => (
        <div key={r.l}>
          <div className="hb-top">
            <span>{r.l}</span>
            <b>{money ? '৳' + Number(r.v).toLocaleString('en-IN') : r.v}</b>
          </div>
          <div className="hb-track">
            <div className="hb-fill" style={{ width: `${(r.v / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
