'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pager } from '@/components/Pager';
import { PrintRx } from '@/features/documents/PrintRx';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { FilterBar } from './FilterBar';
import { RxRows } from './RxRows';
import { filled, inRange, PG, useFilter } from './helpers';

export function Prescriptions({ user }) {
  const { data = [] } = useQuery({
    queryKey: ['rx-d', user.doctorId],
    queryFn: () => store.prescriptions({ doctorId: user.doctorId }),
  });
  const F = useFilter();
  const [pr, setPr] = useState(null);
  const [ed, setEd] = useState(null);
  const [items, setItems] = useState([]);
  const [advice, setAdvice] = useState('');
  const [next, setNext] = useState('');
  const [m, err] = useAct(
    () =>
      store.savePrescription({
        ...ed,
        patient: undefined,
        items: filled(items),
        advice,
        nextVisit: next,
        newVersion: true,
        finalize: true,
      }),
    () => setEd(null),
  );
  const latest = (r) =>
    data.filter((x) => x.appointmentId === r.appointmentId).every((x) => x.version <= r.version);
  const rows = data
    .filter(
      (r) =>
        inRange(r.createdAt, F.from, F.to) &&
        (!F.state || (F.state === 'locked') === !!r.finalizedAt) &&
        (!F.dq ||
          [
            r.patient?.name,
            r.patient?.patientId,
            r.patient?.phone,
            r.diagnosis,
            ...r.items.map((i) => i.drug),
          ].some((v) =>
            String(v || '')
              .toLowerCase()
              .includes(F.dq),
          )),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <>
      <FilterBar {...F} placeholder="Patient name, ID, mobile, diagnosis or medicine" />
      <div className="card">
        {!data.length ? (
          <p>No prescriptions yet. They are created during a consultation.</p>
        ) : !rows.length ? (
          <p>No prescription matches these filters.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Patient</th>
                  <th>Diagnosis</th>
                  <th>Ver.</th>
                  <th>State</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(F.page * PG, F.page * PG + PG).map((r) => (
                  <tr key={r.id}>
                    <td>{fmt(r.createdAt)}</td>
                    <td>{r.patient?.name}</td>
                    <td>{r.diagnosis}</td>
                    <td>v{r.version}</td>
                    <td>{r.finalizedAt ? 'Locked' : 'Draft'}</td>
                    <td>
                      <button className="b o" onClick={() => setPr(r)}>
                        Print
                      </button>
                      {r.finalizedAt && latest(r) && (
                        <button
                          className="b o"
                          onClick={() => {
                            setEd(r);
                            setItems(r.items.map((i) => ({ ...i })));
                            setAdvice(r.advice || '');
                            setNext(r.nextVisit || '');
                          }}
                        >
                          New version
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={F.page} pageSize={PG} total={rows.length} onPage={F.setPage} />
      </div>
      {ed && (
        <div className="card">
          <h2>Correct prescription (creates v{ed.version + 1})</h2>
          <RxRows items={items} setItems={setItems} />
          <div className="f">
            <div>
              <label>Advice</label>
              <textarea value={advice} onChange={(e) => setAdvice(e.target.value)} />
            </div>
            <div>
              <label>Next visit</label>
              <input type="date" value={next} onChange={(e) => setNext(e.target.value)} />
            </div>
          </div>
          {err && <p className="err">{err}</p>}
          <button className="b" onClick={() => m.mutate()}>
            Save new version
          </button>
          <button className="b o" onClick={() => setEd(null)}>
            Cancel
          </button>
        </div>
      )}
      {pr && <PrintRx rx={pr} onClose={() => setPr(null)} />}
    </>
  );
}
