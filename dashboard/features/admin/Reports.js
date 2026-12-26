'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { BarChart } from '@/components/charts/BarChart';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';
import { bdt } from './helpers';

const xlsx = async (name, sheets) => {
  const X = await import('xlsx');
  const wb = X.utils.book_new();
  Object.entries(sheets).forEach(([n, rows]) =>
    X.utils.book_append_sheet(
      wb,
      X.utils.json_to_sheet(rows.length ? rows : [{ note: 'No data' }]),
      n.slice(0, 31),
    ),
  );
  X.writeFile(wb, name + '.xlsx');
};

const csv = (name, rows) => {
  if (!rows.length) return;
  const h = Object.keys(rows[0]);
  const b = new Blob(
    [
      [
        h.join(','),
        ...rows.map((r) => h.map((k) => `"${String(r[k] ?? '').replaceAll('"', '""')}"`).join(',')),
      ].join('\n'),
    ],
    { type: 'text/csv' },
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = name + '.csv';
  a.click();
};

export function Reports() {
  const useReportQuery = (key, fn) => useQuery({ queryKey: ['rp', key], queryFn: fn });
  const { data: a = [] } = useReportQuery('a', () => store.appointments());
  const { data: inv = [] } = useReportQuery('i', () => store.invoices());
  const { data: pay = [] } = useReportQuery('p', () => store.payments());
  const { data: br = [] } = useReportQuery('b', () => store.list('branches'));
  const { data: docs = [] } = useReportQuery('d', () => store.list('doctors'));
  const { data: pts = [] } = useReportQuery('pt', () => store.patients(''));
  const { data: lab = [] } = useReportQuery('lab', store.labOrders);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [bid, setBid] = useState('');
  const inR = (d) => {
    const x = d.slice(0, 10);
    return (!from || x >= from) && (!to || x <= to);
  };
  const ibr = Object.fromEntries(inv.map((i) => [i.id, i.branchId]));
  const P = pay.filter((p) => inR(p.paidAt) && (!bid || ibr[p.invoiceId] === bid));
  const A = a.filter((x) => inR(x.slotStart) && (!bid || x.branchId === bid));
  const by = (rows, key, val) =>
    Object.entries(rows.reduce((o, r) => ({ ...o, [key(r)]: (o[key(r)] || 0) + val(r) }), {}));
  const methods = by(
    P,
    (p) => p.method,
    (p) => p.amount,
  );
  const perBranch = by(
    P,
    (p) => br.find((b) => b.id === ibr[p.invoiceId])?.name || '—',
    (p) => p.amount,
  );
  const doc = docs.map((d) => ({
    Doctor: d.name,
    Appointments: A.filter((x) => x.doctorId === d.id).length,
    Completed: A.filter((x) => x.doctorId === d.id && x.status === 'COMPLETED').length,
    NoShow: A.filter((x) => x.doctorId === d.id && x.status === 'NO_SHOW').length,
  }));
  const dues = inv.filter((i) => i.due > 0 && i.status !== 'VOID' && (!bid || i.branchId === bid));
  const T = ({ rows, h }) => (
    <table>
      <thead>
        <tr>
          {h.map((x) => (
            <th key={x}>{x}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length ? (
          rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={h.length}>No data in this range.</td>
          </tr>
        )}
      </tbody>
    </table>
  );
  const sheets = () => ({
    Payments: P.map((p) => ({
      date: p.paidAt,
      amount: p.amount,
      method: p.method,
      trx: p.trxId,
      purpose: p.purpose,
      received_by: p.receivedBy,
    })),
    Appointments: A.map((x) => ({
      token: x.tokenNo,
      patient: x.patient?.name,
      time: x.slotStart,
      status: x.status,
      source: x.source,
    })),
    Doctors: doc,
    Dues: dues.map((i) => ({
      bill: i.billNo,
      total: i.total,
      paid: i.paid,
      due: i.due,
    })),
  });
  return (
    <div className="printarea">
      <div className="card">
        <div className="f">
          <div>
            <label>From</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label>To</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div>
            <label>Branch</label>
            <select value={bid} onChange={(e) => setBid(e.target.value)}>
              <option value="">All</option>
              {br.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p>
          <b>Money collected: {bdt(P.reduce((s, p) => s + p.amount, 0))}</b>{' '}
          <span className="note">
            (every payment received in the dates and branch chosen above, minus any refunds)
          </span>
        </p>
        <p className="noprint" style={{ marginTop: 10 }}>
          <button className="b o" onClick={() => xlsx('your-dentist-report', sheets())}>
            Export Excel
          </button>
          <button className="b o" onClick={() => window.print()}>
            Print / Save as PDF
          </button>
        </p>
      </div>
      <div className="card">
        <h2>Money collected per day</h2>
        <p className="note">
          Each bar is one day’s total payments, after refunds. Hover a bar for the exact amount.
        </p>
        <BarChart
          data={Object.entries(
            P.reduce((o, p) => {
              const d = p.paidAt.slice(0, 10);
              o[d] = (o[d] || 0) + p.amount;
              return o;
            }, {}),
          )
            .sort()
            .slice(-16)
            .map(([d, v]) => ({ l: d.slice(8), v }))}
        />
      </div>
      <div className="card">
        <h2>Collection by payment method</h2>
        <p className="note">How patients paid: cash, bKash, Nagad or card.</p>
        <T h={['Method', 'Amount']} rows={methods.map(([k, v]) => [k, bdt(v)])} />
        <p style={{ margin: '10px 0' }}>
          <button
            className="b o"
            onClick={() =>
              csv(
                'payments',
                P.map((p) => ({
                  date: p.paidAt,
                  amount: p.amount,
                  method: p.method,
                  trx: p.trxId,
                  purpose: p.purpose,
                  received_by: p.receivedBy,
                })),
              )
            }
          >
            Export payments CSV
          </button>
        </p>
      </div>
      <div className="card">
        <h2>Collection by branch</h2>
        <p className="note">Money collected at each clinic.</p>
        <T h={['Branch', 'Amount']} rows={perBranch.map(([k, v]) => [k, bdt(v)])} />
      </div>
      <div className="card">
        <h2>Doctor activity</h2>
        <p className="note">
          How many appointments each doctor had, how many were completed, and how many patients did
          not attend.
        </p>
        <T
          h={['Doctor', 'Appointments', 'Completed', 'No-show']}
          rows={doc.map((d) => Object.values(d))}
        />
        <p style={{ margin: '10px 0' }}>
          <button
            className="b o"
            onClick={() =>
              csv(
                'appointments',
                A.map((x) => ({
                  token: x.tokenNo,
                  patient: x.patient?.name,
                  time: x.slotStart,
                  status: x.status,
                  source: x.source,
                })),
              )
            }
          >
            Export appointments CSV
          </button>
        </p>
      </div>
      <div className="card">
        <h2>Appointments by status</h2>
        <T
          h={['Status', 'Count']}
          rows={by(
            A,
            (x) => x.status,
            () => 1,
          ).map(([k, v]) => [k.replaceAll('_', ' '), v])}
        />
      </div>
      <div className="card">
        <h2>No-shows and cancellations</h2>
        <T
          h={['Token', 'Patient', 'Time', 'Status']}
          rows={A.filter((x) => ['NO_SHOW', 'CANCELLED'].includes(x.status)).map((x) => [
            x.tokenNo,
            x.patient?.name,
            fmt(x.slotStart),
            x.status.replaceAll('_', ' '),
          ])}
        />
      </div>
      <div className="card">
        <h2>New patients</h2>
        <p>{pts.filter((p) => inR(p.createdAt)).length} registered in this range.</p>
      </div>
      <div className="card">
        <h2>Lab activity</h2>
        <T
          h={['Status', 'Orders']}
          rows={by(
            lab.filter((o) => inR(o.orderedAt)),
            (o) => o.status,
            () => 1,
          ).map(([k, v]) => [k.replaceAll('_', ' '), v])}
        />
      </div>
      <div className="card">
        <h2>Outstanding dues</h2>
        <p className="note">Invoices that are not fully paid yet, and how much is still owed.</p>
        <T
          h={['Bill', 'Total', 'Paid', 'Due']}
          rows={dues.map((i) => [i.billNo, bdt(i.total), bdt(i.paid), bdt(i.due)])}
        />
      </div>
    </div>
  );
}
