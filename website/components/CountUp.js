'use client';
import { useEffect, useRef } from 'react';

// Number that counts up once when it scrolls into view (GSAP). Shows the final value without JavaScript.
export function CountUp({ to, suffix = '', dur = 1.6 }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tween,
      dead = false;
    (async () => {
      const { gsap } = await import('gsap');
      const { ScrollTrigger } = await import('gsap/ScrollTrigger');
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      const o = { v: 0 };
      el.textContent = '0' + suffix;
      tween = gsap.to(o, {
        v: to,
        duration: dur,
        ease: 'power2.out',
        onUpdate: () => (el.textContent = Math.round(o.v) + suffix),
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    })();
    return () => {
      dead = true;
      if (tween) {
        tween.scrollTrigger && tween.scrollTrigger.kill();
        tween.kill();
      }
    };
  }, [to, suffix, dur]);
  return <span ref={ref}>{to + suffix}</span>;
}
