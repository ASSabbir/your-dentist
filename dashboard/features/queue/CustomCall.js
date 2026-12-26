'use client';
import { useState } from 'react';
import { PatientPicker } from '@/components/PatientPicker';
import { slotRange, today } from '@/lib/format';
import { store } from '@/lib/datastore';

// Choose any patient: someone already in today's list, or anyone else (for example the doctor's own family) who is simply here.
export function CustomCall({ user, me, live, onClose, onPick }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const todayList = live.filter((a) => ['CHECKED_IN', 'BOOKED'].includes(a.status));
  const pickOther = async (p) => {
    setErr('');
    setBusy(true);
    try {
      const branchId = user.branchId || me?.branches?.[0];
      const slots = await store.slots({
        doctorId: user.doctorId,
        branchId,
        date: today(),
        graceMin: 60,
      });
      const slot = slots.find((x) => x.state === 'AVAILABLE');
      if (!slot)
        throw new Error(
          'You have no free slot left today. Ask the front desk to register this patient as a walk-in.',
        );
      const r = await store.walkIn({
        patient: { id: p.id },
        doctorId: user.doctorId,
        branchId,
        slotStart: slot.start,
        items: [],
        amount: 0,
        receivedBy: user.name,
      });
      onPick(r.a);
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };
  return (
    <div className="overlay">
      <div className="card modal" style={{ maxWidth: 640 }}>
        <div className="rowbetween">
          <h2>Custom call</h2>
          <button className="b o" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="note">Call a patient who is not next in line.</p>
        {todayList.length > 0 && (
          <>
            <h3 style={{ margin: '12px 0 6px' }}>In today’s list</h3>
            {todayList.map((a) => (
              <div className="docrow" key={a.id}>
                <div>
                  <b>{a.patient?.name}</b>
                  <small>
                    {a.patient?.patientId} · {slotRange(a.slotStart)} ·{' '}
                    {a.status === 'CHECKED_IN' ? 'Waiting' : 'Booked, not checked in'}
                  </small>
                </div>
                <button className="b" onClick={() => onPick(a)}>
                  Call
                </button>
              </div>
            ))}
          </>
        )}
        <h3 style={{ margin: '14px 0 6px' }}>Anyone else</h3>
        <PatientPicker onPick={pickOther} label="Find any patient" />
        {busy && <p className="note">Preparing…</p>}
        {err && <p className="err">{err}</p>}
        <p className="note" style={{ marginTop: 8 }}>
          A walk-in visit is created in your next free slot today. No bill is made. The front desk
          can add payment later.
        </p>
      </div>
    </div>
  );
}
