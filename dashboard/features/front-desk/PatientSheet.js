'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PatientPicker } from '@/components/PatientPicker';
import { SheetPaper } from '@/features/documents/SheetPaper';
import { useDocs } from '@/features/documents/useDocs';
import { store } from '@/lib/datastore';
import { bdt, dmy } from '@/lib/format';

// The printed payment sheet for one patient. Pick a patient by search, or from the list of patients
// whose visit just finished. "Patients with dues" opens the dues list.
export function PatientSheet({ user, go }) {
  const [pick, setPick] = useState(null);
  const id = pick?.id || '';
  const { data: pay = [] } = useQuery({
    queryKey: ['pay-p', id],
    queryFn: () => store.payments({ patientId: id }),
    enabled: !!id,
  });
  const { data: inv = [] } = useQuery({
    queryKey: ['inv-p', id],
    queryFn: () => store.invoices({ patientId: id }),
    enabled: !!id,
  });
  const { data: recent = [] } = useQuery({
    queryKey: ['recent-p', user?.branchId || ''],
    queryFn: () => store.recentPatients({ branchId: user?.branchId || undefined }),
  });
  const docs = useDocs();
  return (
    <>
      <div className="card">
        <div className="noprint">
          {pick ? (
            <p>
              Patient: <b>{pick.name}</b> · {pick.patientId}{' '}
              <button className="b o" onClick={() => setPick(null)}>
                Change
              </button>
            </p>
          ) : (
            <>
              <div className="rowbetween">
                <PatientPicker onPick={setPick} />
                <button className="b o" onClick={() => go('Dues')}>
                  Patients with dues
                </button>
              </div>
              <h3 style={{ margin: '18px 0 6px' }}>Recently finished patients</h3>
              {!recent.length ? (
                <p className="note">No finished visits yet.</p>
              ) : (
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Visit</th>
                        <th>Due</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map((r) => (
                        <tr key={r.patient.id}>
                          <td>
                            <b>{r.patient.name}</b>
                            <br />
                            <small>{r.patient.patientId}</small>
                          </td>
                          <td>{r.doctor}</td>
                          <td className="nowrap">{dmy(r.lastVisit.slice(0, 10))}</td>
                          <td>
                            {r.due > 0 ? <b className="dueamt">{bdt(r.due)}</b> : <small>—</small>}
                          </td>
                          <td>
                            <button className="b o" onClick={() => setPick(r.patient)}>
                              Open sheet
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
        {id && (
          <>
            <div className="sheetinline">
              <SheetPaper patient={pick} payments={pay} invoices={inv} />
            </div>
            <p className="noprint">
              <button className="b" onClick={() => docs.print('sheet', null, pick)}>
                Print sheet
              </button>{' '}
              <button className="b o" onClick={() => docs.view('sheet', null, pick)}>
                View full screen
              </button>
            </p>
          </>
        )}
        {docs.node}
      </div>
    </>
  );
}