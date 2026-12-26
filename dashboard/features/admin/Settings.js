// Path: features/admin/Settings.js
'use client';
import { RemoveButton } from '@/components/RemoveButton';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useAct } from '@/hooks/useAct';
import { store } from '@/lib/datastore';

const PAY_METHODS = ['bKash', 'Nagad', 'Bank', 'Card'];

export function Settings({ user }) {
  const { data } = useQuery({
    queryKey: ['settings'],
    queryFn: store.settings,
  });
  const [s, setS] = useState(null);
  const v = s || data;
  const [m, err] = useAct(
    (x) => store.saveSettings(x, user.name),
    () => setS(null),
  );
  if (!v) return null;
  const F = [
    ['diagnosis', 'Diagnosis'],
    ['treatment_plan', 'Treatment plan'],
    ['c_o', 'Chief complaint'],
    ['allergy', 'Allergy'],
    ['investigations', 'Investigations'],
    ['referrals', 'Referrals'],
  ];
  // payment accounts: every bKash / Nagad / bank / card account the clinic receives money on
  const accounts = v.paymentAccounts || [];
  const setAcc = (id, patch) =>
    setS({ ...v, paymentAccounts: accounts.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  return (
    <div className="card">
      <div className="f">
        <div>
          <label>Patient can cancel or reschedule up to (hours before slot)</label>
          <input
            type="number"
            min="0"
            value={v.cancelCutoffHours}
            onChange={(e) => setS({ ...v, cancelCutoffHours: +e.target.value })}
          />
        </div>
      </div>
      <div className="f">
        <div>
          <label>WhatsApp link shown on website (blank = hidden)</label>
          <input
            value={v.whatsapp || ''}
            onChange={(e) => setS({ ...v, whatsapp: e.target.value })}
            placeholder="https://wa.me/8801XXXXXXXXX"
          />
        </div>
      </div>
      <label style={{ display: 'block', margin: '4px 0 14px' }}>
        <input
          type="checkbox"
          style={{ width: 'auto' }}
          checked={!!v.showPublicPrices}
          onChange={(e) => setS({ ...v, showPublicPrices: e.target.checked })}
        />{' '}
        Show service prices on the public website (only when the clinic approves)
      </label>

      <h2 style={{ margin: '18px 0 4px' }}>Payment accounts</h2>
      <p className="note" style={{ marginBottom: 8 }}>
        Add every bKash, Nagad, bank or card account the clinic receives money on. The front desk
        picks the account when taking a payment, and the Accounts page reports on each one.
      </p>
      {!accounts.length && <p className="note">No accounts added yet.</p>}
      {accounts.map((a) => (
        <div className="f" key={a.id}>
          <div>
            <label>Method</label>
            <select value={a.method} onChange={(e) => setAcc(a.id, { method: e.target.value })}>
              {PAY_METHODS.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Name</label>
            <input
              value={a.label}
              placeholder="e.g. Banani bKash"
              onChange={(e) => setAcc(a.id, { label: e.target.value })}
            />
          </div>
          <div>
            <label>Number</label>
            <input
              value={a.number || ''}
              placeholder="01XXXXXXXXX"
              onChange={(e) => setAcc(a.id, { number: e.target.value })}
            />
          </div>
          <RemoveButton
            onClick={() => setS({ ...v, paymentAccounts: accounts.filter((x) => x.id !== a.id) })}
          />
        </div>
      ))}
      <button
        className="b o"
        style={{ marginBottom: 16 }}
        onClick={() =>
          setS({
            ...v,
            paymentAccounts: [
              ...accounts,
              { id: 'pa' + Date.now().toString(36), method: 'bKash', label: '', number: '' },
            ],
          })
        }
      >
        + Add payment account
      </button>

      <label>Clinical record fields patients can see (finalized records only)</label>
      <div
        style={{
          display: 'flex',
          gap: 16,
          flexWrap: 'wrap',
          margin: '6px 0 14px',
        }}
      >
        {F.map(([k, l]) => (
          <label key={k}>
            <input
              type="checkbox"
              style={{ width: 'auto' }}
              checked={v.patientRecordFields.includes(k)}
              onChange={(e) =>
                setS({
                  ...v,
                  patientRecordFields: e.target.checked
                    ? [...v.patientRecordFields, k]
                    : v.patientRecordFields.filter((x) => x !== k),
                })
              }
            />{' '}
            {l}
          </label>
        ))}
      </div>
      <p className="note" style={{ marginBottom: 10 }}>
        Lab reports are always shown to patients only after the doctor reviews them.
      </p>
      {err && <p className="err">{err}</p>}
      <button
        className="b"
        disabled={!s}
        onClick={() => {
          if (accounts.some((a) => !a.label.trim()))
            return alert('Give every payment account a name.');
          m.mutate(v);
        }}
      >
        Save settings
      </button>
    </div>
  );
}