'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { downloadSlip } from '@/lib/slip';
import { store } from '@/lib/datastore';
import { to12, today } from '@/lib/format';
import { Empty, fmt } from './helpers';

export function Appts({ d, prof, ses, act }) {
  const [rs, setRs] = useState(null);
  const [date, setDate] = useState(today());
  const { data: slots = [] } = useQuery({
    queryKey: ['slots', rs?.doctorId, rs?.branchId, date, 'rs'],
    queryFn: () => store.slots({ doctorId: rs.doctorId, branchId: rs.branchId, date }),
    enabled: !!rs,
  });
  if (!d.appointments.length) return <Empty t="No appointments yet." />;
  return (
    <>
      {rs && (
        <div className="book" style={{ marginBottom: 18 }}>
          <h3>Move {rs.tokenNo} to a new time</h3>
          <div style={{ maxWidth: 220, margin: '10px 0' }}>
            <input
              type="date"
              min={today()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="slots">
            {slots.map((s) => (
              <button
                key={s.start}
                className={`slot ${s.state}`}
                disabled={s.state !== 'AVAILABLE'}
                onClick={() =>
                  act.mutate({
                    fn: () =>
                      store
                        .reschedule({
                          accountId: ses.accountId,
                          appointmentId: rs.id,
                          slotStart: s.start,
                        })
                        .then(() => setRs(null)),
                  })
                }
              >
                {to12(s.time)}
                <small>
                  {{ AVAILABLE: 'Open', BOOKED: 'Booked', UNAVAILABLE: 'Closed' }[s.state]}
                </small>
              </button>
            ))}
          </div>
          <button className="btn ghost" onClick={() => setRs(null)}>
            Keep current time
          </button>
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>Token</th>
            <th>When</th>
            <th>Doctor</th>
            <th>Branch</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {d.appointments.map((a) => (
            <tr key={a.id}>
              <td>{a.tokenNo}</td>
              <td>{fmt(a.slotStart)}</td>
              <td>{a.doctorName}</td>
              <td>{a.branchName}</td>
              <td>{a.status.replaceAll('_', ' ')}</td>
              <td>
                {a.status === 'BOOKED' && (
                  <>
                    <button
                      className="btn ghost"
                      onClick={() => downloadSlip({ ...a, patient: prof })}
                    >
                      Slip (PDF)
                    </button>{' '}
                    <button className="btn ghost" onClick={() => setRs(a)}>
                      Reschedule
                    </button>{' '}
                    <button
                      className="btn ghost"
                      onClick={() =>
                        confirm('Cancel this appointment?') &&
                        act.mutate({
                          fn: () =>
                            store.cancelByPatient({
                              accountId: ses.accountId,
                              appointmentId: a.id,
                            }),
                        })
                      }
                    >
                      Cancel
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
