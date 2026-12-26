'use client';
import { useQuery } from '@tanstack/react-query';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';
import { dateDotted } from './helpers';

// All the patient's details in one tidy block at the top of a consultation.
export function PatientCard({ doctorId, patientId, appt }) {
  const { data: h } = useQuery({
    queryKey: ['hist', doctorId, patientId],
    queryFn: () => store.patientHistory({ doctorId, patientId }),
  });
  const p = h?.patient || appt?.patient;
  if (!p) return null;
  const done = (h?.appointments || [])
    .filter((x) => x.status === 'COMPLETED' && x.id !== appt?.id)
    .sort((x, y) => y.slotStart.localeCompare(x.slotStart));
  const al = h?.records.map((r) => r.allergy).find(Boolean) || p.allergy;
  const pmh = h?.records.map((r) => r.pmh).find(Boolean);
  const Item = ({ l, v }) => (
    <div>
      <small>{l}</small>
      <b>{v || '—'}</b>
    </div>
  );
  return (
    <div
      style={{
        border: '1px solid var(--line)',
        borderRadius: 12,
        padding: '14px 16px',
        margin: '8px 0 12px',
        background: '#fff',
      }}
    >
      <div className="rowbetween">
        <div>
          <h3 style={{ fontSize: '1.2rem' }}>{p.name}</h3>
          <span className="note">
            {p.patientId}
            {p.legacyRefNo && ` · REF ${p.legacyRefNo}`}
            {p.relation && ` · ${p.relation} (booked by ${p.referredBy || 'family'})`}
          </span>
        </div>
        {appt && (
          <div style={{ textAlign: 'right' }}>
            <b>{appt.tokenNo}</b>
            <br />
            <span className="note">{fmt(appt.slotStart)}</span>
          </div>
        )}
      </div>
      <div className="pinfo">
        <Item l="Age / Sex" v={[p.age, p.sex].filter(Boolean).join(' · ')} />
        <Item l="Mobile" v={p.phone} />
        <Item l="Marital status" v={p.maritalStatus} />
        <Item l="Occupation" v={p.occupation} />
        <Item l="Address" v={p.address} />
        <Item l="Referred by" v={!p.relation && p.referredBy} />
        <Item
          l="Earlier visits"
          v={done.length ? `${done.length} · last ${dateDotted(done[0].slotStart)}` : 'First visit'}
        />
        {p.email && <Item l="Email" v={p.email} />}
      </div>
      {(al || pmh) && (
        <div className="warnbox">
          {al && (
            <div>
              ⚠ <b>Allergy:</b> {al}
            </div>
          )}
          {pmh && (
            <div>
              ⚠ <b>Medical history:</b> {pmh}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
