'use client';
import { to12 } from '@/lib/format';

const LBL = { AVAILABLE: 'Open', BOOKED: 'Booked', UNAVAILABLE: 'Closed' };

// Slots are grouped by part of the day and always shown on the 12-hour clock.
const PARTS = [
  ['Morning', (h) => h < 12],
  ['Afternoon', (h) => h >= 12 && h < 17],
  ['Evening', (h) => h >= 17],
];

export function SlotGrid({ slots, sel, onPick, busy }) {
  const hourOf = (s) => Number(s.time.split(':')[0]);
  return (
    <div className="slot-groups" aria-busy={busy}>
      {PARTS.map(([name, test]) => {
        const list = slots.filter((s) => test(hourOf(s)));
        if (!list.length) return null;
        return (
          <div key={name} className="slot-part">
            <h4>{name}</h4>
            <div className="slots">
              {list.map((s) => {
                const cls = sel?.start === s.start ? 'SEL' : s.state;
                const label = cls === 'SEL' ? 'Selected' : LBL[s.state];
                return (
                  <button
                    key={s.start}
                    className={`slot ${cls}${onPick ? '' : ' static'}`}
                    disabled={s.state !== 'AVAILABLE' || !onPick}
                    aria-pressed={cls === 'SEL'}
                    aria-label={`${to12(s.time)}, ${label}`}
                    onClick={() => onPick(s)}
                  >
                    <span className="slot-time">{to12(s.time)}</span>
                    <small>{label}</small>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {!busy && !slots.some((s) => s.state === 'AVAILABLE') && (
        <p className="note">No open slots on this day. Try the next date.</p>
      )}
    </div>
  );
}
