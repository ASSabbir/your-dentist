'use client';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';

export function RegisterPatient({ user }) {
  const E = {
    name: '',
    phone: '',
    age: '',
    sex: '',
    maritalStatus: '',
    occupation: '',
    address: '',
    referredBy: '',
    legacyRefNo: '',
  };
  const [f, setF] = useState(E);
  const [made, setMade] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const [m, err] = useAct(
    () => store.registerPatient({ ...f, actor: user.name }),
    (p) => {
      setMade(p);
      setF(E);
    },
  );
  return (
    <div className="card">
      {made && (
        <p className="ok">
          Registered {made.name}: Patient ID <b>{made.patientId}</b>
          {made.legacy ? ' (no phone yet; kept as a legacy-style record until verified)' : ''}.
        </p>
      )}
      <div className="f">
        {[
          ['name', 'Full name *'],
          ['phone', 'Mobile (leave blank if none)'],
          ['age', 'Age'],
          ['maritalStatus', 'Marital status'],
          ['occupation', 'Occupation'],
          ['address', 'Address'],
          ['referredBy', 'Referred by'],
          ['legacyRefNo', 'Old REF.NO (optional)'],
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
      {err && <p className="err">{err}</p>}
      <button className="b" disabled={m.isPending} onClick={() => m.mutate()}>
        Register patient
      </button>
    </div>
  );
}
