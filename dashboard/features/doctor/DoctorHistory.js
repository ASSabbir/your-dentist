'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pager } from '@/components/Pager';
import { PrintRecord } from '@/features/documents/PrintRecord';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { FIELDS, inRange, PG, useFilter } from './helpers';
import { FilterBar } from './FilterBar';

export function DoctorHistory({ user }) {
  const { data = [] } = useQuery({ queryKey: ['rec-all'], queryFn: () => store.records() });
  const { data: pts = [] } = useQuery({
    queryKey: ['pts-h', user.doctorId],
    queryFn: () => store.doctorPatients({ doctorId: user.doctorId, q: '' }),
  });
  const F = useFilter();
  const [ed, setEd] = useState(null);
  const [printRec, setPrintRec] = useState(null);
  const [m, err] = useAct(
    () => store.saveRecord({ ...ed, newVersion: true, locked: true }),
    () => setEd(null),
  );
  const mine = data
    .filter((r) => r.doctorId === user.doctorId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const rows = mine.filter((r) => {
    const pt = pts.find((p) => p.id === r.patientId);
    return (
      inRange(r.createdAt, F.from, F.to) &&
      (!F.state || (F.state === 'locked') === !!r.locked) &&
      (!F.dq ||
        [pt?.name, pt?.patientId, pt?.phone, r.diagnosis, r.treatment_plan, r.c_o].some((v) =>
          String(v || '')
            .toLowerCase()
            .includes(F.dq),
        ))
    );
  });
  return (
    <>
      <FilterBar {...F} placeholder="Patient name, ID, mobile, diagnosis or plan" />
      <div className="card">
        {!mine.length ? (
          <p>No clinical records yet.</p>
        ) : !rows.length ? (
          <p>No record matches these filters.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Patient</th>
                  <th>Ver.</th>
                  <th>Diagnosis</th>
                  <th>Plan</th>
                  <th>State</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(F.page * PG, F.page * PG + PG).map((r) => (
                  <tr key={r.id}>
                    <td>{fmt(r.createdAt)}</td>
                    <td>{pts.find((p) => p.id === r.patientId)?.name}</td>
                    <td>v{r.version}</td>
                    <td>{r.diagnosis}</td>
                    <td>{r.treatment_plan}</td>
                    <td>{r.locked ? 'Locked' : 'Draft'}</td>
                    <td>
                      <button className="b o" onClick={() => setPrintRec(r)}>
                        Print
                      </button>
                      {r.locked &&
                        !mine.some(
                          (x) => x.appointmentId === r.appointmentId && x.version > r.version,
                        ) && (
                          <button className="b o" onClick={() => setEd({ ...r })}>
                            Correct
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
          <h2>Correct record (creates v{ed.version + 1}; previous version stays)</h2>
          <div className="f">
            {FIELDS.map(([k, l]) => (
              <div key={k}>
                <label>{l}</label>
                <textarea
                  value={ed[k] || ''}
                  onChange={(e) => setEd({ ...ed, [k]: e.target.value })}
                />
              </div>
            ))}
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
      {printRec && (
        <PrintRecord
          rec={printRec}
          patient={pts.find((p) => p.id === printRec.patientId)}
          onClose={() => setPrintRec(null)}
        />
      )}
    </>
  );
}
