// Path: features/queue/TodaySummary.js
// Read-only summary of the doctor's own appointments for today.
export function TodaySummary({ appointments }) {
  const live = appointments.filter((a) => !['CANCELLED', 'RESCHEDULED'].includes(a.status));
  const n = (test) => live.filter(test).length;
  const rows = [
    ['Not arrived', n((a) => a.status === 'BOOKED')],
    ['At front desk', n((a) => a.status === 'CHECKED_IN' && !a.sentToDoctorAt)],
    ['Waiting for you', n((a) => a.status === 'CHECKED_IN' && a.sentToDoctorAt)],
    ['With you', n((a) => a.status === 'IN_CONSULTATION')],
    ['Finished', n((a) => a.status === 'COMPLETED')],
    ['No show', n((a) => a.status === 'NO_SHOW')],
  ];
  return (
    <section className="card w-full lg:w-56 lg:flex-none" aria-label="Today's summary">
      <p className="text-muted text-sm">Today’s patients</p>
      <p className="font-display text-brand-900 text-5xl leading-none my-2">{live.length}</p>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label} className="border-line flex justify-between border-t py-1.5 text-sm">
            <dt>{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}