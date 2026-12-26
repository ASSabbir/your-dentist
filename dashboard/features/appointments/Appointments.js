'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { DocsPanel } from '@/features/billing/DocsPanel';
import { PayForm } from '@/features/billing/PayForm';
import { addDays, bdt, slotRange, today, weekday } from '@/lib/format';
import { csvDownload, saveBlob } from '@/lib/files';
import { pdfDocs } from '@/lib/pdf';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useDebounce } from '@/hooks/useDebounce';

// Day-by-day list. Only one day is ever loaded, so this stays fast however many years of bookings exist.
export function Appointments({ user, go }) {
  const [date, setDate] = useState(today());
  const [doctorId, setDoctorId] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 300);
  const [branch, setBranch] = useState(user.branchId || '');
  const [pay, setPay] = useState(null);
  const [docs, setDocs] = useState(null);
  const { data: brs = [] } = useQuery({ queryKey: ['brs'], queryFn: () => store.list('branches') });
  const { data: doctors = [] } = useQuery({
    queryKey: ['docs-all'],
    queryFn: () => store.doctors(),
  });
  const { data: list = [] } = useQuery({
    queryKey: ['appts', branch, date, dq],
    queryFn: () =>
      store.appointments({
        branchId: branch || undefined,
        date: dq ? undefined : date,
        q: dq || undefined,
      }),
    refetchInterval: 5000,
  });
  const { data: counts = {} } = useQuery({
    queryKey: ['appt-counts', branch, date],
    queryFn: async () => {
      const out = {};
      for (const d of [-1, 0, 1].map((n) => addDays(date, n)))
        out[d] = (await store.appointments({ branchId: branch || undefined, date: d })).filter(
          (a) => !['CANCELLED', 'RESCHEDULED'].includes(a.status),
        ).length;
      return out;
    },
  });
  const { data: bills = {} } = useQuery({
    queryKey: ['bills', list.map((a) => a.id).join(',')],
    queryFn: () => store.billingFor(list.map((a) => a.id)),
    enabled: list.length > 0,
  });
  // `to: 'SENT'` means "send this checked-in patient to the doctor"; anything else is a normal status change
  const [m, err] = useAct(({ id, to }) =>
    to === 'SENT' ? store.sendToDoctor(id, user.name) : store.setStatus(id, to, user.name),
  );
  const rows = list.filter(
    (a) => (!doctorId || a.doctorId === doctorId) && (!status || a.status === status),
  );
  const dn = (id) => doctors.find((d) => d.id === id)?.name || '';
  const canDesk = user.role === 'manager' || user.role === 'admin';
  const exp = () =>
    rows.map((a) => ({
      Token: a.tokenNo,
      Date: a.slotStart.slice(0, 10),
      Slot: slotRange(a.slotStart),
      Patient: a.patient?.name,
      Mobile: a.patient?.phone,
      Doctor: dn(a.doctorId),
      Source: a.source,
      Status: a.status,
      Total: bills[a.id]?.total ?? '',
      Paid: bills[a.id]?.paid ?? '',
      Due: bills[a.id] ? bills[a.id].total - bills[a.id].paid : '',
    }));
  const toPdf = () =>
    saveBlob(
      pdfDocs
        .table(
          'APPOINTMENTS',
          dq ? `Search: ${dq}` : weekday(date),
          [
            { h: 'Token', w: 18 },
            { h: 'Slot', w: 36 },
            { h: 'Patient', w: 48 },
            { h: 'Mobile', w: 30 },
            { h: 'Doctor', w: 44 },
            { h: 'Status', w: 28 },
            { h: 'Due', w: 20, right: true },
          ],
          rows.map((a) => [
            a.tokenNo,
            slotRange(a.slotStart),
            a.patient?.name,
            a.patient?.phone,
            dn(a.doctorId),
            a.status,
            bills[a.id] ? bdt(bills[a.id].total - bills[a.id].paid) : '—',
          ]),
        )
        .blob(),
      `Appointments-${date}.pdf`,
    );
  return (
    <>
      <div className="card noprint">
        <div className="datebar">
          <button
            className="b o"
            onClick={() => setDate(addDays(date, -1))}
            aria-label="Previous day"
          >
            ← Previous day
          </button>
          <div className="dayhead">
            <input
              type="date"
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
            />
            <b>{weekday(date)}</b>
            <small>
              {date === today() ? (
                'Today'
              ) : (
                <button className="link" onClick={() => setDate(today())}>
                  Jump to today
                </button>
              )}{' '}
              · {counts[date] ?? '…'} appointment(s) · yesterday {counts[addDays(date, -1)] ?? '…'}{' '}
              · tomorrow {counts[addDays(date, 1)] ?? '…'}
            </small>
          </div>
          <button className="b o" onClick={() => setDate(addDays(date, 1))} aria-label="Next day">
            Next day →
          </button>
        </div>
        <div className="f" style={{ marginTop: 10 }}>
          {user.role === 'admin' && (
            <div>
              <label>Branch</label>
              <select value={branch} onChange={(e) => setBranch(e.target.value)}>
                <option value="">All branches</option>
                {brs.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div >
            <label>Doctor</label>
            <select  value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">All doctors</option>
              {doctors
                .filter((d) => !branch || d.branches.includes(branch))
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
              {['BOOKED', 'CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].map(
                (s) => (
                  <option key={s} value={s}>
                    {s.replaceAll('_', ' ')}
                  </option>
                ),
              )}
            </select>
          </div>
          <div>
            <label>Search all dates (name, mobile, token, ID)</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Leave empty to see this day only"
            />
          </div>
        </div>
        <div className="actions">
          {canDesk && (
            <button className="b" onClick={() => go?.('Walk-in')}>
              + Walk-in patient
            </button>
          )}
          <button
            className="b o"
            disabled={!rows.length}
            onClick={() => csvDownload(`appointments-${date}`, exp())}
          >
            CSV
          </button>
          <button className="b o" disabled={!rows.length} onClick={toPdf}>
            PDF
          </button>
          <button className="b o" onClick={() => window.print()}>
            Print
          </button>
        </div>
      </div>
      <div className="card printarea">
        <h2 className="onlyprint">Appointments · {dq ? `search “${dq}”` : weekday(date)}</h2>
        {err && <p className="err">{err}</p>}
        {!rows.length ? (
          <p>
            {dq
              ? 'No appointment matches your search.'
              : 'No appointments for this day with these filters.'}
          </p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Patient</th>
                  <th>{dq ? 'Date · slot' : 'Slot'} / doctor</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Paid / Due</th>
                  <th className="noprint">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const b = bills[a.id];
                  const paidFull = b && b.total - b.paid <= 0;
                  const canPay = ['CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED'].includes(a.status);
                  return (
                    <tr key={a.id}>
                      <td className="nowrap">
                        <b>{a.tokenNo}</b>
                      </td>
                      <td>
                        <div className="stack">
                          <b>{a.patient?.name}</b>
                          <small>
                            {a.patient?.phone} · {a.patient?.patientId}
                            {a.patient?.legacyRefNo && ` · REF ${a.patient.legacyRefNo}`}
                          </small>
                        </div>
                      </td>
                      <td>
                        <div className="stack">
                          <b className="nowrap">
                            {dq && `${a.slotStart.slice(0, 10)} · `}
                            {slotRange(a.slotStart)}
                          </b>
                          <small>{dn(a.doctorId)}</small>
                        </div>
                      </td>
                      <td>{a.source}</td>
                      <td>
                        <Badge s={a.status} />
                      </td>
                      <td className="nowrap">
                        {b ? (
                          <div className="stack">
                            <span>
                              Paid <b>{bdt(b.paid)}</b>
                            </span>
                            {b.total - b.paid > 0 ? (
                              <span>
                                Due <b className="dueamt">{bdt(b.total - b.paid)}</b>
                              </span>
                            ) : (
                              <span className="fullpaid">Paid in full</span>
                            )}
                          </div>
                        ) : (
                          <small>No bill yet</small>
                        )}
                      </td>
                      <td className="noprint">
                        <div className="rowact">
                          {canDesk && a.status === 'BOOKED' && (
                            <>
                              <button
                                className="b"
                                disabled={m.isPending}
                                onClick={() => m.mutate({ id: a.id, to: 'CHECKED_IN' })}
                              >
                                Check in
                              </button>
                              <button
                                className="b o"
                                onClick={() =>
                                  confirm(`Mark ${a.patient?.name} as no-show?`) &&
                                  m.mutate({ id: a.id, to: 'NO_SHOW' })
                                }
                              >
                                No-show
                              </button>
                            </>
                          )}
                          {canDesk && a.status === 'NO_SHOW' && (
                            <button
                              className="b"
                              disabled={m.isPending}
                              onClick={() => m.mutate({ id: a.id, to: 'CHECKED_IN' })}
                            >
                              Check in
                            </button>
                          )}
                          {canDesk && canPay && !paidFull && (
                            <button className="b o" onClick={() => setPay(a)}>
                              Take payment
                            </button>
                          )}
                          {canDesk && a.status === 'BOOKED' && (
                            <button
                              className="b o"
                              onClick={() => {
                                const r = prompt('Reason for cancelling? (optional)');
                                if (r !== null) m.mutate({ id: a.id, to: 'CANCELLED' });
                              }}
                            >
                              Cancel
                            </button>
                          )}
                                                    {canDesk &&
                            a.status === 'CHECKED_IN' &&
                            (a.sentToDoctorAt ? (
                              <span className="badge CHECKED_IN">Sent to doctor</span>
                            ) : (
                              <button
                                className="b"
                                disabled={m.isPending}
                                onClick={() => m.mutate({ id: a.id, to: 'SENT' })}
                              >
                                Send to doctor
                              </button>
                            ))}
                          <button className="b o" onClick={() => setDocs(a.patientId)}>
                            Documents
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {pay && (
        <div className="overlay center noprint">
          <PayForm a={pay} user={user} onClose={() => setPay(null)} />
        </div>
      )}
      {docs && (
        <div className="overlay">
          <DocsPanel patientId={docs} onClose={() => setDocs(null)} />
        </div>
      )}
    </>
  );
}
