'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pager } from '@/components/Pager';
import { dmy } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useDebounce } from '@/hooks/useDebounce';
import { PatientForm } from './PatientForm';

const PAGE = 12;

// ---- list of old patients
export function OldList({ user, go }) {
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 300);
  const [page, setPage] = useState(0);
  const [adding, setAdding] = useState(false);
  const { data } = useQuery({
    queryKey: ['oldp', dq, page],
    queryFn: () => store.oldPatients({ q: dq, limit: PAGE, offset: page * PAGE }),
  });
  const rows = data?.rows || [];
  if (adding)
    return (
      <PatientForm
        user={user}
        onDone={(p) => {
          setAdding(false);
          go('Old records', p.id);
        }}
        onCancel={() => setAdding(false)}
      />
    );
  return (
    <>
      <div className="card">
        <div className="rowbetween">
          <div className="f" style={{ margin: 0, flex: 1, maxWidth: 480 }}>
            <div>
              <label>Search by REF.NO, name or mobile</label>
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
                placeholder="e.g. A-001"
              />
            </div>
          </div>
          <button className="b" onClick={() => setAdding(true)}>
            + Add old patient
          </button>
        </div>
      </div>
      <div className="card">
        {!rows.length ? (
          <p className="note">
            {dq
              ? 'No old patient matches this search.'
              : 'No old patients yet. Use “Add old patient”.'}
          </p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>REF.NO</th>
                  <th>Name</th>
                  <th>First visit</th>
                  <th>Age / sex</th>
                  <th>Mobile</th>
                  <th>Old documents</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr
                    key={p.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => go('Old records', p.id)}
                  >
                    <td>
                      <b>{p.legacyRefNo}</b>
                    </td>
                    <td>{p.name}</td>
                    <td>{p.firstVisitDate ? dmy(p.firstVisitDate) : '—'}</td>
                    <td>
                      {p.age || '—'} {p.sex || ''}
                    </td>
                    <td>{p.phone || '—'}</td>
                    <td>{p.oldDocs}</td>
                    <td>
                      <button
                        className="b o"
                        onClick={(e) => {
                          e.stopPropagation();
                          go('Old records', p.id);
                        }}
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} pageSize={PAGE} total={data?.total || 0} onPage={setPage} />
      </div>
    </>
  );
}
