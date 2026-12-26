'use client';
import { useQuery } from '@tanstack/react-query';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';

export function Messages({ user }) {
  const { data = [] } = useQuery({
    queryKey: ['l-msg'],
    queryFn: () => store.list('messages'),
  });
  const [m] = useAct((x) => store.saveItem('messages', x, user.name));
  return (
    <div className="card">
      {!data.length ? (
        <p>No messages yet. Website contact form submissions appear here.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>From</th>
              <th>Message</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.map((x) => (
              <tr key={x.id} style={{ opacity: x.handled ? 0.5 : 1 }}>
                <td>{fmt(x.at)}</td>
                <td>
                  {x.name}
                  <br />
                  <small>{x.phone}</small>
                </td>
                <td>{x.message}</td>
                <td>
                  {!x.handled && (
                    <button className="b o" onClick={() => m.mutate({ id: x.id, handled: true })}>
                      Mark handled
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
