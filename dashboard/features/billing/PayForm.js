// Path: features/billing/PayForm.js
'use client';
import { Plus } from 'lucide-react';
import { Req } from '@/components/Req';
import { RemoveButton } from '@/components/RemoveButton';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useDocs } from '@/features/documents/useDocs';
import { useAct } from '@/hooks/useAct';
import { store } from '@/lib/datastore';
import { bdt, slotRange } from '@/lib/format';

const METHODS = ['Cash', 'bKash', 'Nagad', 'Card', 'Bank'];
const newPart = () => ({ method: 'Cash', amount: '', trx: '', account: '' });

// Take a payment for one visit: add services, give a discount, and receive the money in one or
// several parts (for example some cash and the rest on bKash). Whatever is not paid stays as due.
export function PayForm({ a, user, onClose }) {
  const { data: svc = [] } = useQuery({ queryKey: ['svc'], queryFn: store.services });
  const { data: st } = useQuery({ queryKey: ['settings'], queryFn: store.settings });
  const { data: bill } = useQuery({
    queryKey: ['bill', a.id],
    queryFn: async () => (await store.billingFor([a.id]))[a.id] || null,
  });
  const accounts = st?.paymentAccounts || [];
  const docs = useDocs();
  const [lines, setLines] = useState([]);
  const [parts, setParts] = useState([newPart()]);
  const [disc, setDisc] = useState('0');
  const [remarks, setRemarks] = useState('');
  const [receipt, setReceipt] = useState(null);
  const items = lines
    .filter((l) => l.sid)
    .map((l) => {
      const s = svc.find((x) => x.id === l.sid);
      return { name: s.name, rate: s.price, qty: Number(l.qty) || 1 };
    });
  const added = items.reduce((s, i) => s + i.rate * i.qty, 0);
  const gross = (bill?.total || 0) + added;
  const discount = Number(disc) || 0;
  const total = gross - discount;
  const due = total - (bill?.paid || 0);
  // one blank amount means "the full balance"; with several parts every amount is typed
  const single = parts.length === 1 && parts[0].amount === '';
  const rows = single ? [{ ...parts[0], amount: Math.max(due, 0) }] : parts;
  const paying = rows.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const dueAfter = due - paying;
  const setPart = (i, patch) => setParts(parts.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  const [m, err] = useAct(async () => {
    if (!bill && !items.length) throw new Error('Choose at least one service for the bill.');
    if (discount < 0) throw new Error('Discount cannot be negative.');
    if (discount > gross) throw new Error('Discount is more than the bill.');
    if (!(paying > 0) && !(discount > 0) && !items.length)
      throw new Error('Nothing to collect. Add a service first, or enter an amount.');
    if (paying > due) throw new Error(`The amounts add up to more than the balance (${bdt(due)}).`);
    const sent = rows.filter((p) => Number(p.amount) > 0);
    for (const p of sent) {
      if (p.method !== 'Cash' && !p.trx.trim())
        throw new Error(`Enter the transaction ID for the ${p.method} payment.`);
      if (accounts.some((x) => x.method === p.method) && !p.account)
        throw new Error(`Choose which ${p.method} account received the money.`);
    }
    return store.recordPayment({
      appointmentId: a.id,
      items,
      discount,
      parts: sent.map((p) => ({
        method: p.method,
        amount: Number(p.amount),
        trxId: p.trx.trim(),
        account: p.account || undefined,
      })),
      remarks,
      receivedBy: user.name,
    });
  }, setReceipt);

  const Head = () => (
    <div>
      <b>{a.patient?.name}</b> · {a.patient?.patientId} · {a.tokenNo} · {slotRange(a.slotStart)}
    </div>
  );
  if (receipt)
    return (
      <div className="card modal">
        <h2>{receipt.paid > 0 ? 'Payment saved' : 'Bill saved'}</h2>
        <Head />
        <p style={{ margin: '10px 0' }}>
          Bill {receipt.billNo} · Paid {bdt(receipt.paid)} of {bdt(receipt.total)}
          {receipt.discount > 0 && <> (discount {bdt(receipt.discount)})</>} ·{' '}
          <b className={receipt.due ? 'dueamt' : ''}>
            {receipt.due ? `Due ${bdt(receipt.due)}` : 'Fully paid'}
          </b>
        </p>
        <button className="b" onClick={() => docs.print('invoice', receipt, a.patient)}>
          Print invoice
        </button>{' '}
        <button className="b o" onClick={() => docs.view('invoice', receipt, a.patient)}>
          View invoice
        </button>{' '}
        <button className="b o" onClick={onClose}>
          Close
        </button>
        {docs.node}
      </div>
    );
  const fullyPaid = bill && !items.length && due <= 0 && !(discount > 0);
  const label =
    paying > 0
      ? `Receive ${bdt(paying)}${dueAfter > 0 ? ` · ${bdt(dueAfter)} stays due` : ''}`
      : items.length
        ? `Save bill · ${bdt(Math.max(due, 0))} due`
        : 'Apply discount';
  return (
    <div className="card modal">
      <div className="rowbetween">
        <h2>Take payment</h2>
        <button className="b o" onClick={onClose}>
          Close
        </button>
      </div>
      <Head />
      {bill ? (
        <p className="note" style={{ margin: '8px 0' }}>
          Bill {bill.billNo}: {bill.items.map((i) => `${i.name} ×${i.qty}`).join(', ')} ·{' '}
          {bill.discount > 0 && <>Discount {bdt(bill.discount)} · </>}Total {bdt(bill.total)} · Paid{' '}
          {bdt(bill.paid)} · <b>Due {bdt(bill.total - bill.paid)}</b>
        </p>
      ) : (
        <p className="note" style={{ margin: '8px 0' }}>
          No bill yet for this visit. Choose the services to create it.
        </p>
      )}
      {lines.map((l, i) => (
        <div className="f" key={i}>
          <div>
            <label>
              {bill ? 'Add service' : 'Service'}
              <Req />
            </label>
            <select
              value={l.sid}
              onChange={(e) =>
                setLines(lines.map((x, j) => (j === i ? { ...x, sid: e.target.value } : x)))
              }
            >
              <option value="">Select</option>
              {svc
                .filter((s) => s.active !== false)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {bdt(s.price)}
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
        {bill ? 'Add another service to this bill' : 'Add service'}
      </button>
      <div className="f" style={{ marginTop: 12 }}>
        <div>
          <label>Discount (৳)</label>
          <input
            type="number"
            min="0"
            value={disc}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDisc(e.target.value)}
          />
        </div>
      </div>

      <h3 style={{ margin: '16px 0 6px' }}>Payment</h3>
      {parts.map((p, i) => {
        const accs = accounts.filter((x) => x.method === p.method);
        return (
          <div className="f" key={i}>
            <div>
              <label>
                Method
                <Req />
              </label>
              <select
                value={p.method}
                onChange={(e) => setPart(i, { method: e.target.value, account: '', trx: '' })}
              >
                {METHODS.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
            {accs.length > 0 && (
              <div>
                <label>
                  {p.method} account
                  <Req />
                </label>
                <select value={p.account} onChange={(e) => setPart(i, { account: e.target.value })}>
                  <option value="">Select</option>
                  {accs.map((x) => (
                    <option key={x.id} value={`${x.label}${x.number ? ' ' + x.number : ''}`}>
                      {x.label}
                      {x.number ? ` · ${x.number}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label>
                Amount
                {parts.length > 1 && <Req />}
                {parts.length > 1 && (
                  <button
                    type="button"
                    className="link restbtn"
                    onClick={() =>
                      setPart(i, {
                        amount: String(Math.max(due - paying + (Number(p.amount) || 0), 0)),
                      })
                    }
                  >
                    Rest
                  </button>
                )}
              </label>
              <input
                type="number"
                min="0"
                value={p.amount}
                placeholder={parts.length === 1 ? `Full balance ${Math.max(due, 0)}` : '0'}
                onChange={(e) => setPart(i, { amount: e.target.value })}
              />
            </div>
            {p.method !== 'Cash' && (
              <div>
                <label>
                  Transaction ID
                  <Req />
                </label>
                <input value={p.trx} onChange={(e) => setPart(i, { trx: e.target.value })} />
              </div>
            )}
            {parts.length > 1 && (
              <RemoveButton onClick={() => setParts(parts.filter((_, j) => j !== i))} />
            )}
          </div>
        );
      })}
      <button
        className="b o"
        onClick={() => {
          // a split starts with empty amounts; "Rest" fills whatever is still unpaid
          if (single) setParts([{ ...parts[0], amount: '' }, newPart()]);
          else setParts([...parts, newPart()]);
        }}
      >
        <Plus size={15} />
        Split with another method
      </button>
      <div className="f" style={{ marginTop: 12 }}>
        <div>
          <label>Note</label>
          <input value={remarks} onChange={(e) => setRemarks(e.target.value)} />
        </div>
      </div>

      <div className="paysum">
        <span>
          Bill total <b>{bdt(total)}</b>
          {discount > 0 && <small> (after {bdt(discount)} discount)</small>}
        </span>
        <span>
          Already paid <b>{bdt(bill?.paid || 0)}</b>
        </span>
        <span>
          This payment <b>{bdt(paying)}</b>
        </span>
        <span className={dueAfter === 0 ? 'paysum-ok' : 'paysum-due'}>
          {dueAfter > 0 && (
            <>
              Due after this <b>{bdt(dueAfter)}</b>
            </>
          )}
          {dueAfter === 0 && <b>Fully paid</b>}
          {dueAfter < 0 && (
            <>
              More than the balance by <b>{bdt(-dueAfter)}</b>
            </>
          )}
        </span>
      </div>
      {err && <p className="err">{err}</p>}
      {fullyPaid ? (
        <p className="fullpaid">✓ This bill is fully paid. To charge more, add a service above.</p>
      ) : (
        <button className="b" disabled={m.isPending} onClick={() => m.mutate()}>
          {label}
        </button>
      )}
    </div>
  );
}