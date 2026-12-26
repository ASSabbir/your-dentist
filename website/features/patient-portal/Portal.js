'use client';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Shell from '@/components/layout/Shell';
import { clearSession, setSession, useSession } from '@/lib/session';
import { downloadAll } from '@/lib/docs';
import { downloadSlip } from '@/lib/slip';
import { store } from '@/lib/datastore';
import { useLang } from '@/lib/i18n';
import { Appts } from './Appts';
import { Empty, fmt } from './helpers';
import { Family } from './Family';
import { Profile } from './Profile';

const TABS = [
  'Overview',
  'Appointments',
  'Clinical records',
  'Prescriptions',
  'Lab reports',
  'Invoices',
  'Payments',
  'Documents',
  'Family',
  'Profile',
];

const dmy = (d) =>
  new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' }).replaceAll('/', '.');

const bdt = (n) => '৳' + Number(n).toLocaleString('en-IN');

async function openFile(f) {
  const b = await (await fetch(f.data)).blob();
  const ty = f.type || b.type || '';
  const u = URL.createObjectURL(b);
  if (/^(application\/pdf|image\/|text\/)/.test(ty) && window.open(u, '_blank')) return;
  const a = document.createElement('a');
  a.href = u;
  a.download = f.name;
  a.click();
}

function Doc({ children, onClose }) {
  return (
    <div className="overlay">
      <div className="paper printarea">
        {children}
        <p className="noprint" style={{ marginTop: 20 }}>
          <button className="btn" onClick={() => window.print()}>
            Print / Save as PDF
          </button>{' '}
          <button className="btn ghost" onClick={onClose}>
            Close
          </button>
        </p>
      </div>
    </div>
  );
}

export default function Portal() {
  const { t: L } = useLang();
  const ses = useSession();
  const r = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState('Overview');
    useEffect(() => {
    // /patient#family opens the Family tab (used by the booking form)
    if (window.location.hash.toLowerCase() === '#family') setTab('Family');
  }, []);
  const [doc, setDoc] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (ses === null) r.replace('/login?next=/patient');
  }, [ses]);
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles', ses?.accountId],
    queryFn: () => store.myProfiles(ses.accountId),
    enabled: !!ses,
  });
  const pid = profiles.some((p) => p.id === ses?.profileId) ? ses.profileId : profiles[0]?.id;
  const prof = profiles.find((p) => p.id === pid);
  const { data: d } = useQuery({
    queryKey: ['portal', ses?.accountId, pid],
    queryFn: () => store.portal({ accountId: ses.accountId, patientId: pid }),
    enabled: !!(ses && pid),
    refetchInterval: 5000,
  });
  const act = useMutation({
    mutationFn: (x) => x.fn(),
    onSuccess: () => {
      setErr('');
      qc.invalidateQueries({ queryKey: ['portal'] });
      qc.invalidateQueries({ queryKey: ['slots'] });
      qc.invalidateQueries({ queryKey: ['profiles'] });
    },
    onError: (e) => setErr(e.message),
  });
  if (!ses || !prof || !d)
    return (
      <Shell padded>
        <p className="note">Loading your portal…</p>
      </Shell>
    );
  const upcoming = d.appointments
    .filter(
      (a) =>
        ['BOOKED', 'CHECKED_IN'].includes(a.status) && new Date(a.slotStart) > Date.now() - 36e5,
    )
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart))[0];
  const due = d.invoices.filter((i) => i.status !== 'VOID').reduce((s, i) => s + i.due, 0);
  return (
    <Shell padded>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div>
          <h2>{prof.name}</h2>
          <p className="note">Patient ID {prof.patientId}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {profiles.length > 1 && (
            <select value={pid} onChange={(e) => setSession({ ...ses, profileId: e.target.value })}>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.parentPatientId ? ' (family)' : ''}
                </option>
              ))}
            </select>
          )}
          <button
            className="btn ghost"
            onClick={() => {
              clearSession();
              r.push('/');
            }}
          >
            {L('Sign out')}
          </button>
        </div>
      </div>
      <div className="ptabs" role="tablist">
        {TABS.map((x) => (
          <button
            key={x}
            role="tab"
            aria-selected={x === tab}
            className={x === tab ? 'on' : ''}
            onClick={() => {
              setTab(x);
              setErr('');
            }}
          >
            {L(x)}
          </button>
        ))}
      </div>
      {err && (
        <p className="err" role="alert">
          {err}
        </p>
      )}
      {tab === 'Overview' && (
        <div className="pgrid">
          <div className="book">
            <h3>{L('Next appointment')}</h3>
            {upcoming ? (
              <div
                style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 16, marginTop: 10 }}
              >
                <div>
                  <p className="token">{upcoming.tokenNo}</p>
                  <p>{fmt(upcoming.slotStart)}</p>
                  <p className="note">
                    {upcoming.doctorName} · {upcoming.branchName} ·{' '}
                    {upcoming.status.replaceAll('_', ' ')}
                  </p>
                </div>
                <QRCodeSVG value={upcoming.qrRef} size={96} />
              </div>
            ) : (
              <Empty t="Nothing booked." />
            )}
            {upcoming && (
              <button
                className="btn ghost"
                style={{ marginTop: 12, marginRight: 8 }}
                onClick={() => downloadSlip({ ...upcoming, patient: prof })}
              >
                Download slip (PDF)
              </button>
            )}
            <a className="btn" style={{ marginTop: 12 }} href="/#book">
              {L('Book appointment')}
            </a>
          </div>
          <div className="book">
            <h3>{L('Balance due')}</h3>
            <p className="token">{bdt(due)}</p>
            <h3 style={{ marginTop: 18 }}>{L('Recent activity')}</h3>
            {d.notifications.slice(0, 5).map((n) => (
              <p key={n.id} className="note">
                {fmt(n.at)} · {n.text}
              </p>
            ))}
            {!d.notifications.length && <Empty t="No activity yet." />}
          </div>
        </div>
      )}
      {tab === 'Appointments' && <Appts d={d} prof={prof} ses={ses} act={act} />}
      {tab === 'Clinical records' &&
        (d.records.length ? (
          d.records.map((x) => (
            <div className="book" key={x.id} style={{ marginBottom: 14 }}>
              <b>{fmt(x.createdAt)}</b> · {x.doctorName} · v{x.version}
              {Object.entries(x.fields).map(([k, v]) => (
                <p key={k}>
                  <span className="note">{k.replaceAll('_', ' ')}:</span> {v || '—'}
                </p>
              ))}
              {x.consent && (
                <p className="note">
                  Consent: {x.consent.signer} ({x.consent.relation}), {x.consent.anaesthesia}{' '}
                  anaesthesia, {fmt(x.consent.signedAt)}
                </p>
              )}
            </div>
          ))
        ) : (
          <Empty t="No finalized records yet. Your clinic decides which fields appear here." />
        ))}
      {tab === 'Prescriptions' &&
        (d.prescriptions.length ? (
          d.prescriptions.map((x) => (
            <div className="book" key={x.id} style={{ marginBottom: 14 }}>
              <b>{dmy(x.finalizedAt)}</b> · {x.doctorName} · {x.diagnosis}
              <p className="note">{x.items.map((i) => `${i.drug} ${i.dose}`).join(', ')}</p>
              <button className="btn ghost" onClick={() => setDoc({ rx: x })}>
                View / print
              </button>
            </div>
          ))
        ) : (
          <Empty t="No prescriptions yet." />
        ))}
      {tab === 'Lab reports' &&
        (d.labReports.length ? (
          d.labReports.map((o) => (
            <div className="book" key={o.id} style={{ marginBottom: 14 }}>
              <b>{o.test}</b> · reviewed {fmt(o.review.at)} by {o.review.by}
              {o.review.comments && (
                <p style={{ margin: '6px 0' }}>
                  <span className="note">Doctor's review:</span> {o.review.comments}
                </p>
              )}
              <div style={{ marginTop: 8 }}>
                {(o.reports || []).map((x) => (
                  <span key={x.version} style={{ marginRight: 10 }}>
                    {x.hasFile ? (
                      <button
                        className="btn ghost"
                        onClick={() =>
                          act.mutate({
                            fn: async () =>
                              openFile(
                                await store.portalLabFile({
                                  accountId: ses.accountId,
                                  patientId: prof.id,
                                  orderId: o.id,
                                  version: x.version,
                                }),
                              ),
                          })
                        }
                      >
                        View {x.name}
                      </button>
                    ) : (
                      <span className="note">{x.name} (sample, no file)</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          ))
        ) : (
          <Empty t="Reports appear here after your doctor reviews them." />
        ))}
      {tab === 'Invoices' &&
        (d.invoices.length ? (
          <table>
            <thead>
              <tr>
                <th>Bill</th>
                <th>Date</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {d.invoices.map((i) => (
                <tr key={i.id}>
                  <td>{i.billNo}</td>
                  <td>{dmy(i.date)}</td>
                  <td>{bdt(i.total)}</td>
                  <td>{bdt(i.paid)}</td>
                  <td>{bdt(i.due)}</td>
                  <td>{i.status}</td>
                  <td>
                    <button className="btn ghost" onClick={() => setDoc({ inv: i })}>
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty t="No invoices yet." />
        ))}
      {tab === 'Payments' &&
        (d.payments.length ? (
          <div className="printarea">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Purpose</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {d.payments.map((p) => (
                  <tr key={p.id}>
                    <td>{dmy(p.paidAt)}</td>
                    <td>{bdt(p.amount)}</td>
                    <td>{p.purpose}</td>
                    <td>{p.remarks || p.method}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="noprint" style={{ marginTop: 14 }}>
              <button className="btn ghost" onClick={() => window.print()}>
                Print payment sheet
              </button>
            </p>
          </div>
        ) : (
          <Empty t="No payments yet." />
        ))}
      {tab === 'Documents' && (
        <div className="book">
          <p>
            Download everything for {prof.name}: invoices, prescriptions, reviewed lab reports,
            visible record fields and the payment sheet.
          </p>
          <button className="btn" style={{ marginTop: 14 }} onClick={() => downloadAll(d, prof)}>
            {L('Download all (ZIP)')}
          </button>
          <p className="note" style={{ marginTop: 10 }}>
            Files are generated in your browser. Lab report files can be opened from the Lab reports
            tab.
          </p>
        </div>
      )}
      {tab === 'Family' && <Family profiles={profiles} ses={ses} act={act} />}
      {tab === 'Profile' && <Profile prof={prof} ses={ses} act={act} />}
      {doc?.inv && (
        <Doc onClose={() => setDoc(null)}>
          <h3>YOUR DENTIST</h3>
          <h2>BILL INVOICE</h2>
          <p>
            Bill No {doc.inv.billNo} · {dmy(doc.inv.date)} · {prof.name}
          </p>
          <table>
            <tbody>
              {doc.inv.items.map((x, i) => (
                <tr key={i}>
                  <td>{x.name}</td>
                  <td>
                    {bdt(x.rate)} × {x.qty}
                  </td>
                  <td>{bdt(x.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Total {bdt(doc.inv.total)} · Paid {bdt(doc.inv.paid)} · Due {bdt(doc.inv.due)}
          </p>
          <p>{doc.inv.words}</p>
          <span className="stamp">{doc.inv.status}</span>
        </Doc>
      )}
      {doc?.rx && (
        <Doc onClose={() => setDoc(null)}>
          <h3>YOUR DENTIST</h3>
          <p>
            {doc.rx.doctorName} · {dmy(doc.rx.finalizedAt)} · {prof.name} ({prof.patientId})
          </p>
          <p>Diagnosis: {doc.rx.diagnosis}</p>
          <table>
            <thead>
              <tr>
                <th>Medicine</th>
                <th>Dose</th>
                <th>Frequency</th>
                <th>Duration</th>
                <th>Instruction</th>
              </tr>
            </thead>
            <tbody>
              {doc.rx.items.map((i, k) => (
                <tr key={k}>
                  <td>{i.drug}</td>
                  <td>{i.dose}</td>
                  <td>{i.frequency}</td>
                  <td>{i.duration}</td>
                  <td>{i.instruction}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {doc.rx.advice && <p>Advice: {doc.rx.advice}</p>}
          {doc.rx.nextVisit && <p>Next visit: {dmy(doc.rx.nextVisit)}</p>}
        </Doc>
      )}
    </Shell>
  );
}
