// Path: features/old-records/Workspace.js
'use client';
import { RemoveButton } from '@/components/RemoveButton';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { bdt, dmy } from '@/lib/format';
import { downloadFile, openFile } from '@/lib/files';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useDocs } from '@/features/documents/useDocs';
import { DocForm } from './DocForm';
import { KINDS } from './helpers';
import { PatientForm } from './PatientForm';

// ---- one old patient
export function Workspace({ id, user, go }) {
  const { data: f } = useQuery({ queryKey: ['pfull', id], queryFn: () => store.patientFull(id) });
  const [edit, setEdit] = useState(false);
  const [add, setAdd] = useState(null);
  const docs = useDocs();
  const [m, err] = useAct(({ collection, id: x }) =>
    store.removeOldDoc({ collection, id: x, actor: user.name }),
  );
  if (!f) return <p>Loading…</p>;
  const p = f.patient;
  const ask = (collection, x) =>
    confirm('Delete this old document? This cannot be undone.') && m.mutate({ collection, id: x });
  const old = (a) => a.filter((x) => x.legacy);
  const inv = old(f.invoices),
    pay = old(f.payments),
    rec = old(f.records),
    rx = old(f.prescriptions);
  const Row = ({ t, date, sum, kind, data, coll, id: x }) => (
    <tr>
      <td>
        <b>{t}</b>
      </td>
      <td>{dmy(date)}</td>
      <td>{sum}</td>
      <td className="noprint">
        <span className="rowact">
          {kind && (
            <>
              <button className="b o" onClick={() => docs.view(kind, data, p)}>
                View
              </button>
              <button className="b" onClick={() => docs.print(kind, data, p)}>
                Print
              </button>
            </>
          )}
          <RemoveButton label="Delete" onClick={() => ask(coll, x)} />
        </span>
      </td>
    </tr>
  );
  return (
    <>
      {edit ? (
        <PatientForm
          patient={p}
          user={user}
          onDone={() => setEdit(false)}
          onCancel={() => setEdit(false)}
        />
      ) : (
        <div className="card">
          <div className="rowbetween">
            <div>
              <h2 style={{ margin: 0 }}>
                {p.name} <span className="pill">REF {p.legacyRefNo}</span>
              </h2>
              <p className="note" style={{ margin: '4px 0 0' }}>
                {p.patientId} · first visit {p.firstVisitDate ? dmy(p.firstVisitDate) : 'not set'} ·{' '}
                {p.age || '—'} {p.sex || ''} · {p.phone || 'no mobile'} ·{' '}
                {p.address || 'no address'}
              </p>
            </div>
            <div className="rowact">
              <button className="b o" onClick={() => go('Old records')}>
                ← All old patients
              </button>
              <button className="b o" onClick={() => go('Patients', id)}>
                Open full patient page
              </button>
              <button className="b" onClick={() => setEdit(true)}>
                Edit details
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="card">
        <h2>Add an old document</h2>
        <p className="note">
          Type it in, scan it with the camera, upload a file, or do both. Typed documents print in
          the clinic’s new layout.
        </p>
        <div className="rowact" style={{ marginTop: 8 }}>
          {Object.entries(KINDS).map(([k, l]) => (
            <button key={k} className="b" onClick={() => setAdd(k)}>
              + {l}
            </button>
          ))}
        </div>
      </div>
      <div className="card">
        {err && <p className="err">{err}</p>}
        <h2>Old documents</h2>
        {!(inv.length + pay.length + rec.length + rx.length + f.scans.length) ? (
          <p className="note">Nothing added yet.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Document</th>
                  <th>Date</th>
                  <th>Details</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {inv.map((i) => (
                  <Row
                    key={i.id}
                    t={`Invoice ${i.billNo}`}
                    date={i.date}
                    sum={`${bdt(i.total)} · paid ${bdt(i.paid)}`}
                    kind="invoice"
                    data={i}
                    coll="invoices"
                    id={i.id}
                  />
                ))}
                {pay.map((x) => (
                  <Row
                    key={x.id}
                    t="Payment sheet row"
                    date={x.paidAt}
                    sum={`${bdt(x.amount)} · ${x.purpose || ''}`}
                    coll="payments"
                    id={x.id}
                  />
                ))}
                {rec.map((r) => (
                  <Row
                    key={r.id}
                    t="Patient file record"
                    date={r.createdAt}
                    sum={r.diagnosis || r.c_o || ''}
                    kind="record"
                    data={r}
                    coll="records"
                    id={r.id}
                  />
                ))}
                {rx.map((r) => (
                  <Row
                    key={r.id}
                    t="Prescription"
                    date={r.createdAt}
                    sum={r.items.map((i) => i.drug).join(', ') || r.diagnosis}
                    kind="rx"
                    data={r}
                    coll="prescriptions"
                    id={r.id}
                  />
                ))}
                {f.scans.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <b>Scan · {KINDS[s.kind]}</b>
                    </td>
                    <td>{dmy(s.date)}</td>
                    <td>{s.name}</td>
                    <td>
                      <span className="rowact">
                        <button
                          className="b o"
                          onClick={async () => openFile(await store.scanFile({ id: s.id }))}
                        >
                          View
                        </button>
                        <button
                          className="b o"
                          onClick={async () => downloadFile(await store.scanFile({ id: s.id }))}
                        >
                          Download
                        </button>
                        <RemoveButton label="Delete" onClick={() => ask('scans', s.id)} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pay.length > 0 && (
          <p style={{ marginTop: 10 }}>
            <button className="b o" onClick={() => docs.view('sheet', null, p)}>
              View payment sheet
            </button>{' '}
            <button className="b" onClick={() => docs.print('sheet', null, p)}>
              Print payment sheet
            </button>
          </p>
        )}
      </div>
      {add && <DocForm patient={p} kind={add} user={user} onClose={() => setAdd(null)} />}
      {docs.node}
    </>
  );
}