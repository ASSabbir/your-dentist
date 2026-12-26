'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { PrintInvoice } from '@/features/documents/PrintInvoice';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { bdt } from './helpers';

export function AdminInvoices({ user }) {
  const { data: inv = [] } = useQuery({
    queryKey: ['inv'],
    queryFn: () => store.invoices(),
  });
  const { data: vr = [] } = useQuery({
    queryKey: ['vr'],
    queryFn: store.voidRequests,
  });
  const [reason, setReason] = useState({});
  const [pr, setPr] = useState(null);
  const [m, err] = useAct(({ id, r }) =>
    store.requestVoid({ invoiceId: id, reason: r, by: user.name }),
  );
  const [d] = useAct(({ id, ok }) => store.decideVoid(id, ok, user.name));
  return (
    <>
      {user.role === 'admin' && vr.filter((x) => x.status === 'PENDING').length > 0 && (
        <div className="card">
          <h2>Pending void requests</h2>
          {vr
            .filter((x) => x.status === 'PENDING')
            .map((r) => {
              const i = inv.find((x) => x.id === r.invoiceId);
              return (
                <p key={r.id} style={{ margin: '10px 0' }}>
                  Bill {i?.billNo} · {r.reason} · by {r.by}{' '}
                  <button className="b" onClick={() => d.mutate({ id: r.id, ok: true })}>
                    Approve
                  </button>
                  <button className="b o" onClick={() => d.mutate({ id: r.id, ok: false })}>
                    Reject
                  </button>
                </p>
              );
            })}
        </div>
      )}
      <div className="card">
        {err && <p className="err">{err}</p>}
        {!inv.length ? (
          <p>No invoices yet. Recording a payment creates one.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Bill</th>
                <th>Date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {inv.map((i) => (
                <tr key={i.id}>
                  <td>{i.billNo}</td>
                  <td>{fmt(i.date)}</td>
                  <td>{i.items.map((x) => `${x.name} ×${x.qty}`).join(', ')}</td>
                  <td>{bdt(i.total)}</td>
                  <td>
                    {bdt(i.paid)}
                    <br />
                    <small>{i.words}</small>
                  </td>
                  <td>{bdt(i.due)}</td>
                  <td>
                    <Badge s={i.status} />
                    {i.voidReason && (
                      <small>
                        <br />
                        {i.voidReason}
                      </small>
                    )}
                  </td>
                  <td>
                    <button className="b o" onClick={() => setPr(i)}>
                      Print
                    </button>
                    {user.role === 'manager' && i.status !== 'VOID' && (
                      <>
                        <input
                          placeholder="Void reason"
                          onChange={(e) => setReason({ ...reason, [i.id]: e.target.value })}
                        />
                        <button
                          className="b o"
                          onClick={() => m.mutate({ id: i.id, r: reason[i.id] })}
                        >
                          Request void
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {pr && <PrintInvoice inv={pr} onClose={() => setPr(null)} />}
    </>
  );
}
