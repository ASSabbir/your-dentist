'use client';
import { gsap } from 'gsap';
import { useEffect, useId, useRef, useState } from 'react';

const money = (n) => '৳' + Number(n).toLocaleString('en-IN');
const nice = (v) => {
  // round the top of the scale up to a tidy number so the grid lines read well
  const p = Math.pow(10, Math.floor(Math.log10(v || 1)));
  const m = v / p;
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => m <= k) || 10) * p;
};

// Responsive bar chart: measures its own width, so text stays sharp at any screen size.
// The newest bar is drawn in gold; bars grow up when the chart first appears.
export function BarChart({ data, height = 250, money: isMoney = true }) {
  const box = useRef(null);
  const svg = useRef(null);
  const [w, setW] = useState(640);
  const uid = useId().replace(/:/g, '');
  const fmt = (n) => (isMoney ? money(n) : String(n));

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!svg.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = gsap.fromTo(
      svg.current.querySelectorAll('.bar'),
      { scaleY: 0, transformOrigin: '50% 100%', transformBox: 'fill-box' },
      { scaleY: 1, duration: 0.9, stagger: 0.035, ease: 'power3.out', clearProps: 'transform' },
    );
    return () => t.kill();
  }, [data.length]);

  const top = nice(Math.max(1, ...data.map((d) => d.v)));
  const L = isMoney ? 78 : 34;
  const B = 28;
  const T = 22;
  const plotH = height - B - T;
  const slot = (w - L) / Math.max(1, data.length);
  const bw = Math.min(30, slot * 0.56);
  const y = (v) => T + plotH - (Math.max(v, 0) / top) * plotH;
  const peak = data.reduce((a, d, i) => (d.v > data[a].v ? i : a), 0);
  const every = slot < 30 ? 2 : 1; // thin out x labels on narrow screens

  return (
    <div className="bar-chart" ref={box}>
      <svg ref={svg} viewBox={`0 0 ${w} ${height}`} role="img" aria-label="Bar chart">
        <defs>
          <linearGradient id={`b${uid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--brand-500)" />
            <stop offset="1" stopColor="var(--brand-700)" />
          </linearGradient>
          <linearGradient id={`g${uid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--gold-400)" />
            <stop offset="1" stopColor="var(--gold-600)" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((g) => (
          <g key={g}>
            <line className="grid" x1={L} x2={w} y1={y(top * g)} y2={y(top * g)} />
            <text className="ax" x={L - 10} y={y(top * g) + 4} textAnchor="end">
              {g === 0 ? '0' : fmt(top * g)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const h = Math.max(d.v > 0 ? 4 : 0, (Math.max(d.v, 0) / top) * plotH);
          const x = L + i * slot + (slot - bw) / 2;
          const last = i === data.length - 1;
          return (
            <g key={i}>
              <rect
                className="bar"
                x={x}
                y={T + plotH - h}
                width={bw}
                height={h}
                rx={Math.min(8, bw / 2)}
                fill={`url(#${last ? 'g' : 'b'}${uid})`}
              >
                <title>
                  {d.l}: {fmt(d.v)}
                </title>
              </rect>
              {i === peak && d.v > 0 && (
                <text className="val" x={x + bw / 2} y={T + plotH - h - 8} textAnchor="middle">
                  {fmt(d.v)}
                </text>
              )}
              {i % every === 0 && (
                <text className="ax" x={x + bw / 2} y={height - 8} textAnchor="middle">
                  {d.l}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
