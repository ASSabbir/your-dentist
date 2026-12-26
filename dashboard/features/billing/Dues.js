'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PayForm } from '@/features/billing/PayForm';
import { store } from '@/lib/datastore';
import { bdt, dmy } from '@/lib/format';

// Everyone who still owes money, largest first. "Collect" opens the payment form for their oldest unpaid bill;
// paying it updates the bill, the invoice and the payment sheet by itself.
export function Dues({ user, go }) {
  const { data: rows = [] } = useQuery({
    queryKey: ['dues', user.branchId || ''],
    queryFn: () => store.dues({ branchId: user.branchId || undefined }),
    refetchInterval: 8000,
  });
  const [q, setQ] = useState('');
  const [pay, setPay] = useState(null);
  const s = q.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      !s ||
      [r.patient?.name, r.patient?.phone, r.patient?.patientId].some((v) =>
        String(v || '')
          .toLowerCase()
          .includes(s),
      ),
  );
  const total = rows.reduce((t, r) => t + r.due, 0);
  const bills = rows.reduce((t, r) => t + r.bills.length, 0);
  return (
    <>
      <div className="stats">
        <div className="stat2">
          <span>Total outstanding</span>
          <b>{bdt(total)}</b>
          <small>across all unpaid bills</small>
        </div>
        <div className="stat2">
          <span>Patients with dues</span>
          <b>{rows.length}</b>
          <small>{bills} unpaid bill(s)</small>
        </div>
      </div>
      <div className="card">
        <div className="f" style={{ margin: 0 }}>
          <div>
            <label>Search by name, mobile or Patient ID</label>
            <input value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </div>
      <div className="card">
        {!shown.length ? (
          <p className="note">
            {rows.length ? 'No one matches this search.' : 'No dues. Everyone has paid.'}
          </p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Mobile</th>
                  <th>Bills</th>
                  <th>Oldest bill</th>
                  <th>Last payment</th>
                  <th>Due</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const oldest = r.bills.slice().sort((a, b) => a.date.localeCompare(b.date))[0];
                  return (
                    <tr key={r.patient?.id}>
                      <td>
                        <b>{r.patient?.name}</b>
                        <br />
                        <small>{r.patient?.patientId}</small>
                      </td>
                      <td>{r.patient?.phone || '—'}</td>
                      <td>{r.bills.length}</td>
                      <td className="nowrap">{dmy(oldest.date.slice(0, 10))}</td>
                      <td className="nowrap">
                        {r.lastPaid ? dmy(r.lastPaid.slice(0, 10)) : 'Nothing yet'}
                      </td>
                      <td>
                        <b className="dueamt">{bdt(r.due)}</b>
                      </td>
                      <td className="nowrap">
                        <div className="rowact">
                          {oldest.appointment ? (
                            <button className="b" onClick={() => setPay(oldest.appointment)}>
                              Collect
                            </button>
                          ) : (
                            <small>Old record: use Old records</small>
                          )}
                          <button className="b o" onClick={() => go('Patients', r.patient.id)}>
                            Open patient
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
    </>
  );
}