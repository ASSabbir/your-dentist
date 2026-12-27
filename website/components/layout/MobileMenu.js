'use client';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Icon } from '@/components/Icon';

const PHONES = [
  ['Banani', '+8801601770865'],
  ['Dhanmondi', '+8801556318055'],
];

export function MobileMenu({ open, onClose, links, path, portal }) {
  const panel = useRef(null);
  const timeline = useRef(null);

  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      timeline.current = gsap
        .timeline({ paused: true })
        .fromTo(panel.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 })
        .fromTo(
          '[data-item]',
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.05, ease: 'power3.out' },
          '-=0.1',
        );
      if (calm) timeline.current.timeScale(100);
    }, panel);
    return () => ctx.revert();
  }, []);

    useEffect(() => {
    const tl = timeline.current;
    if (!tl) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (open) tl.timeScale(calm ? 100 : 1).play();
    else tl.timeScale(calm ? 100 : 1).reverse();
  }, [open]);

  useEffect(() => {
    const wide = matchMedia('(min-width: 961px)');
    const onKey = (e) => e.key === 'Escape' && onClose();
    const onWide = (e) => e.matches && onClose();
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [onClose]);

  return (
    <div
      ref={panel}
      id="mobile-menu"
      className="invisible fixed inset-x-0 bottom-0 top-[var(--nav-h)] z-30 overflow-y-auto overscroll-contain bg-[var(--bg)] min-[961px]:hidden"
    >
      <div className="flex min-h-full flex-col justify-between gap-10 px-[var(--gutter)] pb-8 pt-4">
        <nav aria-label="Mobile">
          {links.map(([href, label]) => {
            const active = path.startsWith(href);
            return (
              <a
                key={href}
                data-item
                href={href}
                onClick={onClose}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center justify-between border-0 border-b border-solid border-[var(--line)] py-4 font-[family-name:var(--font-display)] text-3xl font-medium no-underline ${
                  active ? 'text-[var(--gold-600)]' : 'text-[var(--brand-900)]'
                }`}
              >
                {label}
                <span aria-hidden="true" className="text-xl text-[var(--gold-500)]">
                  →
                </span>
              </a>
            );
          })}
        </nav>

        <div className="flex flex-col gap-3">
          <a
            data-item
            href="/patient"
            onClick={onClose}
            className="rounded-full bg-[var(--brand-900)] py-4 text-center text-base font-bold text-white no-underline"
          >
            {portal}
          </a>
          <div data-item className="grid grid-cols-2 gap-3">
            {PHONES.map(([name, tel]) => (
              <a
                key={name}
                href={`tel:${tel}`}
                className="flex flex-col items-center gap-1 rounded-2xl border border-solid border-[var(--line)] bg-[var(--card)] py-4 text-sm font-bold text-[var(--brand-900)] no-underline"
              >
                <Icon n="tooth" size={18} />
                Call {name}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}