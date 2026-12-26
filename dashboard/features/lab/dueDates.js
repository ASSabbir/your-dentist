// ---- deadlines (orders made before deadlines existed count as "ordered + 48 hours")
export const dueOf = (o) =>
  o.dueAt || new Date(new Date(o.orderedAt).getTime() + 48 * 3600e3).toISOString();

const dayKey = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

export const dueState = (o) => {
  if (['REPORT_UPLOADED', 'REVIEWED'].includes(o.status)) return 'done';
  const d = dayKey(dueOf(o));
  const t = dayKey(new Date());
  return d < t ? 'late' : d === t ? 'today' : 'ok';
};
