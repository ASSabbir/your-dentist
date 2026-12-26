'use client';
import { useQuery } from '@tanstack/react-query';
import { gsap } from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { Photo } from '@/components/Photo';
import { hours } from '@/lib/clinic';
import { store } from '@/lib/datastore';
import { SLIDES } from '@/lib/slides';

// First screen: headline on the left, framed photo on the right. Slides change on their own every 8 seconds.
export function HeroSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const copy = useRef(null);
  const first = useRef(true);
  const n = SLIDES.length;
  const { data: br = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const { data: sc } = useQuery({ queryKey: ['sched'], queryFn: store.schedule });
  const h = hours(sc);

  useEffect(() => {
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), 8000);
    return () => clearInterval(id);
  }, [paused, n]);

  // text eases in whenever the slide changes (the very first screen uses the CSS intro instead)
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !copy.current) return;
    const tween = gsap.fromTo(
      copy.current.querySelectorAll('[data-in]'),
      { autoAlpha: 0, y: 20 },
      { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', clearProps: 'all' },
    );
    return () => tween.kill();
  }, [i]);

  const s = SLIDES[i];
  return (
    <header
      className="hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured"
    >
      <div className="hero-bg" aria-hidden="true" />
      <div className="wrap hero-grid">
        <div className="hero-copy" ref={copy}>
          <p className="eyebrow rise" data-in style={{ '--i': 0 }}>
            {s.eyebrow}
          </p>
          <h1
            className="rise"
            data-in
            style={{ '--i': 1 }}
            dangerouslySetInnerHTML={{ __html: s.title }}
          />
          <p className="hero-sub rise" data-in style={{ '--i': 2 }}>
            {s.sub}
          </p>
          <div className="hero-cta rise" data-in style={{ '--i': 3 }}>
            <a className="btn" href="#book">
              Book an appointment <Icon n="arrow" size={18} />
            </a>
            <a className="link" href="#doctors">
              Meet our doctors
            </a>
          </div>
          <dl className="hero-meta rise" style={{ '--i': 4 }}>
            <div>
              <dt>Hours</dt>
              <dd>
                {h.open.length ? `${h.open[0]} to ${h.open[h.open.length - 1]}` : ''}
                <span>{h.shifts}</span>
              </dd>
            </div>
            <div>
              <dt>Clinics</dt>
              <dd>
                {br.map((b) => b.name).join(' · ')}
                <span>Dhaka</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="hero-visual rise" style={{ '--i': 2 }}>
          <span className="hero-ring" aria-hidden="true" />
          <div className="hero-frame">
            {SLIDES.map((x, k) => (
              <div
                key={x.photo}
                className={`hero-slide${k === i ? ' on' : ''}`}
                aria-hidden={k !== i}
                role="group"
                aria-label={`${k + 1} of ${n}`}
              >
                <Photo slot={x.photo} className="arch" priority={k === 0} width={1000} />
              </div>
            ))}
          </div>
          <div className="hero-badge">
            <b>20+</b>
            <span>
              years of
              <br />
              careful dentistry
            </span>
          </div>
          <div className="hero-ctl">
            <div className="hero-dots" role="tablist">
              {SLIDES.map((_, k) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={k === i}
                  aria-label={`Slide ${k + 1}`}
                  className={k === i ? 'on' : ''}
                  onClick={() => setI(k)}
                />
              ))}
            </div>
            <div className="hero-arrows">
              <button aria-label="Previous slide" onClick={() => setI((i + n - 1) % n)}>
                <Icon n="left" size={18} />
              </button>
              <button aria-label="Next slide" onClick={() => setI((i + 1) % n)}>
                <Icon n="right" size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
