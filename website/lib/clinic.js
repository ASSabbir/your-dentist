export const CLINIC = {
  email: 'mabsurchoudhury@yahoo.com',
  web: 'www.yourdentistbd.com',
  drPhone: '01711 811061',
  years: 20,
};
export const slug = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
export const mapUrl = (addr) =>
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr);
const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const to12 = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
export function hours(sc) {
  if (!sc) return { open: [], closed: [], shifts: '' };
  const order = [6, 0, 1, 2, 3, 4, 5];
  return {
    open: order.filter((d) => !sc.offDays.includes(d)).map((d) => D[d]),
    closed: sc.offDays.map((d) => D[d]),
    shifts: sc.shifts.map(([a, b]) => `${to12(a)} – ${to12(b)}`).join(', '),
  };
}
