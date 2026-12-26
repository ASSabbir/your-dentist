'use client';
import { useQuery } from '@tanstack/react-query';
import { Badge } from '@/components/Badge';
import { BarChart } from '@/components/charts/BarChart';
import { HBars } from '@/components/charts/HBars';
import { dueState } from '@/features/lab/dueDates';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';

const bdt = (n) => '৳' + Number(n).toLocaleString('en-IN');

const dk = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

const Stat = ({ l, v, sub, tone }) => (
  <div className={`stat2 ${tone || ''}`}>
    <span>{l}</span>
    <b>{v}</b>
    {sub && <small>{sub}</small>}
  </div>
);

export function Overview({ user }) {
  const useOverviewQuery = (k, fn) =>
    useQuery({ queryKey: ['ov', k], queryFn: fn, refetchInterval: 6000 });
  const { data: A = [] } = useOverviewQuery('a', () =>
    store.appointments({ branchId: user.branchId, doctorId: user.doctorId }),
  );
  const { data: I = [] } = useOverviewQuery('i', () => store.invoices());
  const { data: P = [] } = useOverviewQuery('p', () => store.payments());
  const { data: L = [] } = useOverviewQuery('l', store.labOrders);
  const { data: AU = [] } = useOverviewQuery('au', store.audit);
  const { data: PT = [] } = useOverviewQuery('pt', () => store.patients(''));
  const today = dk(new Date());
  const myInv = I.filter((i) => !user.branchId || i.branchId === user.branchId);
  const invBranch = Object.fromEntries(I.map((i) => [i.id, i.branchId]));
  const myPay = P.filter((p) => !user.branchId || invBranch[p.invoiceId] === user.branchId);
  const todayA = A.filter(
    (a) => dk(a.slotStart) === today && !['CANCELLED', 'EXPIRED', 'RESCHEDULED'].includes(a.status),
  );
  const days = Array.from({ length: 14 }, (_, k) => dk(Date.now() - (13 - k) * 864e5));
  const byDay = Object.fromEntries(days.map((d) => [d, 0]));
  myPay.forEach((p) => {
    const d = dk(p.paidAt);
    if (d in byDay) byDay[d] += p.amount;
  });
  const chart = days.map((d) => ({ l: d.slice(8), v: byDay[d] }));
  const meth = {};
  myPay
    .filter((p) => dk(p.paidAt) === today)
    .forEach((p) => {
      meth[p.method] = (meth[p.method] || 0) + p.amount;
    });
  const st = {};
  A.forEach((a) => {
    st[a.status] = (st[a.status] || 0) + 1;
  });
  const collectedToday = myPay
    .filter((p) => dk(p.paidAt) === today)
    .reduce((s, p) => s + p.amount, 0);
  const dues = myInv.filter((i) => i.status !== 'VOID').reduce((s, i) => s + i.due, 0);
  const myLab = L.filter((o) => !user.doctorId || o.doctorId === user.doctorId);
  let stats = [];
  if (user.role === 'admin')
    stats = [
      ['Patients', PT.length, 'registered'],
      ['Today’s appointments', todayA.length, 'across both branches'],
      ['Collected today', bdt(collectedToday), 'after refunds'],
      ['Outstanding dues', bdt(dues), 'unpaid invoice balances'],
      ['Pending payment', A.filter((a) => a.status === 'PENDING_PAYMENT').length, 'held slots'],
      [
        'Open lab orders',
        L.filter((o) => !['REVIEWED'].includes(o.status)).length,
        'not yet reviewed',
      ],
    ];
  else if (user.role === 'manager')
    stats = [
      ['Today’s appointments', todayA.length, 'this branch'],
      ['Booked, not arrived', todayA.filter((a) => a.status === 'BOOKED').length, 'today'],
      ['Waiting to be seen', A.filter((a) => a.status === 'CHECKED_IN').length, 'checked in'],
      ['Collected today', bdt(collectedToday), 'this branch'],
      ['Outstanding dues', bdt(dues), 'this branch'],
    ];
  else if (user.role === 'doctor')
    stats = [
      ['My patients today', todayA.length, 'booked'],
      ['Waiting now', A.filter((a) => a.status === 'CHECKED_IN').length, 'in my queue'],
      ['In consultation', A.filter((a) => a.status === 'IN_CONSULTATION').length, ''],
      [
        'Completed today',
        A.filter((a) => a.status === 'COMPLETED' && dk(a.slotStart) === today).length,
        '',
      ],
      [
        'Reports to review',
        myLab.filter((o) => o.status === 'REPORT_UPLOADED').length,
        'lab reports',
      ],
    ];
  else
    stats = [
      ['New orders', L.filter((x) => x.status === 'ORDERED').length, 'to collect'],
            [
        'Sample taken',
        L.filter((x) => ['SAMPLE_COLLECTED', 'IN_PROGRESS'].includes(x.status)).length,
        'report to upload',
      ],
      ['Overdue', L.filter((x) => dueState(x) === 'late').length, 'past the deadline'],
      ['Due today', L.filter((x) => dueState(x) === 'today').length, 'deadline is today'],
      [
        'With the doctor',
        L.filter((x) => x.status === 'REPORT_UPLOADED').length,
        'waiting for review',
      ],
    ];
  return (
    <>
      <div className="hello">
        <div>
          <h2>
            Good{' '}
            {new Date().toLocaleString('en-GB', {
              timeZone: 'Asia/Dhaka',
              hour: 'numeric',
              hour12: false,
            }) < 12
              ? 'morning'
              : new Date().toLocaleString('en-GB', {
                    timeZone: 'Asia/Dhaka',
                    hour: 'numeric',
                    hour12: false,
                  }) < 17
                ? 'afternoon'
                : 'evening'}
            , {user.name.replace(/\(.*?\)/, '').trim()}
          </h2>
          <p>
            {new Date().toLocaleDateString('en-GB', {
              timeZone: 'Asia/Dhaka',
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
      </div>
      <div className="stats">
        {stats.map(([l, v, sub], k) => (
          <Stat key={l} l={l} v={v} sub={sub} tone={['', 't2', 't3', 't4', 't5', 't6'][k % 6]} />
        ))}
      </div>
      {user.role !== 'lab' && (
        <div className="two">
          <div className="card">
            <h2>Money collected, last 14 days</h2>
            <p className="note">
              Total payments received each day{user.branchId ? ' at your branch' : ''}, after
              refunds.
            </p>
            <BarChart data={chart} />
          </div>
          <div className="card">
            <h2>
              {user.role === 'doctor' ? 'Appointments by status' : 'Collected today by method'}
            </h2>
            {user.role === 'doctor' ? (
              <HBars
                rows={Object.entries(st).map(([l, v]) => ({ l: l.replaceAll('_', ' '), v }))}
              />
            ) : (
              <HBars money rows={Object.entries(meth).map(([l, v]) => ({ l, v }))} />
            )}
          </div>
        </div>
      )}
      <div className="two">
        <div className="card">
          <h2>Today’s schedule</h2>
          {!todayA.length ? (
            <p className="note">No appointments today.</p>
          ) : (
            <table>
              <tbody>
                {todayA.slice(0, 8).map((a) => (
                  <tr key={a.id}>
                    <td>
                      {new Date(a.slotStart).toLocaleTimeString('en-GB', {
                        timeZone: 'Asia/Dhaka',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td>
                      {a.patient?.name}
                      <br />
                      <small>{a.tokenNo}</small>
                    </td>
                    <td>
                      <Badge s={a.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="card">
          <h2>
            {user.role === 'admin'
              ? 'Recent activity'
              : user.role === 'lab'
                ? 'Latest orders'
                : user.role === 'manager'
                  ? 'Booked today, not arrived yet'
                  : 'Lab reports'}
          </h2>
          {user.role === 'manager' ? (
            todayA.filter((a) => a.status === 'BOOKED').length ? (
              todayA
                .filter((a) => a.status === 'BOOKED')
                .slice(0, 7)
                .map((a) => (
                  <p key={a.id} style={{ margin: '8px 0' }}>
                    {a.patient?.name}{' '}
                    <small style={{ color: 'var(--muted)' }}>
                      {a.tokenNo} · {fmt(a.slotStart)}
                    </small>
                  </p>
                ))
            ) : (
              <p className="note">Everyone booked for today has arrived.</p>
            )
          ) : user.role === 'admin' ? (
            AU.slice(0, 7).map((a) => (
              <p key={a.id} style={{ margin: '8px 0' }}>
                <b>{a.actor}</b> · {a.action}
                <br />
                <small style={{ color: 'var(--muted)' }}>{fmt(a.at)}</small>
              </p>
            ))
          ) : (
            (user.role === 'lab' ? L : myLab).slice(0, 7).map((o) => (
              <p key={o.id} style={{ margin: '8px 0' }}>
                {o.test} · {o.patient?.name || ''} <Badge s={o.status} />
              </p>
            ))
          )}
        </div>
      </div>
    </>
  );
}
