'use client';
import { useEffect, useState } from 'react';
import { DocBar } from '@/components/DocBar';

// ---------------------------------------------------------------- the window around a document
// Close and Print stay at the top left. With autoPrint the print dialog opens by itself and the window closes afterwards.
export function DocModal({ onClose, autoPrint, ready = true, children }) {
  useEffect(() => {
    document.body.classList.add('docopen');
    return () => document.body.classList.remove('docopen');
  }, []);
  useEffect(() => {
    if (!autoPrint || !ready) return;
    const after = () => onClose();
    window.addEventListener('afterprint', after, { once: true });
    const t = setTimeout(() => window.print(), 450);
    return () => {
      clearTimeout(t);
      window.removeEventListener('afterprint', after);
    };
  }, [autoPrint, ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const [bg, setBg] = useState(true);
  useEffect(() => {
    document.body.classList.toggle('docnobg', !bg);
    return () => document.body.classList.remove('docnobg');
  }, [bg]);
  return (
    <div className="overlay">
      <div className="docwrap">
        <DocBar onClose={onClose} />
        <div className="docopts noprint">
          <label>
            <input type="checkbox" checked={bg} onChange={(e) => setBg(e.target.checked)} /> Print
            the background colour (untick to print only the text on pre-printed paper)
          </label>
        </div>
        {ready ? (
          children
        ) : (
          <div className="paper">
            <p>Preparing the document…</p>
          </div>
        )}
      </div>
    </div>
  );
}
