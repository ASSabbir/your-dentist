'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Pager } from '@/components/Pager';
import { bdt, dmy } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useDebounce } from '@/hooks/useDebounce';

const PAGE = 12;

export function PatientList({ go }) {
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 300);
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [dq]);
  const { data, isFetching } = useQuery({
    queryKey: ['pp', dq, page],
    queryFn: () => store.searchPatients({ q: dq, limit: PAGE, offset: page * PAGE }),
    placeholderData: keepPreviousData,
  });
  const rows = data?.rows || [];
  const { data: sums = {} } = useQuery({
    queryKey: ['pps', rows.map((r) => r.id).join(',')],
    queryFn: () => store.patientSummaries(rows.map((r) => r.id)),
    enabled: rows.length > 0,
  });
  const open = (id) => go('Patients', id);
  return (
    <>
      <div className="card">
        <div className="f" style={{ margin: 0 }}>
          <div>
            <label>Search by name, mobile, Patient ID or old REF.NO</label>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="e.g. Rina, 01712, YD-000001, A-001"
              autoFocus
            />
          </div>
        </div>
        <p className="note" style={{ marginTop: 6 }}>
          {dq
            ? 'Showing the best matches first.'
            : 'Showing the newest patients. Type to search the whole list.'}{' '}
          Click a patient to open their page.
        </p>
      </div>
      <div className="card" aria-busy={isFetching}>
        {!rows.length ? (
          <p className="note">
            {dq
              ? 'No patient matches this search.'
              : 'No patients yet. Use Register patient or take a walk-in.'}
          </p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Name</th>
                  <th>Age / Sex</th>
                  <th>Mobile</th>
                  <th>Visits</th>
                  <th>Last visit</th>
                  <th>Balance due</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => {
                  const s = sums[x.id] || {};
                  return (
                    <tr key={x.id} onClick={() => open(x.id)} style={{ cursor: 'pointer' }}>
                      <td>
                        {x.patientId}
                        {x.legacyRefNo && (
                          <>
                            <br />
                            <small>REF {x.legacyRefNo}</small>
                          </>
                        )}
                      </td>
                      <td>
                        <b>{x.name}</b>
                      </td>
                      <td>
                        {x.age || '—'} {x.sex || ''}
                      </td>
                      <td>{x.phone || '—'}</td>
                      <td>{s.visits ?? '…'}</td>
                      <td>{s.lastVisit ? dmy(s.lastVisit) : '—'}</td>
                      <td>{s.due ? <b className="dueamt">{bdt(s.due)}</b> : '—'}</td>
                      <td>
                        <button
                          className="b o"
                          onClick={(e) => {
                            e.stopPropagation();
                            open(x.id);
                          }}
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} pageSize={PAGE} total={data?.total || 0} onPage={setPage} />
      </div>
    </>
  );
}
