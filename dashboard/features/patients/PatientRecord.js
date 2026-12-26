// Path: features/patients/PatientRecord.js
'use client';
import { useQuery } from '@tanstack/react-query';
import { Fragment, useState } from 'react';
import { Badge } from '@/components/Badge';
import { bdt, dmy, fmt, initials, slotRange } from '@/lib/format';
import { openFile, saveBlob } from '@/lib/files';
import { patientZip } from '@/lib/pdf';
import { store } from '@/lib/datastore';
import { useDocs } from '@/features/documents/useDocs';
import { useRefs } from '@/features/documents/useRefs';

const SECTIONS = [
  ['invoices', 'Invoices'],
  ['payments', 'Payments'],
  ['prescriptions', 'Prescriptions'],
  ['records', 'Clinical records'],
  ['sheet', 'Payment sheet'],
  ['scans', 'Scanned copies'],
  ['lab', 'Lab reports'],
  ['visits', 'Appointments'],
];

export function PatientRecord({ id, go }) {
  const { data: f, isLoading } = useQuery({
    queryKey: ['pfull', id],
    queryFn: () => store.patientFull(id),
  });
  const docs = useDocs();
  const { doctors, branches } = useRefs();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const back = (
    <button className="b o" onClick={() => go('Patients')}>
      ← All patients
    </button>
  );
  if (isLoading) return <p>Loading patient…</p>;
  if (!f)
    return (
      <div className="card">
        <p>This patient could not be found.</p>
        {back}
      </div>
    );
  const p = f.patient;
  const live = f.invoices.filter((i) => i.status !== 'VOID');
  const due = live.reduce((s, i) => s + (i.due || 0), 0);
  const paid = f.payments.reduce((s, x) => s + x.amount, 0);
  // A visit = the patient actually came (checked in, with the doctor, or finished).
  const came = f.appointments.filter((x) =>
    ['CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED'].includes(x.status),
  );
  const lastVisit = came
    .map((x) => x.slotStart)
    .sort()
    .pop();
  const next = f.appointments
    .filter((x) => x.status === 'BOOKED' && new Date(x.slotStart) > new Date())
    .map((x) => x.slotStart)
    .sort()[0];
  const day = (iso) => (iso ? dmy(iso.slice(0, 10)) : '');
  const details = [
    ['Patient ID', p.patientId],
    ['Mobile', p.phone],
    ['Age / sex', [p.age, p.sex].filter(Boolean).join(' · ')],
    ['Marital status', p.maritalStatus],
    ['Occupation', p.occupation],
    ['Address', p.address],
    ['Email', p.email],
    ['Referred by', p.referredBy],
    ['Old REF.NO', p.legacyRefNo],
    ['Registered', day(p.createdAt)],
  ];
  const stats = [
    ['Total visits', came.length, lastVisit ? `Last: ${day(lastVisit)}` : 'No visit yet'],
    ['Total paid', bdt(paid), `${f.payments.length} payment(s)`],
    ['Balance due', bdt(due), due ? 'To be collected' : 'Nothing due', due ? 'text-bad' : ''],
    ['Next appointment', next ? day(next) : '—', next ? slotRange(next) : 'None booked'],
  ];
  const billNo = (iid) => f.invoices.find((i) => i.id === iid)?.billNo || '—';
  const zip = async () => {
    setBusy(true);
    setErr('');
    try {
      const z = await patientZip(f, { doctors, branches });
      saveBlob(z.blob, z.name);
    } catch (e) {
      setErr(e.message || 'Could not build the ZIP.');
    }
    setBusy(false);
  };
  const jump = (k) =>
    document.getElementById(`sec-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const Act = ({ kind, data }) => (
    <span className="rowact">
      <button className="b o" onClick={() => docs.view(kind, data, p)}>
        View
      </button>
      <button className="b" onClick={() => docs.print(kind, data, p)}>
        Print
      </button>
    </span>
  );
  const Sec = ({ k, count, children }) => (
    <section id={`sec-${k}`} className="card prsec">
      <h2>
        {SECTIONS.find((s) => s[0] === k)[1]}
        {count != null && <span className="note"> · {count}</span>}
      </h2>
      {children}
    </section>
  );
  const Table = ({ head, rows, empty }) =>
    !rows.length ? (
      <p className="note">{empty}</p>
    ) : (
      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  return (
    <div className="prpage">
      <div className="card prhead">
        <div className="rowbetween">
          <div className="prwho">
            <span className="av big">{initials(p.name)}</span>
            <div>
              <h2>{p.name}</h2>
              <p className="note" style={{ margin: 0 }}>
                {p.patientId}
                {p.legacyRefNo && ` · REF ${p.legacyRefNo}`} · {p.age || '—'} {p.sex || ''} ·{' '}
                {p.phone || 'no mobile'}
              </p>
              {p.relation && (
                <p className="note" style={{ margin: 0 }}>
                  {p.relation} · booked by {p.referredBy}
                </p>
              )}
            </div>
          </div>
          <div className="rowact">
            {back}
            {p.legacyRefNo && (
              <button className="b o" onClick={() => go('Old records', id)}>
                Edit / add old documents
              </button>
            )}
            <button className="b o" disabled={busy} onClick={zip}>
              {busy ? 'Preparing…' : 'Download everything (ZIP)'}
            </button>
            <button className="b" onClick={() => docs.print('sheet', null, p)}>
              Print payment sheet
            </button>
          </div>
        </div>
        {p.allergy && <p className="warnbox">⚠ Allergy: {p.allergy}</p>}
        {err && <p className="err">{err}</p>}
      </div>
      <div className="prwrap">
        {/* a div, not <aside>: the dark sidebar styles apply to every <aside> and hid this text */}
        <div className="prside">
          <div className="card">
            <h2>Details</h2>
            <dl className="kv">
              {details.map(([label, value]) => (
                <Fragment key={label}>
                  <dt>{label}</dt>
                  <dd className={value ? 'text-ink font-medium' : 'text-muted'}>
                    {value || 'Not provided'}
                  </dd>
                </Fragment>
              ))}
            </dl>
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            {stats.map(([label, value, hint, tone]) => (
              <div
                key={label}
                className="border-line bg-card w-[calc(50%-6px)] rounded-2xl border p-3.5"
              >
                <p className="text-muted text-xs">{label}</p>
                <p className={`my-1 text-lg font-bold ${tone || 'text-ink'}`}>{value}</p>
                <p className="text-muted text-xs">{hint}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="prmain">
          <div className="pills prnav noprint">
            {SECTIONS.map(([k, l]) => (
              <button key={k} className="pill" onClick={() => jump(k)}>
                {l}
              </button>
            ))}
          </div>
          <Sec k="invoices" count={f.invoices.length}>
            <Table
              head={['Bill', 'Date', 'Items', 'Total', 'Paid', 'Due', 'Status', '']}
              empty="No invoices yet."
              rows={f.invoices.map((i) => [
                <>
                  <b>{i.billNo}</b>
                  {i.legacy && (
                    <span className="pill" style={{ marginLeft: 6 }}>
                      Old
                    </span>
                  )}
                </>,
                dmy(i.date),
                i.items.map((x) => `${x.name} ×${x.qty}`).join(', '),
                <span className="nowrap">
                  {bdt(i.total)}
                  {i.discount > 0 && <small> (−{bdt(i.discount)})</small>}
                </span>,
                bdt(i.paid),
                i.due ? <b className="dueamt">{bdt(i.due)}</b> : '—',
                <Badge s={i.status} />,
                <Act kind="invoice" data={i} />,
              ])}
            />
          </Sec>
          <Sec k="payments" count={f.payments.length}>
            <Table
              head={['Date', 'Bill', 'Amount', 'Method', 'Transaction', 'For', 'Received by']}
              empty="No payments yet."
              rows={f.payments.map((x) => [
                fmt(x.paidAt),
                billNo(x.invoiceId),
                <b>{bdt(x.amount)}</b>,
                x.method,
                x.trxId || '—',
                x.purpose,
                x.receivedBy,
              ])}
            />
            {f.payments.length > 0 && (
              <p style={{ marginTop: 8 }}>
                <b>Net paid: {bdt(paid)}</b>
              </p>
            )}
          </Sec>
          <Sec k="prescriptions" count={f.prescriptions.length}>
            <Table
              head={['Date', 'Doctor', 'Medicines', 'State', '']}
              empty="No prescriptions yet."
              rows={f.prescriptions.map((r) => [
                fmt(r.createdAt),
                r.doctorName,
                r.items
                  .map((i) => [i.drug, i.dose, i.frequency].filter(Boolean).join(' '))
                  .join('; '),
                r.finalizedAt ? `Final v${r.version}` : 'Draft',
                <Act kind="rx" data={r} />,
              ])}
            />
          </Sec>
          <Sec k="records" count={f.records.length}>
            <Table
              head={['Date', 'Doctor', 'Diagnosis', 'Plan', 'State', '']}
              empty="No clinical records yet."
              rows={f.records.map((r) => [
                fmt(r.createdAt),
                r.doctorName,
                r.diagnosis,
                r.treatment_plan,
                r.locked ? `Locked v${r.version}` : 'Draft',
                <Act kind="record" data={r} />,
              ])}
            />
          </Sec>
          <Sec k="sheet">
            <div className="docrow">
              <div>
                <b>Payment sheet</b>
                <small>
                  {f.payments.length} payment(s) · {bdt(paid)} paid, in the clinic’s paper layout
                </small>
              </div>
              <Act kind="sheet" data={null} />
            </div>
          </Sec>
          <Sec k="scans" count={f.scans.length}>
            <Table
              head={['Type', 'Date', 'File', '']}
              empty="No scanned copies."
              rows={f.scans.map((s) => [
                {
                  invoice: 'Invoice',
                  sheet: 'Payment sheet',
                  record: 'Patient file record',
                  rx: 'Prescription',
                }[s.kind],
                dmy(s.date),
                s.name,
                <span className="rowact">
                  <button
                    className="b o"
                    onClick={async () => openFile(await store.scanFile({ id: s.id }))}
                  >
                    View
                  </button>
                  <button
                    className="b o"
                    onClick={async () =>
                      saveBlob(
                        await (await fetch((await store.scanFile({ id: s.id })).data)).blob(),
                        s.name,
                      )
                    }
                  >
                    Download
                  </button>
                </span>,
              ])}
            />
          </Sec>
          <Sec k="lab" count={f.labOrders.length}>
            <Table
              head={['Test', 'Doctor', 'Status', 'Doctor’s review', 'Files']}
              empty="No lab tests."
              rows={f.labOrders.map((o) => [
                o.test,
                o.doctorName,
                <Badge s={o.status} />,
                o.review?.comments || '',
                <span className="rowact">
                  {(o.reports || [])
                    .filter((r) => r.hasFile)
                    .map((r) => (
                      <span key={r.version} className="rowact">
                        <button
                          className="b o"
                          onClick={async () =>
                            openFile(await store.labFile({ orderId: o.id, version: r.version }))
                          }
                        >
                          View v{r.version}
                        </button>
                        <button
                          className="b o"
                          onClick={async () => {
                            const x = await store.labFile({ orderId: o.id, version: r.version });
                            saveBlob(await (await fetch(x.data)).blob(), x.name || r.name);
                          }}
                        >
                          Save
                        </button>
                      </span>
                    ))}
                </span>,
              ])}
            />
          </Sec>
          <Sec k="visits" count={f.appointments.length}>
            <Table
              head={['Date', 'Slot', 'Doctor', 'Token', 'Status']}
              empty="No appointments."
              rows={f.appointments.map((a) => [
                a.slotStart.slice(0, 10),
                slotRange(a.slotStart),
                a.doctorName,
                a.tokenNo,
                <Badge s={a.status} />,
              ])}
            />
          </Sec>
        </div>
      </div>
      {docs.node}
    </div>
  );
}