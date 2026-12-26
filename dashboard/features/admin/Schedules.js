'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';

export function Schedules({ user }) {
  const { data } = useQuery({ queryKey: ['sched'], queryFn: store.schedule });
  const [s, setS] = useState(null);
  const v = s || data;
  const [m, err] = useAct(
    (x) => store.saveSchedule(x, user.name),
    () => setS(null),
  );
  if (!v) return null;
  const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <div className="card">
      <p style={{ marginBottom: 10 }}>
        Applies to all doctors and branches. Add holidays or single-slot closures under Holidays.
      </p>
      <div className="f">
        <div>
          <label>Slot length (minutes)</label>
          <input
            type="number"
            value={v.slotMinutes}
            onChange={(e) => setS({ ...v, slotMinutes: +e.target.value })}
          />
        </div>
        {v.shifts.map((sh, i) => (
          <div key={i}>
            <label>Shift {i + 1} (start – end)</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                value={sh[0]}
                onChange={(e) =>
                  setS({
                    ...v,
                    shifts: v.shifts.map((x, j) => (j === i ? [e.target.value, x[1]] : x)),
                  })
                }
              />
              <input
                value={sh[1]}
                onChange={(e) =>
                  setS({
                    ...v,
                    shifts: v.shifts.map((x, j) => (j === i ? [x[0], e.target.value] : x)),
                  })
                }
              />
            </div>
          </div>
        ))}
      </div>
      <label>Weekly off days</label>
      <div style={{ display: 'flex', gap: 14, margin: '6px 0 14px' }}>
        {D.map((d, i) => (
          <label key={d}>
            <input
              type="checkbox"
              style={{ width: 'auto' }}
              checked={v.offDays.includes(i)}
              onChange={(e) =>
                setS({
                  ...v,
                  offDays: e.target.checked ? [...v.offDays, i] : v.offDays.filter((x) => x !== i),
                })
              }
            />{' '}
            {d}
          </label>
        ))}
      </div>
      {err && <p className="err">{err}</p>}
      <button
        className="b"
        disabled={!s || m.isPending}
        onClick={() => {
          if (
            !/^\d\d:\d\d$/.test(
              v.shifts
                .flat()
                .join('')
                .replace(/(\d\d:\d\d)/g, '$1'),
            ) &&
            false
          )
            return;
          m.mutate(v);
        }}
      >
        Save schedule
      </button>
    </div>
  );
}
