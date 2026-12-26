// Small helpers used by more than one data module (mail, phone/email checks, patient accounts, OTP).
import { base, iso, load, save, uid } from './core.js';

export function cancelFollowUp(a, by) {
  const inv = load('invoices').find(
    (i) => i.appointmentId === a.id && i.status !== 'VOID' && i.paid > 0,
  );
  if (!inv) return;
  const v = load('voidRequests');
  if (v.some((x) => x.invoiceId === inv.id && x.status === 'PENDING')) return;
  v.push({
    id: uid('vr'),
    invoiceId: inv.id,
    billNo: inv.billNo,
    reason: `Appointment ${a.tokenNo} was cancelled after payment. Please review the refund.`,
    by,
    auto: true,
    status: 'PENDING',
    at: iso(new Date()),
  });
  save('voidRequests', v);
  base._notify('Admin', `Refund review needed: ${a.tokenNo} cancelled after payment`);
}

// ---- patient accounts (DEMO ONLY: backend must provide real auth + SMS) ----
export const normPhone = (p) => '0' + String(p).replace(/\D/g, '').slice(-10);

export const phoneOk = (p) => /^(\+?88)?01[3-9]\d{8}$/.test(String(p).replace(/[\s-]/g, ''));

export const hashPw = async (s) => {
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('yd-demo:' + s));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'plain:' + s;
  }
};

export const profileIds = (acc) => [
  acc.patientId,
  ...load('patients')
    .filter((p) => p.parentPatientId === acc.patientId)
    .map((p) => p.id),
];

export const own = (accId, patientId) => {
  const acc = load('accounts').find((a) => a.id === accId);
  if (!acc || !profileIds(acc).includes(patientId))
    throw new Error('You do not have access to this record.');
  return acc;
};

export const newPatient = (fields) => {
  const pts = load('patients');
  const meta = load('meta');
  meta.patientSeq += 1;
  const p = {
    id: uid('p'),
    patientId: 'YD-' + String(meta.patientSeq).padStart(6, '0'),
    ...fields,
    createdAt: iso(new Date()),
  };
  pts.push(p);
  save('patients', pts);
  save('meta', meta);
  return p;
};
