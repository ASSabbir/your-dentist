// Path: features/queue/QueueBoard.js
'use client';
import { TodaySummary } from './TodaySummary';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { Consultation } from '@/features/doctor/Consultation';
import { useAct } from '@/hooks/useAct';
import { store } from '@/lib/datastore';
import { slotRange, today } from '@/lib/format';

const sentAt = (iso) =>
  new Date(iso).toLocaleTimeString('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: 'numeric',
    minute: '2-digit',
  });

// The doctor's list for today: only patients the front desk has sent in, latest sent on top.
// The doctor cannot call patients; they just open a record.
export function QueueBoard({ user }) {
  const { data: all = [] } = useQuery({
    queryKey: ['dq', user.doctorId],
    queryFn: () => store.appointments({ doctorId: user.doctorId, date: today() }),
    refetchInterval: 4000,
  });
  const sent = all
    .filter((a) => a.sentToDoctorAt && !['CANCELLED', 'RESCHEDULED', 'NO_SHOW'].includes(a.status))
    .sort(
      (a, b) =>
        (a.status === 'COMPLETED') - (b.status === 'COMPLETED') ||
        b.sentToDoctorAt.localeCompare(a.sentToDoctorAt),
    );
  const { data: info = {} } = useQuery({
    queryKey: ['qinfo', sent.map((a) => a.patientId).join(',')],
    queryFn: () => store.queueInfo(sent.map((a) => a.patientId)),
    enabled: sent.length > 0,
  });
  const [open, setOpen] = useState(null);
  const [m, err, setErr] = useAct(({ id, to }) => store.setStatus(id, to, user.name));
  const openRecord = async (a) => {
    setErr('');
    try {
      if (a.status === 'CHECKED_IN') await m.mutateAsync({ id: a.id, to: 'IN_CONSULTATION' });
      setOpen({ ...a, status: a.status === 'CHECKED_IN' ? 'IN_CONSULTATION' : a.status });
    } catch {}
  };
  if (open)
    return (
      <>
        <p className="noprint" style={{ marginBottom: 10 }}>
          <button className="b o" onClick={() => setOpen(null)}>
            ← Back to my patients
          </button>
        </p>
        <Consultation a={open} user={user} done={() => setOpen(null)} />
      </>
    );
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <TodaySummary appointments={all} />
      <div className="card min-w-0 flex-1">
        {err && <p className="err">{err}</p>}
        {!sent.length ? (
          <p>
            No patients have been sent to you yet. The front desk sends a patient here after
            check-in.
          </p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Patient</th>
                  <th>Sent at</th>
                  <th>Slot</th>
                  <th>Status</th>
                  <th>Alerts</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sent.map((a, i) => {
                  const q = info[a.patientId] || {};
                  const latest = i === 0 && a.status !== 'COMPLETED';
                  return (
                    <tr key={a.id} style={latest ? { background: 'var(--brand-50)' } : undefined}>
                      <td>{i + 1}</td>
                      <td>
                        <div className="stack">
                          <b>
                            {a.patient?.name}
                            {latest && (
                              <span className="badge CHECKED_IN" style={{ marginLeft: 8 }}>
                                LATEST
                              </span>
                            )}
                          </b>
                          <small>
                            {[q.age, q.sex].filter(Boolean).join(' · ')} · {a.patient?.patientId}
                            {a.patient?.legacyRefNo && ` · REF ${a.patient.legacyRefNo}`} ·{' '}
                            {q.visits
                              ? `${q.visits} earlier visit${q.visits > 1 ? 's' : ''}`
                              : 'New patient'}
                          </small>
                        </div>
                      </td>
                      <td className="nowrap">{sentAt(a.sentToDoctorAt)}</td>
                      <td className="nowrap">{slotRange(a.slotStart)}</td>
                      <td>
                        <Badge s={a.status} />
                      </td>
                      <td>
                        {q.allergy ? <b className="dueamt">⚠ {q.allergy}</b> : <small>—</small>}
                      </td>
                      <td className="nowrap">
                        {a.status === 'COMPLETED' ? (
                          <button className="b o" onClick={() => setOpen(a)}>
                            View
                          </button>
                        ) : (
                          <button
                            className="b"
                            disabled={m.isPending}
                            onClick={() => openRecord(a)}
                          >
                            Open record
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}