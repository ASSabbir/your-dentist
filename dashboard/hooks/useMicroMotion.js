'use client';
import { gsap } from 'gsap';
import { useEffect } from 'react';

// Quiet motion for the dashboard (GSAP): when a screen opens its blocks ease in one after another, and
// headline numbers count up. Skipped for people who prefer reduced motion.
//   useMicroMotion(key)  -> `key` changes whenever a new screen opens
export function useMicroMotion(key) {
  useEffect(() => {
    if (!key || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.querySelector('.content');
    if (!root) return;
    const tweens = [];
    tweens.push(
      gsap.fromTo(
        root.children,
        { autoAlpha: 0, y: 14 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.05,
          ease: 'power3.out',
          clearProps: 'opacity,visibility,transform',
        },
      ),
    );
    // numbers like ৳25,500 or 15 count up once, after the data has had a moment to arrive
    const call = gsap.delayedCall(0.35, () => {
      root.querySelectorAll('.stat2 b, .stat b').forEach((el) => {
        const m = el.textContent.trim().match(/^(\D*?)(\d[\d,]*)(\D*)$/);
        if (!m) return;
        const end = Number(m[2].replace(/,/g, ''));
        if (!end || end > 1e9) return;
        const o = { v: 0 };
        const fmt = (v) =>
          m[2].includes(',') ? Math.round(v).toLocaleString('en-IN') : String(Math.round(v));
        tweens.push(
          gsap.to(o, {
            v: end,
            duration: 1.1,
            ease: 'power2.out',
            onUpdate: () => (el.textContent = m[1] + fmt(o.v) + m[3]),
            onComplete: () => (el.textContent = m[1] + m[2] + m[3]),
          }),
        );
      });
    });
    return () => {
      call.kill();
      tweens.forEach((t) => t.kill());
    };
  }, [key]);
}
