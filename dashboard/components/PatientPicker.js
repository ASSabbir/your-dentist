'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { store } from '@/lib/datastore';
import { useDebounce } from '@/hooks/useDebounce';

// Type to find a patient. Waits for the typing to pause, needs a few characters, asks for a small page, and only loads more when asked.
// With a big old patient list this keeps each lookup small: the backend should answer it from an index (phone / Patient ID / name prefix), never a full scan.
export function PatientPicker({
  onPick,
  minChars = 2,
  pageSize = 8,
  placeholder = 'Type name, mobile, Patient ID or old REF.NO',
  label = 'Find patient',
}) {
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(pageSize);
  const dq = useDebounce(q.trim(), 300);
  const ready = dq.length >= minChars;
  useEffect(() => setLimit(pageSize), [dq, pageSize]);
  const { data, isFetching } = useQuery({
    queryKey: ['psearch', dq, limit],
    queryFn: () => store.searchPatients({ q: dq, limit }),
    enabled: ready,
    placeholderData: keepPreviousData,
  });
  return (
    <div>
      <div className="f" style={{ margin: '0 0 8px' }}>
        <div>
          <label>{label}</label>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
          />
        </div>
      </div>
      {q.trim() && !ready && <p className="note">Keep typing… (at least {minChars} characters)</p>}
      {ready && data && (
        <div className="plist" aria-busy={isFetching}>
          {!data.rows.length ? (
            <p className="note">No patient matches “{dq}”.</p>
          ) : (
            data.rows.map((p) => (
              <button key={p.id} className="prow" onClick={() => onPick(p)}>
                <b>{p.name}</b>
                <span>{p.phone || 'no phone'}</span>
                <span>
                  {p.patientId}
                  {p.legacyRefNo ? ` · REF ${p.legacyRefNo}` : ''}
                </span>
                <span>{[p.age, p.sex].filter(Boolean).join(' ')}</span>
              </button>
            ))
          )}
          {data.total > data.rows.length && (
            <p className="note">
              Showing {data.rows.length} of {data.total}.{' '}
              <button
                className="link"
                onClick={() => setLimit((l) => Math.min(l + pageSize, 50))}
                disabled={limit >= 50}
              >
                Show more
              </button>
              {limit >= 50 ? ' · Type more letters to narrow the search.' : ''}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
