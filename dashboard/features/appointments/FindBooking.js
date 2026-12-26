'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { PayForm } from '@/features/billing/PayForm';
import { slotRange } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useDebounce } from '@/hooks/useDebounce';

// Was "Token lookup". Finds a booking by token, QR code, mobile or Patient ID, on any date.
export function FindBooking({ user, go }) {
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim(), 300);
  const { data = [] } = useQuery({
    queryKey: ['find', dq],
    queryFn: () => store.findByToken(dq),
    enabled: dq.length > 2,
  });
  const [pay, setPay] = useState(null);
  const { data: bills = {} } = useQuery({
    queryKey: ['fbills', data.map((a) => a.id).join(',')],
    queryFn: () => store.billingFor(data.map((a) => a.id)),
    enabled: data.length > 0,
  });
  const [m, err] = useAct(({ id, to }) => store.setStatus(id, to, user.name));
  return (
    <div className="card">
      <div className="f">
        <div>
          <label>Token number, QR code text, mobile number or Patient ID</label>
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="e.g. T-0042 or 01711…"
          />
        </div>
      </div>
      {err && <p className="err">{err}</p>}
      {dq.length > 2 && !data.length && <p>No booking found.</p>}
      {data.map((a) => (
        <div className="docrow" key={a.id}>
          <div>
            <b>
              {a.tokenNo} · {a.patient?.name}
            </b>
            <small>
              {a.slotStart.slice(0, 10)} · {slotRange(a.slotStart)} · <Badge s={a.status} />
            </small>
          </div>
          <span className="rowact">
            {['BOOKED', 'NO_SHOW'].includes(a.status) && (
              <button className="b" onClick={() => m.mutate({ id: a.id, to: 'CHECKED_IN' })}>
                Check in
              </button>
            )}
            {['CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED'].includes(a.status) &&
              !(bills[a.id] && bills[a.id].total - bills[a.id].paid <= 0) && (
                <button className="b o" onClick={() => setPay(a)}>
                  Take payment
                </button>
              )}
          </span>
        </div>
      ))}
      {pay && (
        <div className="overlay center">
          <PayForm a={pay} user={user} onClose={() => setPay(null)} />
        </div>
      )}
    </div>
  );
}
