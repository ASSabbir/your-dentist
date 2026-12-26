'use client';
import { useQuery } from '@tanstack/react-query';
import { openFile } from '@/lib/files';
import { store } from '@/lib/datastore';
import { dateDotted } from './helpers';

// Everything earlier for this patient, in one place: notes, prescriptions and lab results with the doctor's review and the report file.
export function PrevPanel({ doctorId, patientId, exclude }) {
  const { data } = useQuery({
    queryKey: ['hist', doctorId, patientId],
    queryFn: () => store.patientHistory({ doctorId, patientId }),
  });
  if (!data) return null;
  const recs = data.records.filter((r) => r.appointmentId !== exclude && r.locked);
  const rxs = data.prescriptions.filter((r) => r.appointmentId !== exclude && r.finalizedAt);
  const labs = data.labOrders;
  if (!recs.length && !rxs.length && !labs.length)
    return (
      <p className="note" style={{ margin: '8px 0' }}>
        First visit. There is no earlier record for this patient.
      </p>
    );
  return (
    <details className="prevbox" open style={{ margin: '8px 0' }}>
      <summary>
        Previous visits and results ({recs.length} record(s), {rxs.length} prescription(s),{' '}
        {labs.length} lab test(s))
      </summary>
      {recs.map((r) => (
        <div className="prevrow" key={r.id}>
          <b>
            {dateDotted(r.createdAt)}
            {r.doctorName ? ` · ${r.doctorName}` : ''}
          </b>
          <div>Diagnosis: {r.diagnosis || '—'}</div>
          {r.c_o && <div>Complaint: {r.c_o}</div>}
          <div>Treatment plan: {r.treatment_plan || '—'}</div>
        </div>
      ))}
      {rxs.map((r) => (
        <div className="prevrow" key={r.id}>
          <b>Prescription · {dateDotted(r.finalizedAt)}</b>
          <div>
            {r.items
              .map((i) => [i.drug, i.dose, i.frequency, i.duration].filter(Boolean).join(' '))
              .join(' · ')}
          </div>
        </div>
      ))}
      {labs.map((o) => (
        <div className="prevrow" key={o.id}>
          <b>Lab · {o.test}</b> <span className="badge">{o.status.replaceAll('_', ' ')}</span>
          {o.review?.comments && <div>Doctor’s review: {o.review.comments}</div>}
          {(o.reports || [])
            .filter((r) => r.hasFile)
            .map((r) => (
              <button
                key={r.version}
                className="b o"
                onClick={async () =>
                  openFile(await store.labFile({ orderId: o.id, version: r.version }))
                }
              >
                View report v{r.version}
              </button>
            ))}
        </div>
      ))}
    </details>
  );
}
