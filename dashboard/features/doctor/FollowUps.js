'use client';
import { useQuery } from '@tanstack/react-query';
import { store } from '@/lib/datastore';
import { dateDotted } from './helpers';

export function FollowUps({ user }) {
  const { data = [] } = useQuery({
    queryKey: ['rx-d', user.doctorId],
    queryFn: () => store.prescriptions({ doctorId: user.doctorId }),
  });
  const td = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  const rows = data
    .filter(
      (r) =>
        r.nextVisit &&
        data.every((x) => x.appointmentId !== r.appointmentId || x.version <= r.version),
    )
    .sort((a, b) => a.nextVisit.localeCompare(b.nextVisit));
  return (
    <div className="card">
      {!rows.length ? (
        <p>No follow-ups scheduled. Set a next visit date on a prescription.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Next visit</th>
              <th>Patient</th>
              <th>Phone</th>
              <th>Diagnosis</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{dateDotted(r.nextVisit)}</td>
                <td>{r.patient?.name}</td>
                <td>{r.patient?.phone}</td>
                <td>{r.diagnosis}</td>
                <td>
                  {r.nextVisit < td ? (
                    <span className="badge CANCELLED">Overdue</span>
                  ) : r.nextVisit === td ? (
                    <span className="badge">Today</span>
                  ) : (
                    ''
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
