// Business rules (appointment status flow, slot rules, bill items). Move to the backend later.
import { dowD, load } from './core.js';

// ---- domain rules (move to backend later) ----
// A booking is BOOKED from the moment it is made (no payment at booking). Payment is taken at the front desk, before or after the doctor.
export const STATUS = {
  BOOKED: 'BOOKED',
  CHECKED_IN: 'CHECKED_IN',
  IN_CONSULTATION: 'IN_CONSULTATION',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW',
  RESCHEDULED: 'RESCHEDULED',
};

export const NEXT = {
  BOOKED: ['CHECKED_IN', 'CANCELLED', 'NO_SHOW'],
  CHECKED_IN: ['IN_CONSULTATION', 'NO_SHOW'],
  IN_CONSULTATION: ['COMPLETED'],
  NO_SHOW: ['CHECKED_IN'],
}; // a no-show can be undone by checking the patient in

export const ACTIVE = ['BOOKED', 'CHECKED_IN', 'IN_CONSULTATION', 'COMPLETED']; // these statuses occupy the slot
// A booking holds its slot from the moment it is made, checked in or not.
// Only cancelled, no-show and rescheduled bookings free it.
export const holdsSlot = (status) => ACTIVE.includes(status);

export const sweep = () => false; // kept for compatibility: there are no timed holds any more

export const slotTimes = (sc) => {
  const out = [];
  sc.shifts.forEach(([s, e]) => {
    let [h, m] = s.split(':').map(Number);
    const [eh, em] = e.split(':').map(Number);
    while (h * 60 + m + sc.slotMinutes <= eh * 60 + em) {
      out.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      m += sc.slotMinutes;
      if (m >= 60) {
        h += 1;
        m -= 60;
      }
    }
  });
  return out;
};

export const isClosed = (ex, date, time, doctorId, branchId) =>
  ex.some(
    (e) =>
      e.date === date &&
      (!e.doctorId || e.doctorId === doctorId) &&
      (!e.branchId || e.branchId === branchId) &&
      (e.type === 'holiday' || (e.type === 'slot' && e.time === time)),
  );

export function checkBookable(doctorId, branchId, slotStart) {
  // the same rules the slot grid shows, enforced again here
  const date = slotStart.slice(0, 10),
    time = slotStart.slice(11, 16);
  const sc = load('schedule');
  const d = load('doctors').find((x) => x.id === doctorId);
  if (!d || d.active === false) throw new Error('This doctor is not available.');
  if (!d.branches.includes(branchId)) throw new Error('This doctor does not sit at that branch.');
  if (sc.offDays.includes(dowD(date))) throw new Error('The clinic is closed on this day.');
  if (!slotTimes(sc).includes(time)) throw new Error('That time is outside the clinic schedule.');
  if (isClosed(load('exceptions'), date, time, doctorId, branchId))
    throw new Error('This slot is closed (holiday or closure).');
}

export const cleanItems = (items) =>
  (items || []).map((x) => {
    const name = String(x.name || '').trim(),
      rate = Number(x.rate),
      qty = Number(x.qty);
    if (!name || !Number.isFinite(rate) || rate < 0 || !Number.isInteger(qty) || qty < 1)
      throw new Error('Each service needs a name, a rate of 0 or more and a whole quantity.');
    return { name, rate, qty, amount: rate * qty };
  });

export const missingFields = (p) =>
  ['name', 'age', 'sex']
    .filter((k) => !String(p[k] ?? '').trim())
    .concat(String(p.allergy ?? '').trim() ? [] : ['allergy']);

export const wordsBDT = (n) => {
  const o =
      'ZERO ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT NINE TEN ELEVEN TWELVE THIRTEEN FOURTEEN FIFTEEN SIXTEEN SEVENTEEN EIGHTEEN NINETEEN'.split(
        ' ',
      ),
    t = ',,TWENTY,THIRTY,FORTY,FIFTY,SIXTY,SEVENTY,EIGHTY,NINETY'.split(',');
  const f = (x) =>
    x < 20
      ? o[x]
      : x < 100
        ? t[Math.floor(x / 10)] + (x % 10 ? ' ' + o[x % 10] : '')
        : x < 1000
          ? o[Math.floor(x / 100)] + ' HUNDRED' + (x % 100 ? ' ' + f(x % 100) : '')
          : x < 100000
            ? f(Math.floor(x / 1000)) + ' THOUSAND' + (x % 1000 ? ' ' + f(x % 1000) : '')
            : f(Math.floor(x / 100000)) + ' LAKH' + (x % 100000 ? ' ' + f(x % 100000) : '');
  return f(Math.round(n)) + ' TAKA ONLY';
};
