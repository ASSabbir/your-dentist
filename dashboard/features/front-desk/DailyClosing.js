'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fmt, today } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { bdt } from './helpers';

export function DailyClosing({ user }) {
  const [date, setDate] = useState(today());
  const [actual, setActual] = useState('');
  const [opening, setOpening] = useState(null);
  const [remarks, setRemarks] = useState('');
  const { data: pv } = useQuery({
    queryKey: ['cp', user.branchId, date],
    queryFn: () => store.closingPreview({ branchId: user.branchId, date }),
  });
  const { data: hist = [] } = useQuery({
    queryKey: ['cls', user.branchId],
    queryFn: () => store.closings(user.branchId),
  });
  const [m, err] = useAct(() =>
    store.saveClosing({
      branchId: user.branchId,
      date,
      opening: opening ?? pv.opening,
      cashReceived: pv.cashReceived,
      cashRefunds: pv.cashRefunds,
      actual: Number(actual),
      remarks,
      by: user.name,
    }),
  );
  if (!pv) return <p>Loading…</p>;
  const op = opening ?? pv.opening;
  const exp = op + pv.cashReceived - pv.cashRefunds;
  const diff = Number(actual || 0) - exp;
  return (
    <>
      <div className="card">
        <div className="f">
          <div>
            <label>Date</label>
            <input
              type="date"
              max={today()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>
        {pv.done ? (
          <p className="ok">
            Closed by {pv.done.by} at {fmt(pv.done.at)}. Expected {bdt(pv.done.expected)}, counted{' '}
            {bdt(pv.done.actual)}, difference {bdt(pv.done.difference)}.
          </p>
        ) : (
          <>
            <div className="grid">
              <div className="card stat">
                Opening cash
                <b>
                  <input type="number" value={op} onChange={(e) => setOpening(+e.target.value)} />
                </b>
              </div>
              <div className="card stat">
                Cash received<b>{bdt(pv.cashReceived)}</b>
              </div>
              <div className="card stat">
                Cash refunds<b>{bdt(pv.cashRefunds)}</b>
              </div>
              <div className="card stat">
                Expected closing<b>{bdt(exp)}</b>
              </div>
            </div>
            <div className="f">
              <div>
                <label>Actual cash counted</label>
                <input type="number" value={actual} onChange={(e) => setActual(e.target.value)} />
              </div>
              <div>
                <label>Difference</label>
                <input readOnly value={actual === '' ? '' : bdt(diff)} />
              </div>
              <div>
                <label>Remarks {diff !== 0 && actual !== '' && '(required)'}</label>
                <input value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              </div>
            </div>
            {err && <p className="err">{err}</p>}
            <button
              className="b"
              disabled={actual === '' || m.isPending}
              onClick={() => m.mutate()}
            >
              Submit closing
            </button>
          </>
        )}
      </div>
      <div className="card">
        <h2>Previous closings</h2>
        {!hist.length ? (
          <p>None yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Expected</th>
                <th>Counted</th>
                <th>Difference</th>
                <th>By</th>
              </tr>
            </thead>
            <tbody>
              {hist.map((c) => (
                <tr key={c.id}>
                  <td>{c.date}</td>
                  <td>{bdt(c.expected)}</td>
                  <td>{bdt(c.actual)}</td>
                  <td>{bdt(c.difference)}</td>
                  <td>{c.by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
