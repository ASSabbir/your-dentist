'use client';
import { useState } from 'react';
import { store } from '@/lib/datastore';

export function Profile({ prof, ses, act }) {
  const [f, setF] = useState({
    name: prof.name,
    age: prof.age || '',
    sex: prof.sex || '',
    maritalStatus: prof.maritalStatus || '',
    occupation: prof.occupation || '',
    address: prof.address || '',
    allergy: prof.allergy || '',
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="book">
      <div className="row">
        {[
          ['name', 'Full name'],
          ['age', 'Age'],
          ['maritalStatus', 'Marital status'],
          ['occupation', 'Occupation'],
          ['address', 'Address'],
          ['allergy', 'Allergies (write None if no allergy)'],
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
        <div>
          <label>Mobile (cannot change here)</label>
          <input readOnly value={prof.phone || '—'} />
        </div>
      </div>
      <button
        className="btn"
        onClick={() =>
          act.mutate({
            fn: () =>
              store.updateProfile({ accountId: ses.accountId, patientId: prof.id, patch: f }),
          })
        }
      >
        Save profile
      </button>
    </div>
  );
}
