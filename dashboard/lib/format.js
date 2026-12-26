export const bdt = (n) => '৳' + Number(n || 0).toLocaleString('en-IN');

export const fmt = (d) =>
  new Date(d).toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    dateStyle: 'short',
    timeStyle: 'short',
  });

export const dmy = (d) =>
  new Date(d.length === 10 ? d + 'T12:00:00+06:00' : d).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

export const addDays = (date, n) => {
  const t = new Date(date + 'T12:00:00+06:00');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
};

export const weekday = (date) =>
  new Date(date + 'T12:00:00+06:00').toLocaleDateString('en-GB', {
    timeZone: 'Asia/Dhaka',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const to12 = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')}`;
};

export const initials = (n) =>
  n
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter((w) => w && !/^(dr\.?|prof\.?)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

const ap = (hm) => (+hm.slice(0, 2) < 12 ? 'AM' : 'PM');

export const slotRange = (slotStart, mins = 30) => {
  const a = slotStart.slice(11, 16);
  const t = +a.slice(0, 2) * 60 + +a.slice(3) + mins;
  const b = `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  return ap(a) === ap(b)
    ? `${to12(a)} – ${to12(b)} ${ap(b)}`
    : `${to12(a)} ${ap(a)} – ${to12(b)} ${ap(b)}`;
};
