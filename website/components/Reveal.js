'use client';
import { useEffect, useRef } from 'react';

// Scroll reveal with GSAP. Content is visible without JavaScript; while GSAP is about to animate it,
// the `rv` class keeps it hidden so there is no flash. Respects "reduce motion".
//   <Reveal>            fades the block up
//   <Reveal stagger>    fades its direct children up one after another
export function Reveal({
  children,
  delay = 0,
  className = '',
  style,
  stagger = false,
  as: Tag = 'div',
}) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('rv');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tween,
      dead = false;
    (async () => {
      const { gsap } = await import('gsap');
      const { ScrollTrigger } = await import('gsap/ScrollTrigger');
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      const targets = stagger ? el.children : el;
      tween = gsap.fromTo(
        targets,
        { autoAlpha: 0, y: 24 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.9,
          delay,
          stagger: stagger ? 0.09 : 0,
          ease: 'power3.out',
          clearProps: 'opacity,visibility,transform',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        },
      );
    })();
    return () => {
      dead = true;
      if (tween) {
        tween.scrollTrigger && tween.scrollTrigger.kill();
        tween.kill();
      }
    };
  }, [delay, stagger]);
  return (
    <Tag ref={ref} className={`rv ${className}`} style={style}>
      {children}
    </Tag>
  );
}
