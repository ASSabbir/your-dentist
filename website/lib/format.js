export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

// 12-hour clock helpers (the site never shows 24-hour times)
export const to12 = (hm) => {
  const [h, m] = String(hm).split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
export const time12 = (iso) =>
  to12(
    new Date(iso).toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
  );
export const dateFull = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'full' });
export const dateMedium = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium' });
