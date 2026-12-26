'use client';
import { Reveal } from '@/components/Reveal';

// Heading block at the top of every inner page.
export function PageHeader({ eyebrow, title, lede, children }) {
  return (
    <header className="page-head wrap">
      <Reveal stagger>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {lede && <p className="lede">{lede}</p>}
        {children && <div className="actions">{children}</div>}
      </Reveal>
    </header>
  );
}
