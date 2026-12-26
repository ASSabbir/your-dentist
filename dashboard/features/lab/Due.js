import { dmy } from '@/lib/format';
import { dueOf, dueState } from './dueDates';

export function Due({ o }) {
  const s = dueState(o);
  return (
    <div className="stack">
      <b className="nowrap">{dmy(dueOf(o))}</b>
      {s === 'late' && <span className="badge CANCELLED">Overdue</span>}
      {s === 'today' && <span className="badge BOOKED">Due today</span>}
      {s === 'done' && <small>Done</small>}
    </div>
  );
}
