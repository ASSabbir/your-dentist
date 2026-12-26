// Path: features/front-desk/WalkIn.js
'use client';
import { Plus } from 'lucide-react';
import { Req } from '@/components/Req';
import { RemoveButton } from '@/components/RemoveButton';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { PatientPicker } from '@/components/PatientPicker';
import { slotRange, today } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useDocs } from '@/features/documents/useDocs';
import { bdt } from './helpers';

export function WalkIn({ user }) {
  const dx = useDocs();
  const E = { name: '', phone: '', age: '', sex: '' };
  const [pt, setPt] = useState(null);
  const [justReg, setJustReg] = useState(false);
  const [nw, setNw] = useState(E);
  const [doctorId, setD] = useState('');
  const [date, setDate] = useState(today());
  const [slot, setSlot] = useState(null);
  const [lines, setLines] = useState([]);
  const [amt, setAmt] = useState('');
  const [method, setMethod] = useState('Cash');
  const [trx, setTrx] = useState('');
  const [done, setDone] = useState(null);
  const { data: docs = [] } = useQuery({
    queryKey: ['wd', user.branchId],
    queryFn: () => store.doctors(user.branchId),
  });
  const { data: svc = [] } = useQuery({ queryKey: ['svc'], queryFn: store.services });
  const { data: slots = [] } = useQuery({
    queryKey: ['slots', doctorId, user.branchId, date, 'w'],
    queryFn: () => store.slots({ doctorId, branchId: user.branchId, date, graceMin: 30 }),
    enabled: !!doctorId,
  });
  const { data: ctx } = useQuery({
    queryKey: ['wctx', pt?.id],
    queryFn: () => store.patientSummaries([pt.id]),
    enabled: !!pt,
  });
  const sum = pt && ctx?.[pt.id];
  const items = lines
    .filter((l) => l.sid)
    .map((l) => {
      const x = svc.find((y) => y.id === l.sid);
      return { name: x.name, rate: x.price, qty: Number(l.qty) || 1 };
    });
  const total = items.reduce((t, i) => t + i.rate * i.qty, 0);
  const reset = () => {
    setJustReg(false);
    setPt(null);
    setNw(E);
    setD('');
    setSlot(null);
    setLines([]);
    setAmt('');
    setTrx('');
    setMethod('Cash');
    setDone(null);
  };
  const [rm, rerr] = useAct(
    async () => {
      if (!nw.name.trim()) throw new Error('Patient name is required.');
      const ph = nw.phone.replace(/[\s-]/g, '');
      if (!/^(\+?88)?01[3-9]\d{8}$/.test(ph))
        throw new Error(
          'Enter a valid mobile number (01XXXXXXXXX). It is required but not verified.',
        );
      return store.registerPatient({
        actor: user.name,
        name: nw.name.trim(),
        phone: ph,
        age: nw.age,
        sex: nw.sex,
      });
    },
    (p) => {
      setPt(p);
      setJustReg(true);
    },
  );
  const [m, err] = useAct(async () => {
    if (!pt) throw new Error('Find the patient, or register a new one first.');
    const patient = { id: pt.id };
    if (!doctorId || !slot) throw new Error('Choose a doctor and a slot.');
    const pay = items.length ? (amt === '' ? total : Number(amt)) : 0;
    if (items.length && !(pay >= 0)) throw new Error('Amount is not valid.');
    if (pay > total) throw new Error('Amount is more than the bill total.');
    if (pay > 0 && method !== 'Cash' && !trx.trim())
      throw new Error('Enter the transaction ID for a non-cash payment.');
    const r = await store.walkIn({
      patient,
      doctorId,
      branchId: user.branchId,
      slotStart: slot.start,
      items: pay > 0 ? items : [],
      amount: pay,
      method,
      trxId: trx.trim(),
      receivedBy: user.name,
    });
    if (r.a.status === 'BOOKED') await store.setStatus(r.a.id, 'CHECKED_IN', user.name);
    return r;
  }, setDone);
  if (done)
    return (
      <div className="card">
        <h2>Walk-in registered and sent to the doctor’s queue</h2>
        <p style={{ margin: '10px 0' }}>
          Token <b>{done.a.tokenNo}</b>
          {done.inv ? (
            <>
              {' '}
              · Bill {done.inv.billNo} · {done.inv.status}
            </>
          ) : (
            ' · no payment taken yet. Use “Take payment” on the Appointments page any time.'
          )}
        </p>
        {done.inv && (
          <>
            <button className="b" onClick={() => dx.print('invoice', done.inv, pt)}>
              Print invoice
            </button>{' '}
            <button className="b o" onClick={() => dx.view('invoice', done.inv, pt)}>
              View invoice
            </button>{' '}
          </>
        )}
        <button className="b o" onClick={reset}>
          New walk-in
        </button>
        {dx.node}
      </div>
    );
  return (
    <div className="card">
      <h2>1 · Patient</h2>
      {pt ? (
        <div>
          <p>
            {justReg ? <span className="fullpaid">✓ Registered · </span> : 'Selected: '}
            <b>{pt.name}</b> · {pt.patientId} · {pt.phone || 'no phone'}{' '}
            <button
              className="b o"
              onClick={() => {
                setPt(null);
                setJustReg(false);
              }}
            >
              Change
            </button>
          </p>
          {sum && (
            <p className="note">
              {sum.visits
                ? `Old patient: ${sum.visits} earlier visit(s), last on ${sum.lastVisit || '—'}.`
                : 'No earlier visits at this clinic.'}
            </p>
          )}
        </div>
      ) : (
        <>
          <PatientPicker onPick={setPt} />
          <p style={{ margin: '10px 0', color: 'var(--muted)' }}>
            Not found? Register a new patient (mobile is required, no code is sent):
          </p>
          <div className="f">
            {[
              ['name', 'Full name'],
              ['phone', 'Mobile'],
              ['age', 'Age'],
              ['sex', 'Sex'],
            ].map(([k, l]) => (
              <div key={k}>
                <label>
                  {l}
                  {(k === 'name' || k === 'phone') && <Req />}
                </label>
                {k === 'sex' ? (
                  <select value={nw.sex} onChange={(e) => setNw({ ...nw, sex: e.target.value })}>
                    <option value="">—</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                ) : (
                  <input value={nw[k]} onChange={(e) => setNw({ ...nw, [k]: e.target.value })} />
                )}
              </div>
            ))}
          </div>
          {rerr && <p className="err">{rerr}</p>}
          <button className="b" disabled={rm.isPending} onClick={() => rm.mutate()}>
            Register patient
          </button>{' '}
          <span className="note">
            Registering only saves the patient. Choose the doctor and slot below, then send them to
            the doctor.
          </span>
        </>
      )}
      <h2 style={{ marginTop: 14 }}>2 · Doctor and slot</h2>
      <div className="f">
        <div>
          <label>
            Doctor
            <Req />
          </label>
          <select
            value={doctorId}
            onChange={(e) => {
              setD(e.target.value);
              setSlot(null);
            }}
          >
            <option value="">Select</option>
            {docs.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label>
            Date
            <Req />
          </label>
          <input
            type="date"
            min={today()}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setSlot(null);
            }}
          />
        </div>
      </div>
      <div className="slots">
        {slots.map((x) => (
          <button
            key={x.start}
            className={`slot ${slot?.start === x.start ? 'SEL' : x.state}`}
            disabled={x.state !== 'AVAILABLE'}
            onClick={() => setSlot(x)}
          >
            {slotRange(x.start)}
            <small>
              {slot?.start === x.start
                ? 'Selected'
                : x.state === 'AVAILABLE'
                  ? 'Open'
                  : x.state === 'BOOKED'
                    ? 'Booked'
                    : 'Closed'}
            </small>
          </button>
        ))}
      </div>
      {doctorId && !slots.length && <p className="note">No slots for this day.</p>}
      <h2 style={{ marginTop: 14 }}>
        3 · Services and payment{' '}
        <small className="note">(optional now; payment can be taken later)</small>
      </h2>
      {lines.map((l, i) => (
        <div className="f" key={i}>
          <div>
            <label>Service</label>
            <select
              value={l.sid}
              onChange={(e) =>
                setLines(lines.map((x, j) => (j === i ? { ...x, sid: e.target.value } : x)))
              }
            >
              <option value="">Select</option>
              {svc
                .filter((x) => x.active !== false)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} · {bdt(x.price)}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label>Qty</label>
            <input
              type="number"
              min="1"
              value={l.qty}
              onChange={(e) =>
                setLines(lines.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))
              }
            />
          </div>
          <RemoveButton onClick={() => setLines(lines.filter((_, j) => j !== i))} />
        </div>
      ))}
      <button className="b o" onClick={() => setLines([...lines, { sid: '', qty: 1 }])}>
        <Plus size={15} />
        Add service
      </button>
      {items.length > 0 && (
        <>
          <p style={{ margin: '10px 0' }}>Total {bdt(total)}</p>
          <div className="f">
            <div>
              <label>Amount received now (blank = full, 0 = pay later)</label>
              <input type="number" min="0" value={amt} onChange={(e) => setAmt(e.target.value)} />
            </div>
            <div>
              <label>Method</label>
              <select value={method} onChange={(e) => setMethod(e.target.value)}>
                {['Cash', 'bKash', 'Nagad', 'Card', 'Bank'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
            {method !== 'Cash' && (
              <div>
                <label>
                  Transaction ID
                  <Req />
                </label>
                <input value={trx} onChange={(e) => setTrx(e.target.value)} />
              </div>
            )}
          </div>
        </>
      )}
      {err && <p className="err">{err}</p>}
      {pt ? (
        <button
          className="b"
          style={{ marginTop: 10 }}
          disabled={m.isPending}
          onClick={() => m.mutate()}
        >
          Send to doctor
        </button>
      ) : (
        <p className="note" style={{ marginTop: 10 }}>
          Find the patient, or register a new one, then the “Send to doctor” button appears here.
        </p>
      )}
    </div>
  );
}