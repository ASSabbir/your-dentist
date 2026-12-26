'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';

export function LegacyPatients({ user }) {
  const [s, setS] = useState('');
  const { data = [] } = useQuery({
    queryKey: ['legacy', s],
    queryFn: () => store.legacyPatients(s),
  });
  const [ph, setPh] = useState({});
  const [lk, setLk] = useState({});
  const [msg, setMsg] = useState('');
  const [v, e1] = useAct(
    ({ id }) => store.verifyLegacy({ patientId: id, phone: ph[id], actor: user.name }),
    () => setMsg('Phone verified. The patient can now be booked normally.'),
  );
  const [l, e2] = useAct(
    async ({ id }) => {
      const f = await store.patients(lk[id] || '');
      const hits = f.filter((p) => p.id !== id && p.phone);
      if (hits.length !== 1)
        throw new Error(
          `Found ${hits.length} matching patients. Enter a full Patient ID or phone number that matches exactly one patient.`,
        );
      if (
        !confirm(
          `Merge into ${hits[0].name} (${hits[0].patientId})? Their history will be combined.`,
        )
      )
        return;
      await store.linkLegacy({ legacyId: id, intoId: hits[0].id, actor: user.name });
    },
    () => setMsg('Linked.'),
  );
  return (
    <div className="card">
      <div className="f">
        <div>
          <label>Search by REF.NO, name or Patient ID</label>
          <input value={s} onChange={(e) => setS(e.target.value)} />
        </div>
      </div>
      {msg && <p className="ok">{msg}</p>}
      {(e1 || e2) && <p className="err">{e1 || e2}</p>}
      {!data.length ? (
        <p>No phone-less legacy patients{s ? ' match this search' : ''}.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>REF.NO</th>
              <th>Name</th>
              <th>Age</th>
              <th>First visit</th>
              <th>Verify phone</th>
              <th>Or link to existing</th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id}>
                <td>{p.legacyRefNo}</td>
                <td>
                  {p.name}
                  <br />
                  <small>{p.patientId}</small>
                </td>
                <td>{p.age}</td>
                <td>{p.firstVisitDate ? p.firstVisitDate.split('-').reverse().join('.') : ''}</td>
                <td>
                  <input
                    placeholder="01XXXXXXXXX"
                    value={ph[p.id] || ''}
                    onChange={(e) => setPh({ ...ph, [p.id]: e.target.value })}
                  />
                  <button
                    className="b o"
                    style={{ marginTop: 4 }}
                    onClick={() => v.mutate({ id: p.id })}
                  >
                    Verify
                  </button>
                </td>
                <td>
                  <input
                    placeholder="Patient ID or phone"
                    value={lk[p.id] || ''}
                    onChange={(e) => setLk({ ...lk, [p.id]: e.target.value })}
                  />
                  <button
                    className="b o"
                    style={{ marginTop: 4 }}
                    onClick={() => l.mutate({ id: p.id })}
                  >
                    Link
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
