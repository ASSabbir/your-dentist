'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { bdt, dmy } from '@/lib/format';
import { patientZip } from '@/lib/pdf';
import { saveBlob } from '@/lib/files';
import { store } from '@/lib/datastore';
import { useDocs } from '@/features/documents/useDocs';
import { useRefs } from '@/features/documents/useRefs';

// Everything one patient has. View or print any document; one ZIP for the lot (the ZIP files use the plain PDF layout).
export function DocsPanel({ patientId, onClose, inline }) {
  const { data: full } = useQuery({
    queryKey: ['pfull', patientId],
    queryFn: () => store.patientFull(patientId),
  });
  const { doctors, branches } = useRefs();
  const docs = useDocs();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!full)
    return (
      <div className="card modal">
        <p>Loading documents…</p>
      </div>
    );
  const pt = full.patient;
  const rxs = full.prescriptions.filter((r) => r.finalizedAt);
  const recs = full.records.filter((r) => r.locked);
  const zip = async () => {
    setBusy(true);
    setErr('');
    try {
      const z = await patientZip(full, { doctors, branches });
      saveBlob(z.blob, z.name);
    } catch (e) {
      setErr(e.message || 'Could not build the ZIP.');
    }
    setBusy(false);
  };
  const Row = ({ t, sub, kind, data }) => (
    <div className="docrow">
      <div>
        <b>{t}</b>
        <small>{sub}</small>
      </div>
      <span className="rowact">
        <button className="b o" onClick={() => docs.view(kind, data, pt)}>
          View
        </button>
        <button className="b" onClick={() => docs.print(kind, data, pt)}>
          Print
        </button>
      </span>
    </div>
  );
  return (
    <>
      <div className={inline ? '' : 'card modal'}>
        {!inline && (
          <div className="rowbetween">
            <h2>Documents · {pt.name}</h2>
            <button className="b o" onClick={onClose}>
              Close
            </button>
          </div>
        )}
        <p className="note">
          {pt.patientId} · {full.invoices.length} invoice(s) · {rxs.length} prescription(s) ·{' '}
          {recs.length} clinical record(s) ·{' '}
          {full.labOrders.reduce(
            (s, o) => s + (o.reports || []).filter((r) => r.hasFile).length,
            0,
          )}{' '}
          lab file(s)
        </p>
        <p style={{ margin: '8px 0' }}>
          <button className="b o" disabled={busy} onClick={zip}>
            {busy ? 'Preparing…' : 'Download everything (ZIP)'}
          </button>
        </p>
        {err && <p className="err">{err}</p>}
        <h3>Invoices</h3>
        {!full.invoices.length ? (
          <p className="note">None.</p>
        ) : (
          full.invoices.map((i) => (
            <Row
              key={i.id}
              kind="invoice"
              data={i}
              t={`Bill ${i.billNo} · ${bdt(i.total)} · ${i.status}`}
              sub={dmy(i.date)}
            />
          ))
        )}
        <h3>Payment sheet</h3>
        <Row
          kind="sheet"
          data={null}
          t="Payment sheet"
          sub={`${full.payments.length} payment(s) · ${bdt(full.payments.reduce((s, x) => s + x.amount, 0))} paid`}
        />
        <h3>Prescriptions</h3>
        {!rxs.length ? (
          <p className="note">None finalized yet.</p>
        ) : (
          rxs.map((r, k) => (
            <Row
              key={r.id || k}
              kind="rx"
              data={r}
              t={`Prescription · ${r.doctorName || ''}`}
              sub={`${dmy(r.finalizedAt)} · ${r.items.length} medicine(s)`}
            />
          ))
        )}
        <h3>Clinical records</h3>
        {!recs.length ? (
          <p className="note">None locked yet.</p>
        ) : (
          recs.map((r, k) => (
            <Row
              key={r.id || k}
              kind="record"
              data={r}
              t={`Clinical record · ${r.doctorName || ''}`}
              sub={`${dmy(r.createdAt)} · v${r.version}`}
            />
          ))
        )}
        <h3>Lab reports</h3>
        {!full.labOrders.length ? (
          <p className="note">None.</p>
        ) : (
          full.labOrders.map((o) => (
            <div className="docrow" key={o.id}>
              <div>
                <b>{o.test}</b>
                <small>
                  {o.status}
                  {o.reviewComment ? ` · Doctor: ${o.reviewComment}` : ''}
                </small>
              </div>
              <span>
                {(o.reports || [])
                  .filter((r) => r.hasFile)
                  .map((r) => (
                    <button
                      key={r.version}
                      className="b o"
                      onClick={async () => {
                        const f = await store.labFile({
                          orderId: o.id,
                          version: r.version,
                        });
                        const b = await (await fetch(f.data)).blob();
                        saveBlob(b, f.name || r.name);
                      }}
                    >
                      v{r.version} file
                    </button>
                  ))}
              </span>
            </div>
          ))
        )}
      </div>
      {docs.node}
    </>
  );
}
