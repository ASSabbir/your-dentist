'use client';
import { useState } from 'react';
import { bdt, today } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useRefs } from '@/features/documents/useRefs';
import { F, KINDS } from './helpers';
import { Scans } from './Scans';

// ---- add one old document
export function DocForm({ patient, kind, user, onClose }) {
  const { doctors } = useRefs();
  const [date, setDate] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [note, setNote] = useState('');
  const [scans, setScans] = useState([]);
  const [inv, setInv] = useState({
    billNo: '',
    discount: '',
    paid: '',
    items: [{ name: '', rate: '', qty: 1 }],
  });
  const [rows, setRows] = useState(
    Array.from({ length: 3 }, () => ({ date: '', amount: '', purpose: '', remarks: '' })),
  );
  const [rec, setRec] = useState({});
  const [rx, setRx] = useState({
    complaint: '',
    diagnosis: '',
    investigations: '',
    advice: '',
    nextVisit: '',
    items: [{ drug: '', dose: '', frequency: '', duration: '', instruction: '' }],
  });
  const upd = (set, list, i, k, v) => set(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const [m, err] = useAct(() => {
    const data =
      kind === 'invoice'
        ? { ...inv, items: inv.items.filter((x) => x.name.trim()) }
        : kind === 'sheet'
          ? {
              rows: rows
                .filter((r) => r.amount !== '' || r.purpose.trim())
                .map((r) => ({ ...r, date: r.date || date })),
            }
          : kind === 'record'
            ? rec
            : rx;
    return store.addOldDoc({
      patientId: patient.id,
      kind,
      date,
      doctorId,
      data,
      scans,
      note,
      actor: user.name,
    });
  }, onClose);
  const total =
    inv.items.reduce((t, x) => t + (Number(x.rate) || 0) * (Number(x.qty) || 0), 0) -
    (Number(inv.discount) || 0);
  const RECF = [
    ['c_o', 'C/O'],
    ['hpi', 'HPI'],
    ['pmh', 'PMH'],
    ['drugs', 'DRUGS'],
    ['allergy', 'ALLERGY'],
    ['intraoral', 'O/E (01) INTRAORAL'],
    ['extraoral', '(02) EXTRAORAL'],
    ['lymph_node', '(03) LYMPH NODE'],
    ['investigations', 'INVESTIGATIONS'],
    ['diagnosis', 'DIAGNOSIS'],
    ['treatment_plan', 'TREATMENT PLAN'],
    ['referrals', 'REFERRALS'],
  ];
  return (
    <div className="overlay center">
      <div className="card modal" style={{ width: 'min(900px,100%)' }}>
        <div className="rowbetween">
          <h2>
            Add old {KINDS[kind].toLowerCase()} · {patient.name} (REF {patient.legacyRefNo})
          </h2>
          <button className="b o" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="f">
          <F l="Date on the paper *">
            <input
              type="date"
              max={today()}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </F>
          {kind !== 'sheet' && (
            <F l="Doctor (optional)">
              <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                <option value="">—</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </F>
          )}
          <F l="Note (optional)">
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </F>
        </div>
        {kind === 'invoice' && (
          <>
            <div className="f">
              <F l="Bill no on the paper">
                <input
                  value={inv.billNo}
                  onChange={(e) => setInv({ ...inv, billNo: e.target.value })}
                />
              </F>
            </div>
            {inv.items.map((x, i) => (
              <div className="f" key={i}>
                <F l="Work description">
                  <input
                    value={x.name}
                    onChange={(e) =>
                      upd((v) => setInv({ ...inv, items: v }), inv.items, i, 'name', e.target.value)
                    }
                  />
                </F>
                <F l="Rate">
                  <input
                    type="number"
                    min="0"
                    value={x.rate}
                    onChange={(e) =>
                      upd((v) => setInv({ ...inv, items: v }), inv.items, i, 'rate', e.target.value)
                    }
                  />
                </F>
                <F l="Qty">
                  <input
                    type="number"
                    min="1"
                    value={x.qty}
                    onChange={(e) =>
                      upd((v) => setInv({ ...inv, items: v }), inv.items, i, 'qty', e.target.value)
                    }
                  />
                </F>
              </div>
            ))}
            <button
              className="b o"
              onClick={() =>
                setInv({ ...inv, items: [...inv.items, { name: '', rate: '', qty: 1 }] })
              }
            >
              Add row
            </button>
            <div className="f" style={{ marginTop: 10 }}>
              <F l="Discount">
                <input
                  type="number"
                  min="0"
                  value={inv.discount}
                  onChange={(e) => setInv({ ...inv, discount: e.target.value })}
                />
              </F>
              <F l="Paid amount">
                <input
                  type="number"
                  min="0"
                  value={inv.paid}
                  onChange={(e) => setInv({ ...inv, paid: e.target.value })}
                />
              </F>
            </div>
            <p className="note">Bill total {bdt(Math.max(total, 0))}</p>
          </>
        )}
        {kind === 'sheet' && (
          <>
            <p className="note">
              One line for each payment written on the sheet. A row without a date uses the date
              above.
            </p>
            {rows.map((r, i) => (
              <div className="f" key={i}>
                <F l="Date">
                  <input
                    type="date"
                    max={today()}
                    value={r.date}
                    onChange={(e) => upd(setRows, rows, i, 'date', e.target.value)}
                  />
                </F>
                <F l="Amount">
                  <input
                    type="number"
                    min="0"
                    value={r.amount}
                    onChange={(e) => upd(setRows, rows, i, 'amount', e.target.value)}
                  />
                </F>
                <F l="Purpose">
                  <input
                    value={r.purpose}
                    onChange={(e) => upd(setRows, rows, i, 'purpose', e.target.value)}
                  />
                </F>
                <F l="Remarks">
                  <input
                    value={r.remarks}
                    onChange={(e) => upd(setRows, rows, i, 'remarks', e.target.value)}
                  />
                </F>
              </div>
            ))}
            <button
              className="b o"
              onClick={() => setRows([...rows, { date: '', amount: '', purpose: '', remarks: '' }])}
            >
              Add row
            </button>
          </>
        )}
        {kind === 'record' && (
          <div className="f">
            {RECF.map(([k, l]) => (
              <F
                key={k}
                l={l}
                wide={['intraoral', 'extraoral', 'lymph_node', 'investigations'].includes(k)}
              >
                <textarea
                  rows={2}
                  value={rec[k] || ''}
                  onChange={(e) => setRec({ ...rec, [k]: e.target.value })}
                />
              </F>
            ))}
          </div>
        )}
        {kind === 'rx' && (
          <>
            <div className="f">
              <F l="Complaint">
                <textarea
                  rows={2}
                  value={rx.complaint}
                  onChange={(e) => setRx({ ...rx, complaint: e.target.value })}
                />
              </F>
              <F l="Diagnosis">
                <textarea
                  rows={2}
                  value={rx.diagnosis}
                  onChange={(e) => setRx({ ...rx, diagnosis: e.target.value })}
                />
              </F>
              <F l="Investigations">
                <textarea
                  rows={2}
                  value={rx.investigations}
                  onChange={(e) => setRx({ ...rx, investigations: e.target.value })}
                />
              </F>
            </div>
            {rx.items.map((x, i) => (
              <div className="f" key={i}>
                {[
                  ['drug', 'Medicine'],
                  ['dose', 'Dose'],
                  ['frequency', 'Times a day'],
                  ['duration', 'Duration'],
                  ['instruction', 'Instruction'],
                ].map(([k, l]) => (
                  <F key={k} l={l}>
                    <input
                      value={x[k]}
                      onChange={(e) =>
                        upd((v) => setRx({ ...rx, items: v }), rx.items, i, k, e.target.value)
                      }
                    />
                  </F>
                ))}
              </div>
            ))}
            <button
              className="b o"
              onClick={() =>
                setRx({
                  ...rx,
                  items: [
                    ...rx.items,
                    { drug: '', dose: '', frequency: '', duration: '', instruction: '' },
                  ],
                })
              }
            >
              Add medicine
            </button>
            <div className="f" style={{ marginTop: 10 }}>
              <F l="Advice">
                <textarea
                  rows={2}
                  value={rx.advice}
                  onChange={(e) => setRx({ ...rx, advice: e.target.value })}
                />
              </F>
              <F l="Next visit">
                <input
                  type="date"
                  value={rx.nextVisit}
                  onChange={(e) => setRx({ ...rx, nextVisit: e.target.value })}
                />
              </F>
            </div>
          </>
        )}
        <Scans scans={scans} setScans={setScans} />
        {err && <p className="err">{err}</p>}
        <p style={{ marginTop: 12 }}>
          <button className="b" disabled={m.isPending || !date} onClick={() => m.mutate()}>
            {m.isPending ? 'Saving…' : 'Save document'}
          </button>{' '}
          <button className="b o" onClick={onClose}>
            Cancel
          </button>
        </p>
      </div>
    </div>
  );
}
