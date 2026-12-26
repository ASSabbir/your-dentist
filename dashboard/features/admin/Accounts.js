'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { BarChart } from '@/components/charts/BarChart';
import { HBars } from '@/components/charts/HBars';
import { csvDownload } from '@/lib/files';
import { store } from '@/lib/datastore';
import { bdt, dmy, fmt, today } from '@/lib/format';

const ago = (n) => {
  const d = new Date(Date.now() + 6 * 3600e3 - n * 86400e3);
  return d.toISOString().slice(0, 10);
};
const RANGES = [
  ['Today', () => [today(), today()]],
  ['Last 7 days', () => [ago(6), today()]],
  ['Last 30 days', () => [ago(29), today()]],
  ['This month', () => [today().slice(0, 8) + '01', today()]],
];

// The clinic's money in one place: what was billed, collected and is still owed, and where it came from.
export function Accounts() {
  const [range, setRange] = useState(2);
  const [custom, setCustom] = useState(null);
  const [branchId, setBranchId] = useState('');
  const [from, to] = custom || RANGES[range][1]();
  const { data: brs = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const { data: d } = useQuery({
    queryKey: ['accounts', from, to, branchId],
    queryFn: () => store.accountsSummary({ from, to, branchId: branchId || undefined }),
  });
  if (!d) return <p className="note">Loading…</p>;
  const k = d.kpi;
  const collectedRate = k.netBilled ? Math.round((k.collected / k.netBilled) * 100) : 0;
  const exportCsv = () =>
    csvDownload(`accounts_${from}_to_${to}.csv`, [
      ...Object.entries({
        Billed: k.billed,
        Discounts: k.discounts,
        'Net billed': k.netBilled,
        Received: k.received,
        Refunds: k.refunds,
        Collected: k.collected,
        'Still due': k.due,
      }).map(([a, b]) => ({ Section: 'Summary', Item: a, Amount: b })),
      ...d.byMethod.map((x) => ({ Section: 'Method', Item: x.l, Amount: x.v })),
      ...d.byAccount.map((x) => ({ Section: 'Account', Item: x.l, Amount: x.v })),
      ...d.byBranch.map((x) => ({ Section: 'Branch (billed)', Item: x.l, Amount: x.v })),
      ...d.byDoctor.map((x) => ({ Section: 'Doctor (billed)', Item: x.l, Amount: x.v })),
      ...d.byService.map((x) => ({ Section: 'Service (billed)', Item: x.l, Amount: x.v })),
    ]);
  return (
    <>
      <div className="card">
        <div className="rowbetween">
          <div className="rowact">
            {RANGES.map(([l], i) => (
              <button
                key={l}
                className={!custom && range === i ? 'b' : 'b o'}
                onClick={() => {
                  setCustom(null);
                  setRange(i);
                }}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="rowact">
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">All branches</option>
              {brs.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <button className="b o" onClick={exportCsv}>
              Export CSV
            </button>
            <button className="b o" onClick={() => window.print()}>
              Print
            </button>
          </div>
        </div>
        <div className="f" style={{ margin: '12px 0 0' }}>
          <div>
            <label>From</label>
            <input type="date" value={from} onChange={(e) => setCustom([e.target.value, to])} />
          </div>
          <div>
            <label>To</label>
            <input type="date" value={to} onChange={(e) => setCustom([from, e.target.value])} />
          </div>
        </div>
        <p className="note" style={{ marginTop: 8 }}>
          {dmy(from)} to {dmy(to)} · {k.bills} bill(s) · {k.patients} patient(s)
        </p>
      </div>

      <div className="stats">
        <div className="stat2">
          <span>Net billed</span>
          <b>{bdt(k.netBilled)}</b>
          <small>after {bdt(k.discounts)} discount</small>
        </div>
        <div className="stat2">
          <span>Collected</span>
          <b>{bdt(k.collected)}</b>
          <small>
            {bdt(k.received)} received − {bdt(k.refunds)} refunds
          </small>
        </div>
        <div className="stat2">
          <span>Still due</span>
          <b className={k.due ? 'dueamt' : ''}>{bdt(k.due)}</b>
          <small>unpaid balances</small>
        </div>
        <div className="stat2">
          <span>Collection rate</span>
          <b>{collectedRate}%</b>
          <small>of net billed</small>
        </div>
        <div className="stat2">
          <span>Average bill</span>
          <b>{bdt(k.avgBill)}</b>
          <small>per bill</small>
        </div>
      </div>

      <div className="two">
        <div className="card">
          <h2>Money collected per day</h2>
          <p className="note">Payments received each day, after refunds.</p>
          {d.series.length ? (
            <BarChart data={d.series} />
          ) : (
            <p className="note">No payments in this period.</p>
          )}
        </div>
        <div className="card">
          <h2>By payment method</h2>
          <HBars rows={d.byMethod} money />
          {d.byAccount.length > 0 && (
            <>
              <h3 style={{ margin: '18px 0 0' }}>By account</h3>
              <HBars rows={d.byAccount} money />
            </>
          )}
        </div>
      </div>

      <div className="two">
        <div className="card">
          <h2>Billed by doctor</h2>
          <HBars rows={d.byDoctor} money />
        </div>
        <div className="card">
          <h2>Billed by branch</h2>
          <HBars rows={d.byBranch} money />
          <h3 style={{ margin: '18px 0 0' }}>Top services</h3>
          <HBars rows={d.byService} money />
        </div>
      </div>

      <>
        <div className="card">
          <h2>Largest dues</h2>
          {!d.topDues.length ? (
            <p className="note">Nothing is owed.</p>
          ) : (
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Bill</th>
                    <th>Patient</th>
                    <th>Date</th>
                    <th>Due</th>
                  </tr>
                </thead>
                <tbody>
                  {d.topDues.map((x) => (
                    <tr key={x.billNo}>
                      <td>{x.billNo}</td>
                      <td>
                        {x.patient}
                        <br />
                        <small>{x.patientId}</small>
                      </td>
                      <td className="nowrap">{dmy(x.date.slice(0, 10))}</td>
                      <td>
                        <b className="dueamt">{bdt(x.due)}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <h2>Latest transactions</h2>
          {!d.recent.length ? (
            <p className="note">No payments in this period.</p>
          ) : (
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Patient</th>
                    <th>Method</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {d.recent.map((x, i) => (
                    <tr key={i}>
                      <td className="nowrap">{fmt(x.at)}</td>
                      <td>
                        {x.patient}
                        <br />
                        <small>{x.by}</small>
                      </td>
                      <td>
                        {x.method}
                        {x.account && (
                          <>
                            <br />
                            <small>{x.account}</small>
                          </>
                        )}
                      </td>
                      <td>
                        <b className={x.amount < 0 ? 'dueamt' : ''}>{bdt(x.amount)}</b>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </>
    </>
  );
}