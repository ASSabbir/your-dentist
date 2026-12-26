// Appointment slip (PDF) with the patient's name, token and a scannable QR code. Built in the browser.
import { jsPDF } from 'jspdf';
const NAVY = [6, 50, 58],
  MUTED = [91, 112, 119];
const addMin = (hm, m) => {
  const [h, mi] = hm.split(':').map(Number);
  const t = h * 60 + mi + m;
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
const to12 = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
// The built-in PDF fonts cannot draw Bangla, so non-Latin text is drawn on a canvas by the browser and placed as a picture.
function textPng(text, px, bold, rgb) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const f = `${bold ? '600 ' : ''}${px}px system-ui, "Noto Sans Bengali", sans-serif`;
  ctx.font = f;
  const w = Math.ceil(ctx.measureText(text).width) + 4;
  c.width = w * 2;
  c.height = Math.ceil(px * 1.5) * 2;
  const x = c.getContext('2d');
  x.scale(2, 2);
  x.font = f;
  x.fillStyle = `rgb(${rgb.join(',')})`;
  x.textBaseline = 'top';
  x.fillText(text, 2, 2);
  return { url: c.toDataURL('image/png'), w: c.width / 2, h: c.height / 2 };
}
function put(d, text, x, y, { size = 11, bold = false, color = NAVY, align = 'left' } = {}) {
  if (/[^\u0000-ÿ]/.test(text)) {
    const t = textPng(text, size * 3, bold, color);
    const mmW = (t.w / 3) * 0.3528,
      mmH = (t.h / 3) * 0.3528;
    d.addImage(t.url, 'PNG', align === 'center' ? x - mmW / 2 : x, y - mmH * 0.78, mmW, mmH);
    return;
  }
  d.setFont('helvetica', bold ? 'bold' : 'normal');
  d.setFontSize(size);
  d.setTextColor(...color);
  d.text(String(text), x, y, { align });
}
export async function slipPdf(a, { slotMinutes = 30 } = {}) {
  // a: booking from createBooking / portal; needs tokenNo, qrRef, slotStart, patient.name, doctorName, branchName
  const QR = (await import('qrcode')).default;
  const qr = await QR.toDataURL(a.qrRef || a.tokenNo, {
    margin: 1,
    width: 360,
    color: { dark: '#06323a', light: '#ffffff' },
  });
  const d = new jsPDF({ unit: 'mm', format: 'a5' });
  const W = 148;
  const t0 = a.slotStart.slice(11, 16);
  const date = new Date(a.slotStart).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Dhaka',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  d.setFillColor(...NAVY);
  d.rect(0, 0, W, 30, 'F');
  d.setFont('times', 'bold');
  d.setFontSize(24);
  d.setTextColor(255, 255, 255);
  d.text('YOUR DENTIST', W / 2, 15, { align: 'center' });
  d.setFont('helvetica', 'normal');
  d.setFontSize(9);
  d.setTextColor(190, 227, 234);
  d.text('Creating Beautiful Smiles Everyday', W / 2, 22, { align: 'center' });
  put(d, 'APPOINTMENT SLIP', W / 2, 44, { size: 13, bold: true, align: 'center' });
  d.setDrawColor(200, 220, 224);
  d.line(14, 49, W - 14, 49);
  d.addImage(qr, 'PNG', W / 2 - 25, 54, 50, 50);
  put(d, a.tokenNo, W / 2, 114, { size: 18, bold: true, align: 'center' });
  put(d, 'Booked · no payment needed now', W / 2, 121, { size: 9, color: MUTED, align: 'center' });
  const rows = [
    ['Patient', a.patient?.name || ''],
    ['Patient ID', a.patient?.patientId || ''],
    ['Date', date],
    ['Slot', `${to12(t0)} – ${to12(addMin(t0, slotMinutes))}`],
    ['Doctor', a.doctorName || ''],
    ['Branch', a.branchName || ''],
  ];
  let y = 134;
  rows.forEach(([k, v]) => {
    put(d, k.toUpperCase(), 16, y, { size: 8, color: MUTED });
    put(d, v, 48, y, { size: 11, bold: true });
    y += 8.5;
  });
  if (a.branchAddress) {
    const lines = d.splitTextToSize(
      a.branchAddress + (a.branchPhones?.length ? '  ·  ' + a.branchPhones.join(', ') : ''),
      W - 64,
    );
    d.setFont('helvetica', 'normal');
    d.setFontSize(8.5);
    d.setTextColor(...MUTED);
    d.text(lines, 48, y - 3);
    y += lines.length * 4;
  }
  d.setDrawColor(200, 220, 224);
  d.line(14, 192, W - 14, 192);
  d.setFont('helvetica', 'normal');
  d.setFontSize(8.5);
  d.setTextColor(...MUTED);
  d.text(
    'Please arrive 10 minutes early. Show this QR code or your token at the front desk.',
    W / 2,
    198,
    { align: 'center' },
  );
  d.text('Payment is taken at the clinic.  www.yourdentistbd.com', W / 2, 203, { align: 'center' });
  return d;
}
export async function downloadSlip(a, opts) {
  const d = await slipPdf(a, opts);
  d.save(`appointment-slip-${a.tokenNo}.pdf`);
}
