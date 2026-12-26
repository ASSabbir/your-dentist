'use client';
import { useQuery } from '@tanstack/react-query';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';

export function AuditLog() {
  const { data = [] } = useQuery({
    queryKey: ['audit'],
    queryFn: store.audit,
    refetchInterval: 5000,
  });
  return (
    <div className="card">
      {!data.length ? (
        <p>No activity yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>Action</th>
              <th>Record</th>
            </tr>
          </thead>
          <tbody>
            {data.map((a) => (
              <tr key={a.id}>
                <td>{fmt(a.at)}</td>
                <td>{a.actor}</td>
                <td>{a.action}</td>
                <td>
                  {a.entity} {String(a.entityId).slice(0, 10)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
