'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';

export function NotificationBell({ user }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data = { items: [], unread: 0 } } = useQuery({
    queryKey: ['notif', user.id],
    queryFn: () =>
      store.notificationsFor({ role: user.role, userId: user.id, doctorId: user.doctorId }),
    refetchInterval: 4000,
  });
  return (
    <span style={{ position: 'relative' }}>
      <button
        className="b o"
        aria-label={`Notifications, ${data.unread} unread`}
        onClick={async () => {
          setOpen(!open);
          if (!open && data.unread) {
            await store.markRead(user.id);
            qc.invalidateQueries({ queryKey: ['notif'] });
          }
        }}
      >
        🔔{data.unread > 0 && <b style={{ marginLeft: 6, color: 'var(--bad)' }}>{data.unread}</b>}
      </button>
      {open && (
        <div
          className="card"
          style={{
            position: 'absolute',
            right: 0,
            top: 44,
            width: 320,
            zIndex: 20,
            maxHeight: 360,
            overflow: 'auto',
          }}
        >
          {!data.items.length ? (
            <p>No notifications yet.</p>
          ) : (
            data.items.map((n) => (
              <p key={n.id} style={{ marginBottom: 8 }}>
                {n.text}
                <br />
                <small style={{ color: 'var(--muted)' }}>{fmt(n.at)}</small>
              </p>
            ))
          )}
        </div>
      )}
    </span>
  );
}
