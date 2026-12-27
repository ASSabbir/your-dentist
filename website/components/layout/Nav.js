'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useSession } from '@/lib/session';
import { MobileMenu } from './MobileMenu';

const LINKS = [
  ['/doctors', 'Doctors'],
  ['/branches', 'Branches'],
  ['/services', 'Services'],
  ['/schedule', 'Schedule'],
  ['/contact', 'Contact'],
];

export function Nav() {
  const ses = useSession();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [path, setPath] = useState('');
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    setPath(window.location.pathname);

    const f = () => setSolid(window.scrollY > 24);

    f();
    window.addEventListener('scroll', f, { passive: true });

    return () => window.removeEventListener('scroll', f);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';

    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const portal = ses ? 'My portal' : 'Sign in';

  return (
    <>
      <header className={`nav${solid || open ? ' solid' : ''}`}>
        <div className="wrap nav-in">
          {/* Logo */}
          <a href="/" className="logo" aria-label="Your Dentist, home">
            <Image
              src="/logo1.png"
              alt="Your Dentist Logo"
              width={200}
              height={70}
              priority
              className="logo-image 0 w-auto"
            />
          </a>

          {/* Desktop links */}
          <nav className="nav-links max-[960px]:hidden" aria-label="Primary">
            {LINKS.map(([href, label]) => (
              <a key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <a className="btn sm ghost max-[960px]:hidden" href="/patient">
              {portal}
            </a>

            {/* Hamburger */}
            <button
              type="button"
              className="relative h-11 w-11 cursor-pointer rounded-full border border-solid border-[var(--line)] bg-[var(--card)] p-0 min-[961px]:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen(!open)}
            >
              {['-translate-y-1.5', '', 'translate-y-1.5'].map((offset, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`absolute left-1/2 top-1/2 -ml-2.5 -mt-px h-0.5 w-5 rounded-full bg-[var(--brand-900)] transition duration-300 ${
                    !open ? offset : i === 1 ? 'opacity-0' : i === 0 ? 'rotate-45' : '-rotate-45'
                  }`}
                />
              ))}
            </button>
          </div>
        </div>
      </header>

      <MobileMenu open={open} onClose={close} links={LINKS} path={path} portal={portal} />
    </>
  );
}