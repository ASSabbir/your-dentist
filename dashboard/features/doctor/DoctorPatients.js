'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { PrintRecord } from '@/features/documents/PrintRecord';
import { dmy, fmt } from '@/lib/format';
import { store } from '@/lib/datastore';

export function DoctorPatients({ user }) {
  const [q, setQ] = useState('');
  const [id, setId] = useState(null);
  const [pr, setPr] = useState(null);
  const { data = [] } = useQuery({
    queryKey: ['dp', user.doctorId, q],
    queryFn: () => store.doctorPatients({ doctorId: user.doctorId, q }),
  });
  const { data: h, error } = useQuery({
    queryKey: ['ph', user.doctorId, id],
    queryFn: () => store.patientHistory({ doctorId: user.doctorId, patientId: id }),
    enabled: !!id,
    retry: false,
  });
  const allergy = h?.records.map((r) => r.allergy).find(Boolean);
  const serious = h?.records.map((r) => r.pmh).find(Boolean);
  return (
    <>
      <div className="card">
        <div className="f">
          <div>
            <label>Search your patients (name, phone, Patient ID, REF.NO)</label>
            <input value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
                {!data.length ? (
          <p>No patients found. Patients appear here once they have an appointment with you.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Age / sex</th>
                  <th>Last visit</th>
                  <th>Completed visits</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id} style={id === p.id ? { background: 'var(--brand-50)' } : undefined}>
                    <td>
                      <b>{p.name}</b>
                      <br />
                      <small>
                        {p.patientId}
                        {p.legacyRefNo && ` · REF ${p.legacyRefNo}`}
                      </small>
                    </td>
                    <td>{[p.age, p.sex].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="nowrap">{p.lastVisit ? dmy(p.lastVisit.slice(0, 10)) : '—'}</td>
                    <td>{p.visits}</td>
                    <td>
                      <button className={id === p.id ? 'b' : 'b o'} onClick={() => setId(p.id)}>
                        {id === p.id ? 'Opened' : 'Open history'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {error && <p className="err">{error.message}</p>}
      {h && (
        <div className="card">
          <h2>
            {h.patient.name} · {h.patient.patientId}{' '}
            {h.patient.legacyRefNo && `· REF ${h.patient.legacyRefNo}`}
          </h2>
          <p>
            {h.patient.age} {h.patient.sex} · {h.patient.phone || 'no phone'}
          </p>
          {allergy && <p className="err">⚠ Allergy: {allergy}</p>}
          {serious && <p className="err">⚠ Medical history: {serious}</p>}
          <h2 style={{ marginTop: 14 }}>Visits</h2>
          <table>
            <tbody>
              {h.appointments.map((a) => (
                <tr key={a.id}>
                  <td>{fmt(a.slotStart)}</td>
                  <td>{a.tokenNo}</td>
                  <td>
                    <Badge s={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2 style={{ marginTop: 14 }}>Clinical records (all versions)</h2>
          {!h.records.length ? (
            <p>None.</p>
          ) : (
            <table>
              <tbody>
                {h.records.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {fmt(r.createdAt)} v{r.version}
                    </td>
                    <td>{r.diagnosis}</td>
                    <td>{r.treatment_plan}</td>
                    <td>
                      {r.locked ? 'Locked' : 'Draft'}
                      {r.consent && ` · consent: ${r.consent.signer}, ${r.consent.anaesthesia}`}
                    </td>
                    <td>
                      <button className="b o" onClick={() => setPr(r)}>
                        Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <h2 style={{ marginTop: 14 }}>Prescriptions</h2>
          {!h.prescriptions.length ? (
            <p>None.</p>
          ) : (
            <table>
              <tbody>
                {h.prescriptions.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {fmt(r.createdAt)} v{r.version}
                    </td>
                    <td>{r.items.map((i) => `${i.drug} ${i.dose}`).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <h2 style={{ marginTop: 14 }}>Lab</h2>
          {!h.labOrders.length ? (
            <p>None.</p>
          ) : (
            <table>
              <tbody>
                {h.labOrders.map((o) => (
                  <tr key={o.id}>
                    <td>{o.test}</td>
                    <td>
                      <Badge s={o.status} />
                    </td>
                    <td>{o.review ? `Reviewed: ${o.review.comments || 'no comment'}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {pr && <PrintRecord rec={pr} patient={h?.patient} onClose={() => setPr(null)} />}
    </>
  );
}
