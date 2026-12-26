'use client';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { today } from '@/lib/format';
import { useAct } from '@/hooks/useAct';
import { F } from './helpers';

// ---- patient details (add and edit)
export function PatientForm({ patient, user, onDone, onCancel }) {
  const E = {
    legacyRefNo: '',
    name: '',
    firstVisitDate: '',
    age: '',
    sex: '',
    maritalStatus: '',
    occupation: '',
    address: '',
    phone: '',
    referredBy: '',
    allergy: '',
  };
  const [f, setF] = useState(
    patient ? { ...E, ...Object.fromEntries(Object.keys(E).map((k) => [k, patient[k] || ''])) } : E,
  );
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const [m, err] = useAct(
    () => store.saveOldPatient({ ...f, id: patient?.id, actor: user.name }),
    onDone,
  );
  return (
    <div className="card">
      <h2>{patient ? 'Edit patient details' : 'Add an old patient'}</h2>
      <div className="f">
        <F l="REF.NO (from the old file) *">
          <input value={f.legacyRefNo} onChange={set('legacyRefNo')} />
        </F>
        <F l="Full name *">
          <input value={f.name} onChange={set('name')} />
        </F>
        <F l="Date of the first visit *">
          <input
            type="date"
            max={today()}
            value={f.firstVisitDate}
            onChange={set('firstVisitDate')}
          />
        </F>
        <F l="Age (e.g. 55Y)">
          <input value={f.age} onChange={set('age')} />
        </F>
        <F l="Sex">
          <select value={f.sex} onChange={set('sex')}>
            <option value="">—</option>
            <option>Male</option>
            <option>Female</option>
          </select>
        </F>
        <F l="Marital status">
          <input value={f.maritalStatus} onChange={set('maritalStatus')} />
        </F>
        <F l="Occupation">
          <input value={f.occupation} onChange={set('occupation')} />
        </F>
        <F l="Mobile (leave blank if unknown)">
          <input value={f.phone} onChange={set('phone')} />
        </F>
        <F l="Referred by">
          <input value={f.referredBy} onChange={set('referredBy')} />
        </F>
        <F l="Address" wide>
          <input value={f.address} onChange={set('address')} />
        </F>
        <F l="Allergy" wide>
          <input value={f.allergy} onChange={set('allergy')} />
        </F>
      </div>
      {err && <p className="err">{err}</p>}
      <button className="b" disabled={m.isPending || !f.firstVisitDate} onClick={() => m.mutate()}>
        {patient ? 'Save changes' : 'Add patient'}
      </button>{' '}
      {onCancel && (
        <button className="b o" onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  );
}
