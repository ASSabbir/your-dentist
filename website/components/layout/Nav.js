
'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useSession } from '@/lib/session';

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
    <header className={`nav${solid || open ? ' solid' : ''}`}>
      <div className="wrap nav-in">

        {/* Logo */}
        <a href="/" className="logo" aria-label="Your Dentist, home">
          <Image
            src="/logo.png"
            alt="Your Dentist Logo"
            width={180}
            height={60}
            priority
            className="logo-image"
          />
        </a>

        {/* Navigation Links */}
        <nav
          id="primary-nav"
          className={`nav-links${open ? ' open' : ''}`}
          aria-label="Primary"
        >
          {LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              aria-current={
                path.startsWith(href) ? 'page' : undefined
              }
              onClick={() => setOpen(false)}
            >
              {label}
            </a>
          ))}

          <a className="nav-signin" href="/patient">
            {portal}
          </a>
        </nav>

        {/* Navigation Actions */}
        <div className="nav-actions">
          <a className="btn sm ghost" href="/patient">
            {portal}
          </a>

          <button
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="primary-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            <span className="sr-only">
              {open ? 'Close menu' : 'Open menu'}
            </span>
            <span aria-hidden="true">
              {open ? '✕' : '☰'}
            </span>
          </button>
        </div>

      </div>
    </header>
  );
}
