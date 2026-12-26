'use client';
import { dateMedium, time12 } from '@/lib/format';

export const fmt = (d) => `${dateMedium(d)}, ${time12(d)}`;

export const Empty = ({ t }) => (
  <p className="note" style={{ padding: '18px 0' }}>
    {t}
  </p>
);
