'use client';
import { useState } from 'react';
import { setSession } from '@/lib/session';
import { store } from '@/lib/datastore';

export function Family({ profiles, ses, act }) {
  const [f, setF] = useState({ name: '', age: '', sex: '', relation: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      <div className="book" style={{ marginBottom: 18 }}>
        <h3>Add a family member</h3>
        <p className="note">Each person gets their own Patient ID and separate records.</p>
        <div className="row" style={{ marginTop: 12 }}>
          {[
            ['name', 'Full name'],
            ['age', 'Age'],
            ['relation', 'Relation (child, parent…)'],
          ].map(([k, l]) => (
            <div key={k}>
              <label>{l}</label>
              <input value={f[k]} onChange={set(k)} />
            </div>
          ))}
          <div>
            <label>Sex</label>
            <select value={f.sex} onChange={set('sex')}>
              <option value="">—</option>
              <option>Male</option>
              <option>Female</option>
            </select>
          </div>
        </div>
        <button
          className="btn"
          onClick={() =>
            act.mutate({
              fn: () =>
                store
                  .addDependent({ accountId: ses.accountId, ...f })
                  .then(() => setF({ name: '', age: '', sex: '', relation: '' })),
            })
          }
        >
          Add
        </button>
      </div>
      <table>
        <tbody>
          {profiles.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>{p.patientId}</td>
              <td>{p.parentPatientId ? p.relation || 'Family' : 'You'}</td>
              <td>
                {p.parentPatientId && (
                  <button
                    className="btn ghost"
                    onClick={() => setSession({ ...ses, profileId: p.id })}
                  >
                    Switch to
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
