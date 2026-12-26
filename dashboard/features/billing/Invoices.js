'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/Badge';
import { Pager } from '@/components/Pager';
import { addDays, bdt, fmt, today } from '@/lib/format';
import { csvDownload } from '@/lib/files';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useDebounce } from '@/hooks/useDebounce';
import { useDocs } from '@/features/documents/useDocs';

const PAGE = 15;

// Search across EVERY patient's bills (name, mobile, Patient ID, old REF.NO or bill number), with filters and pages.
export function Invoices({ user }) {
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 300);
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [branch, setBranch] = useState(user.branchId || '');
  const [page, setPage] = useState(0);
  const docs = useDocs();
  const [ask, setAsk] = useState(null);
  const [reason, setReason] = useState('');
  useEffect(() => setPage(0), [dq, status, from, to, branch]);
  const { data: brs = [] } = useQuery({ queryKey: ['brs'], queryFn: () => store.list('branches') });
  const { data, isFetching } = useQuery({
    queryKey: ['invs', dq, status, from, to, branch, page],
    queryFn: () =>
      store.invoiceSearch({
        q: dq,
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
        branchId: branch || undefined,
        limit: PAGE,
        offset: page * PAGE,
      }),
    placeholderData: keepPreviousData,
  });
  const { data: vr = [] } = useQuery({ queryKey: ['vr'], queryFn: store.voidRequests });
  const pend = vr.filter((x) => x.status === 'PENDING');
  const pendIds = new Set(pend.map((x) => x.invoiceId));
  const [rq, err, setErr] = useAct(
    () => {
      if (!reason.trim()) throw new Error('Please write why this bill should be cancelled.');
      return store.requestVoid({ invoiceId: ask.id, reason: reason.trim(), by: user.name });
    },
    () => {
      setAsk(null);
      setReason('');
    },
  );
  const [d, derr] = useAct(({ id, ok }) => store.decideVoid(id, ok, user.name));
  const rows = data?.rows || [];
  const exportAll = async () => {
    const r = await store.invoiceSearch({
      q: dq,
      status: status || undefined,
      from: from || undefined,
      to: to || undefined,
      branchId: branch || undefined,
      limit: 100000,
    });
    csvDownload(
      'invoices',
      r.rows.map((i) => ({
        Bill: i.billNo,
        Date: i.date.slice(0, 10),
        Patient: i.patient?.name,
        Mobile: i.patient?.phone,
        PatientID: i.patient?.patientId,
        Total: i.total,
        Paid: i.paid,
        Due: i.due,
        Status: i.status,
      })),
    );
  };
  return (
    <>
      {user.role === 'admin' && pend.length > 0 && (
        <div className="card">
          <h2>Bill cancellation requests waiting for you ({pend.length})</h2>
          {derr && <p className="err">{derr}</p>}
          {pend.map((r) => (
            <p key={r.id} style={{ margin: '10px 0' }}>
              Bill <b>{r.billNo || ''}</b> · “{r.reason}” · asked by {r.by} · {fmt(r.at)}{' '}
              <button
                className="b"
                onClick={() =>
                  confirm('Cancel this bill? Money already received is recorded as returned.') &&
                  d.mutate({ id: r.id, ok: true })
                }
              >
                Approve cancellation
              </button>
              <button className="b o" onClick={() => d.mutate({ id: r.id, ok: false })}>
                Keep the bill
              </button>
            </p>
          ))}
        </div>
      )}
      <div className="card noprint">
        <div className="f">
          <div style={{ flex: 2 }}>
            <label>Search all patients: name, mobile, Patient ID, old REF.NO or bill number</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="e.g. Rina, 01712…, YD-000001, 1042"
            />
          </div>
          <div>
            <label>Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All</option>
                            {['PAID', 'PARTIAL', 'UNPAID', 'VOID'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label>To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          {user.role === 'admin' && (
            <div>
              <label>Branch</label>
              <select value={branch} onChange={(e) => setBranch(e.target.value)}>
                <option value="">All</option>
                {brs.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="actions">
          <button
            className="b o"
            onClick={() => {
              setQ('');
              setStatus('');
              setFrom('');
              setTo('');
            }}
          >
            Clear
          </button>
          <button
            className="b o"
            onClick={() => {
              setFrom(today());
              setTo(today());
            }}
          >
            Today
          </button>
          <button
            className="b o"
            onClick={() => {
              setFrom(addDays(today(), -6));
              setTo(today());
            }}
          >
            Last 7 days
          </button>
          <button className="b o" disabled={!data?.total} onClick={exportAll}>
            CSV (all matches)
          </button>
        </div>
        {data && (
          <div className="grid" style={{ marginTop: 10 }}>
            <div className="card stat">
              Bills found<b>{data.total}</b>
            </div>
            <div className="card stat">
              Billed<b>{bdt(data.sum.total)}</b>
            </div>
            <div className="card stat">
              Received<b>{bdt(data.sum.paid)}</b>
            </div>
            <div className="card stat">
              Still due<b>{bdt(data.sum.due)}</b>
            </div>
          </div>
        )}
      </div>
      <div className="card" aria-busy={isFetching}>
        {err && <p className="err">{err}</p>}
        {!rows.length ? (
          <p>
            {dq || status || from || to
              ? 'No bill matches these filters.'
              : 'No invoices yet. Taking a payment creates one.'}
          </p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Bill</th>
                  <th>Date</th>
                  <th>Patient</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Due</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <b>{i.billNo}</b>
                    </td>
                    <td>{fmt(i.date)}</td>
                    <td>
                      {i.patient?.name}
                      <br />
                      <small>
                        {i.patient?.phone} · {i.patient?.patientId}
                      </small>
                    </td>
                    <td>{i.items.map((x) => `${x.name} ×${x.qty}`).join(', ')}</td>
                    <td>{bdt(i.total)}</td>
                    <td>{bdt(i.paid)}</td>
                    <td>{bdt(i.due)}</td>
                    <td>
                      <Badge s={i.status} />
                      {i.voidReason && (
                        <small>
                          <br />
                          {i.voidReason}
                        </small>
                      )}
                      {pendIds.has(i.id) && (
                        <small>
                          <br />
                          Cancellation requested
                        </small>
                      )}
                    </td>
                    <td>
                      <div className="rowact">
                        <button className="b o" onClick={() => docs.view('invoice', i, i.patient)}>
                          View
                        </button>
                        <button className="b" onClick={() => docs.print('invoice', i, i.patient)}>
                          Print
                        </button>
                        {user.role === 'manager' && i.status !== 'VOID' && !pendIds.has(i.id) && (
                          <button
                            className="b o"
                            onClick={() => {
                              setAsk(i);
                              setReason('');
                              setErr('');
                            }}
                          >
                            Request cancellation
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} pageSize={PAGE} total={data?.total || 0} onPage={setPage} />
      </div>
      {ask && (
        <div className="overlay">
          <div className="card modal">
            <h2>Request to cancel Bill {ask.billNo}</h2>
            <p className="note">The administrator must approve this. Nothing changes until then.</p>
            <div className="f">
              <div>
                <label>Why is this bill being cancelled?</label>
                <input
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Wrong service chosen, entered twice"
                />
              </div>
            </div>
            {err && <p className="err">{err}</p>}
            <button className="b" disabled={rq.isPending} onClick={() => rq.mutate()}>
              Send request
            </button>{' '}
            <button className="b o" onClick={() => setAsk(null)}>
              Back
            </button>
          </div>
        </div>
      )}
      {docs.node}
    </>
  );
}
