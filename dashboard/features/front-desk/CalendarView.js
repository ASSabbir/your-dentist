'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { addDays, slotRange, today, weekday } from '@/lib/format';
import { csvDownload, saveBlob } from '@/lib/files';
import { pdfDocs } from '@/lib/pdf';
import { store } from '@/lib/datastore';

export function CalendarView({ user }) {
  const [date, setDate] = useState(today());
  const { data: docs = [] } = useQuery({ queryKey: ['docs-all'], queryFn: () => store.doctors() });
  const { data: sc } = useQuery({ queryKey: ['sched'], queryFn: store.schedule });
  const { data: ap = [] } = useQuery({
    queryKey: ['cal', user.branchId, date],
    queryFn: () => store.appointments({ branchId: user.branchId, date }),
    refetchInterval: 5000,
  });
  const { data: sx = [] } = useQuery({
    queryKey: ['l-ex'],
    queryFn: () => store.list('exceptions'),
  });
  const times = [];
  (sc?.shifts || []).forEach(([s0, e]) => {
    let [h, mi] = s0.split(':').map(Number);
    const [eh, em] = e.split(':').map(Number);
    while (h * 60 + mi + sc.slotMinutes <= eh * 60 + em) {
      times.push(`${pad(h)}:${pad(mi)}`);
      mi += sc.slotMinutes;
      if (mi >= 60) {
        h++;
        mi -= 60;
      }
    }
  });
  const live = (a) => !['CANCELLED', 'EXPIRED', 'RESCHEDULED'].includes(a.status);
  const off = sc && sc.offDays.includes(new Date(date + 'T12:00:00+06:00').getUTCDay());
  const here = (d) => !user.branchId || d.branches.includes(user.branchId);
  const cell = (d, t) =>
    ap.find((x) => x.doctorId === d.id && x.slotStart === `${date}T${t}:00+06:00` && live(x));
  const rowsOut = () =>
    times.map((t) => ({
      Slot: slotRange(`${date}T${t}:00+06:00`, sc.slotMinutes),
      ...Object.fromEntries(
        docs.map((d) => [
          d.name,
          here(d)
            ? cell(d, t)
              ? `${cell(d, t).tokenNo} ${cell(d, t).patient?.name} (${cell(d, t).status})`
              : ''
            : 'Not at this branch',
        ]),
      ),
    }));
  const pdf = () =>
    saveBlob(
      pdfDocs
        .table(
          'CALENDAR',
          weekday(date),
          [{ h: 'Slot', w: 30 }, ...docs.map((d) => ({ h: d.name, w: 40 }))],
          rowsOut().map((r) => Object.values(r)),
        )
        .blob(),
      `Calendar-${date}.pdf`,
    );
  return (
    <div className="card">
      <div className="f noprint" style={{ alignItems: 'end' }}>
        <div>
          <label>Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
        </div>
        <div>
          <button className="b o" onClick={() => setDate(addDays(date, -1))}>
            ← Previous
          </button>
          <button className="b o" onClick={() => setDate(today())}>
            Today
          </button>
          <button className="b o" onClick={() => setDate(addDays(date, 1))}>
            Next →
          </button>
        </div>
        <div>
          <button
            className="b o"
            disabled={!times.length}
            onClick={() => csvDownload(`calendar-${date}`, rowsOut())}
          >
            CSV
          </button>
          <button className="b o" disabled={!times.length} onClick={pdf}>
            PDF
          </button>
          <button className="b o" onClick={() => window.print()}>
            Print
          </button>
        </div>
      </div>
      <div className="printarea">
        <h2 className="onlyprint">Calendar · {weekday(date)}</h2>
        <p className="note">
          {docs.length} doctors shown. A grey column means that doctor does not sit at this branch.
        </p>
        {off && <p className="err">This is a weekly off day.</p>}
        <div style={{ overflow: 'auto' }}>
          <table className="caltable">
            <thead>
              <tr>
                <th>Slot</th>
                {docs.map((d) => (
                  <th key={d.id} className={here(d) ? '' : 'offcol'}>
                    {d.name}
                    {!here(d) && (
                      <small>
                        <br />
                        Not at this branch
                      </small>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {times.map((t) => (
                <tr key={t}>
                  <td>
                    <b>{slotRange(`${date}T${t}:00+06:00`, sc.slotMinutes)}</b>
                  </td>
                  {docs.map((d) => {
                    const a = cell(d, t);
                    return (
                      <td key={d.id} className={here(d) ? '' : 'offcol'}>
                        {!here(d) ? (
                          ''
                        ) : a ? (
                          <div className="calcell">
                            <b>{a.patient?.name}</b>
                            <small>
                              #{a.tokenNo.slice(-3)} · {a.patient?.phone}
                            </small>
                            <span className={`badge ${a.status}`}>
                              {a.status.replaceAll('_', ' ')}
                            </span>
                          </div>
                        ) : (
                          <span style={{ color: '#aab8bc' }}>{off ? 'Closed' : '—'}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const pad = (n) => String(n).padStart(2, '0');
