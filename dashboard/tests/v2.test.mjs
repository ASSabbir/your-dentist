// Tests for the v2 changes: Booked flow (no payment at booking), no OTP + email reset, payment any time, scalable search, safer voids/closing, lab files.
import fs from 'fs';
globalThis.fetch = async (u) => {
  const p = new URL('../public' + u, import.meta.url);
  const ok = fs.existsSync(p);
  return { ok, json: async () => JSON.parse(fs.readFileSync(p, 'utf8')) };
};
const mem = {};
globalThis.localStorage = {
  getItem: (k) => mem[k] ?? null,
  setItem: (k, v) => {
    mem[k] = String(v);
  },
  removeItem: (k) => {
    delete mem[k];
  },
  get length() {
    return Object.keys(mem).length;
  },
  key: (i) => Object.keys(mem)[i],
};
Object.defineProperty(globalThis, 'window', {
  value: { localStorage, dispatchEvent() {} },
  configurable: true,
});
const { store } = await import('../lib/datastore.js');
await store.clearAll();
let pass = 0,
  fail = 0;
const ok = (c, m) => {
  c ? pass++ : (fail++, console.log('FAIL:', m));
};
const rej = async (p, m) => {
  try {
    await p;
    fail++;
    console.log('FAIL (should reject):', m);
  } catch {
    pass++;
  }
};
const day = (n) =>
  new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
const dow = (s) => new Date(s + 'T12:00:00+06:00').getUTCDay();
const wd = (n) => {
  let k = n;
  while (dow(day(k)) === 5) k++;
  return day(k);
};
let fri = 1;
while (dow(day(fri)) !== 5) fri++;
const at = (date, t) => `${date}T${t}:00+06:00`;
const doc = 'd1',
  br = 'br-bn';
const mk = (phone, name = 'P ' + phone) => store.registerPatient({ name, phone, actor: 't' });

// --- schedule rules are enforced by the booking itself
await rej(
  store.createBooking({
    patient: { name: 'F', phone: '01711000001' },
    doctorId: doc,
    branchId: br,
    slotStart: at(day(fri), '11:00'),
  }),
  'Friday is closed',
);
await rej(
  store.createBooking({
    patient: { name: 'F', phone: '01711000001' },
    doctorId: doc,
    branchId: br,
    slotStart: at(wd(3), '03:07'),
  }),
  'outside shifts',
);
await rej(
  store.createBooking({
    patient: { name: 'F', phone: '01711000001' },
    doctorId: 'd2',
    branchId: 'br-dh',
    slotStart: at(wd(3), '11:00'),
  }),
  'doctor not at branch',
);
// --- accounts: no OTP, email, reset by email link
const acc = await store.register({
  name: 'Nadia',
  email: 'nadia@example.com',
  phone: '01712000001',
  password: 'password1',
});
ok(acc.accountId && !('demoCode' in acc), 'register needs no OTP');
const r0 = await store.requestReset({ email: 'nobody@example.com' });
ok(r0.ok === true && !r0.demoMail, 'unknown email gets the same answer');
await store.requestReset({ email: 'NADIA@example.com' });
const token = (await store.exportAll()).resets[0].token;
ok(token && (await store.exportAll()).mailbox[0].body.includes(token), 'reset link was mailed');
await rej(store.resetPasswordByToken({ token, password: 'short' }), 'short new password');
await store.resetPasswordByToken({ token, password: 'brandnew99' });
await rej(store.resetPasswordByToken({ token, password: 'another999' }), 'token is single use');
ok(
  (await store.login({ identifier: 'nadia@example.com', password: 'brandnew99' })).accountId ===
    acc.accountId,
  'login with new password',
);
await rej(store.login({ identifier: '01712000001', password: 'password1' }), 'old password dead');
// --- booking asks for details, then books with NO payment
const ctx0 = await store.bookingContext({ accountId: acc.accountId, patientId: acc.profileId });
ok(
  ctx0.missing.includes('age') && ctx0.missing.includes('allergy') && !ctx0.isReturning,
  'new patient: details missing, not returning',
);
await rej(
  store.createBooking({
    patient: { id: acc.profileId },
    accountId: acc.accountId,
    doctorId: doc,
    branchId: br,
    slotStart: at(wd(3), '11:00'),
    contactPhone: '01712000001',
  }),
  'cannot book before details are complete',
);
await store.updateProfile({
  accountId: acc.accountId,
  patientId: acc.profileId,
  patch: {
    age: '28Y',
    sex: 'Female',
    maritalStatus: 'Married',
    occupation: 'Teacher',
    address: 'Dhaka',
    allergy: 'Penicillin',
  },
});
ok(
  (await store.bookingContext({ accountId: acc.accountId, patientId: acc.profileId })).missing
    .length === 0,
  'details complete',
);
await rej(
  store.createBooking({
    patient: { id: acc.profileId },
    accountId: acc.accountId,
    doctorId: doc,
    branchId: br,
    slotStart: at(wd(3), '11:00'),
    contactPhone: '123',
  }),
  'mobile number is checked',
);
const b1 = await store.createBooking({
  patient: { id: acc.profileId },
  accountId: acc.accountId,
  doctorId: doc,
  branchId: br,
  slotStart: at(wd(3), '11:00'),
  contactPhone: '01712000001',
});
ok(
  b1.status === 'BOOKED' && !('holdExpiresAt' in b1) && b1.doctorName && b1.branchName,
  'booked immediately, with names for the slip',
);
await rej(
  store.createBooking({
    patient: { id: acc.profileId },
    accountId: acc.accountId,
    doctorId: 'd4',
    branchId: br,
    slotStart: at(wd(3), '11:00'),
    contactPhone: '01712000001',
  }),
  'same patient cannot hold two doctors at one time',
);
// --- front desk: check-in first, payment any time, in parts, services can be added
const nBefore = (await store.notificationsFor({ role: 'doctor', userId: 'x', doctorId: doc })).items
  .length;
let inv = await store.recordPayment({
  appointmentId: b1.id,
  items: [{ name: 'Consultation', rate: 1000, qty: 1 }],
  amount: 500,
  method: 'Cash',
  receivedBy: 'm',
});
ok(
  inv.status === 'PARTIAL' && (await store.appointments({ date: wd(3) }))[0].status === 'BOOKED',
  'pay before check-in',
);
await rej(
  store.recordPayment({
    appointmentId: b1.id,
    items: [{ name: 'X', rate: -100, qty: 1 }],
    amount: 10,
    method: 'Cash',
    receivedBy: 'm',
  }),
  'negative rate rejected',
);
await store.setStatus(b1.id, 'CHECKED_IN', 'm');
ok(
  (await store.notificationsFor({ role: 'doctor', userId: 'x', doctorId: doc })).items.length ===
    nBefore + 1,
  'doctor is told the patient is waiting',
);
await store.setStatus(b1.id, 'IN_CONSULTATION', 'd');
await store.setStatus(b1.id, 'COMPLETED', 'd');
inv = await store.recordPayment({
  appointmentId: b1.id,
  items: [{ name: 'Scaling & Polishing', rate: 2500, qty: 1 }],
  amount: 3000,
  method: 'bKash',
  receivedBy: 'm',
});
ok(
  inv.total === 3500 &&
    inv.paid === 3500 &&
    inv.status === 'PAID' &&
    inv.billNo === (await store.invoices())[0].billNo,
  'services added to the same bill, paid after the doctor',
);
// --- cancelled after payment => refund review is raised automatically; cancelled/no-show cannot be paid
const b2 = await store.createBooking({
  patient: { name: 'Cx', phone: '01712000002' },
  doctorId: doc,
  branchId: br,
  slotStart: at(wd(4), '11:00'),
});
await store.recordPayment({
  appointmentId: b2.id,
  items: [{ name: 'Consultation', rate: 1000, qty: 1 }],
  amount: 1000,
  method: 'Cash',
  receivedBy: 'm',
});
await store.setStatus(b2.id, 'CANCELLED', 'm');
ok(
  (await store.voidRequests()).some((v) => v.auto && v.status === 'PENDING'),
  'cancel after payment raises refund review',
);
await rej(
  store.recordPayment({
    appointmentId: b2.id,
    items: [{ name: 'x', rate: 10, qty: 1 }],
    amount: 10,
    method: 'Cash',
    receivedBy: 'm',
  }),
  'no payment on cancelled',
);
// --- void: decide once only
const vr = (await store.voidRequests()).find((v) => v.auto);
await store.decideVoid(vr.id, true, 'admin');
await rej(store.decideVoid(vr.id, true, 'admin'), 'second decision rejected');
const refunds = (await store.payments()).filter((p) => p.amount < 0).length;
ok(refunds === 1, 'refund recorded once');
const voided = (await store.invoices()).find((i) => i.status === 'VOID');
await rej(
  store.requestVoid({ invoiceId: voided.id, reason: 'again', by: 'm' }),
  'void of voided bill',
);
await rej(store.requestVoid({ invoiceId: 'nope', reason: 'x', by: 'm' }), 'void of unknown bill');
// --- walk-in is one atomic step
const nAppt = (await store.appointments()).length,
  nPts = (await store.searchPatients({ limit: 1 })).total;
await rej(
  store.walkIn({
    patient: { name: 'Orphan', phone: '01712000003' },
    doctorId: doc,
    branchId: br,
    slotStart: at(wd(3), '12:00'),
    items: [{ name: 'Consultation', rate: 1000, qty: 1 }],
    amount: 5000,
    receivedBy: 'm',
  }),
  'overpay',
);
ok(
  (await store.appointments()).length === nAppt &&
    (await store.searchPatients({ limit: 1 })).total === nPts,
  'failed walk-in leaves no booking and no patient',
);
const w1 = await store.walkIn({
  patient: { name: 'Walker', phone: '01712000003' },
  doctorId: doc,
  branchId: br,
  slotStart: at(wd(3), '12:00'),
  items: [{ name: 'Consultation', rate: 1000, qty: 1 }],
  receivedBy: 'm',
});
ok(w1.a.status === 'CHECKED_IN' && w1.inv.status === 'PAID', 'walk-in: booked, paid, checked in');
const w2 = await store.walkIn({
  patient: { name: 'Walker Two', phone: '01712000004' },
  doctorId: doc,
  branchId: br,
  slotStart: at(wd(3), '12:30'),
  receivedBy: 'm',
});
ok(w2.a.status === 'CHECKED_IN' && w2.inv === null, 'walk-in without payment (pay later)');
// --- closing totals are recomputed, not trusted
const today = day(0);
const cl = await store.saveClosing({
  branchId: br,
  date: today,
  opening: 0,
  cashReceived: 999999,
  cashRefunds: 0,
  actual: 0,
  remarks: 'test',
  by: 'm',
});
const pvx = await store.closingPreview({ branchId: br, date: today });
ok(cl.cashReceived !== 999999 && cl.cashReceived === pvx.cashReceived, 'closing recomputed');
await rej(
  store.saveClosing({ branchId: br, date: day(5), opening: 0, actual: 0, by: 'm' }),
  'future closing',
);
// --- appointments by date, patient search paging
ok(
  (await store.appointments({ date: wd(3) })).every((a) => a.slotStart.startsWith(wd(3))) &&
    (await store.appointments({ date: wd(3), q: 'walker' })).length === 2,
  'date and text filter',
);
for (let i = 0; i < 30; i++)
  await mk('0171300' + String(1000 + i), 'Bulk Person ' + String(i).padStart(2, '0'));
const pg2 = await store.searchPatients({ q: 'bulk', limit: 10, offset: 10 });
ok(pg2.rows.length === 10 && pg2.total === 30, 'paged search');
ok(
  (await store.searchPatients({ q: '01713001005' })).rows[0].phone === '01713001005',
  'exact phone ranks first',
);
ok(
  (await store.searchPatients({ q: '', limit: 5 })).rows.length === 5,
  'empty query is still capped',
);
const sums = await store.patientSummaries([acc.profileId]);
ok(sums[acc.profileId].visits === 1 && sums[acc.profileId].lastVisit === wd(3), 'summaries');
const full = await store.patientFull(acc.profileId);
ok(
  full.appointments.length === 1 && full.invoices.length === 1 && full.payments.length === 2,
  'patient 360',
);
const is = await store.invoiceSearch({ q: 'nadia' });
ok(is.rows.length === 1 && is.sum.paid === 3500, 'invoice search by patient name');
ok(
  (await store.invoiceSearch({ q: String(full.invoices[0].billNo) })).rows.length >= 1,
  'invoice search by bill no',
);
ok(
  (await store.bookingContext({ accountId: acc.accountId, patientId: acc.profileId }))
    .isReturning &&
    (await store.bookingContext({ accountId: acc.accountId, patientId: acc.profileId })).visits
      .count === 1,
  'returning patient sees visit history',
);
ok(
  (await store.searchMedicines('para', 5)).length > 0 &&
    (await store.searchMedicines('', 8)).length === 8,
  'medicine search',
);
// --- lab files: stored, doctor can open, patient only after review
const lab = await store.createLabOrder({
  patientId: acc.profileId,
  doctorId: doc,
  appointmentId: b1.id,
  test: 'OPG X-ray',
});
await rej(
  store.advanceLab(lab.id, {
    report: { name: 'x.exe', type: 'application/x-msdownload', data: 'AAAA' },
  }),
  'bad file type',
);
await store.advanceLab(lab.id, {
  report: { name: 'opg.png', type: 'image/png', size: 4, data: 'data:image/png;base64,AAAA' },
});
ok((await store.labFile({ orderId: lab.id, version: 1 })).name === 'opg.png', 'lab file stored');
await rej(
  store.portalLabFile({
    accountId: acc.accountId,
    patientId: acc.profileId,
    orderId: lab.id,
    version: 1,
  }),
  'patient cannot open before review',
);
await store.advanceLab(lab.id, {
  status: 'REVIEWED',
  review: { by: 'Dr', comments: 'Looks fine', at: new Date().toISOString() },
});
ok(
  (
    await store.portalLabFile({
      accountId: acc.accountId,
      patientId: acc.profileId,
      orderId: lab.id,
      version: 1,
    })
  ).type === 'image/png',
  'patient opens after review',
);
ok(
  (await store.portal({ accountId: acc.accountId, patientId: acc.profileId })).labReports[0].review
    .comments === 'Looks fine',
  'doctor review comment visible to patient',
);
// --- legacy link keeps a second REF.NO
const keep = await store.registerPatient({ name: 'Has Ref', legacyRefNo: 'A-1', actor: 't' });
const imp = await store.importLegacy({
  rows: [{ refNo: 'B-9', name: 'X', decision: 'link', targetId: keep.id }],
  actor: 't',
});
ok(
  imp.linked === 1 && (await store.searchPatients({ q: 'B-9' })).rows[0]?.id === keep.id,
  'second REF.NO kept and searchable',
);
// --- prescriptions: times per day is optional
const rx = await store.savePrescription({
  appointmentId: b1.id,
  patientId: acc.profileId,
  doctorId: doc,
  diagnosis: 'x',
  items: [{ drug: 'Paracetamol 500 mg', dose: '1 tab', duration: '3 days' }],
  finalize: true,
});
ok(rx.finalizedAt, 'prescription without times/day');
// --- family bookings: one slot for self, the next must be for a family member, max two; separate patient with a reference to the booker
const fam = await store.register({
  name: 'Karim Uddin',
  email: 'karim@example.com',
  phone: '01713000001',
  password: 'password1',
});
await store.updateProfile({
  accountId: fam.accountId,
  patientId: fam.profileId,
  patch: { age: '40Y', sex: 'Male', allergy: 'None' },
});
const self1 = await store.createBooking({
  patient: { id: fam.profileId },
  accountId: fam.accountId,
  doctorId: doc,
  branchId: br,
  slotStart: at(wd(6), '11:00'),
  contactPhone: '01713000001',
});
ok(self1.status === 'BOOKED', 'self booking works');
await rej(
  store.createBooking({
    patient: { id: fam.profileId },
    accountId: fam.accountId,
    doctorId: doc,
    branchId: br,
    slotStart: at(wd(6), '11:30'),
    contactPhone: '01713000001',
  }),
  'second booking for self is refused',
);
await rej(
  store.addFamilyMember({ accountId: fam.accountId, name: '', relation: 'Father' }),
  'family member needs a name',
);
await rej(
  store.addFamilyMember({ accountId: fam.accountId, name: 'Karim Uddin', relation: 'Father' }),
  'cannot reuse own name',
);
await rej(
  store.addFamilyMember({ accountId: fam.accountId, name: 'Abdul Uddin' }),
  'relation required',
);
const dad = await store.addFamilyMember({
  accountId: fam.accountId,
  name: 'Abdul Uddin',
  relation: 'Father',
  age: '70Y',
  sex: 'Male',
  allergy: 'None',
});
ok(
  dad.id !== fam.profileId &&
    dad.patientId !== (await store.myProfiles(fam.accountId))[0].patientId,
  'family member is a separate patient with own ID',
);
ok(
  dad.phone === '01713000001' &&
    dad.sharedPhone === true &&
    dad.referenceOf === (await store.myProfiles(fam.accountId))[0].patientId &&
    /Karim Uddin/.test(dad.referredBy),
  'booker number copied, reference kept',
);
const bDad = await store.createBooking({
  patient: { id: dad.id },
  accountId: fam.accountId,
  doctorId: doc,
  branchId: br,
  slotStart: at(wd(6), '12:00'),
  contactPhone: '01713000001',
});
ok(
  bDad.patient.id === dad.id && bDad.patient.name === 'Abdul Uddin',
  'booked under the family member, not the booker',
);
const mum = await store.addFamilyMember({
  accountId: fam.accountId,
  name: 'Rahima Begum',
  relation: 'Mother',
  age: '65Y',
  sex: 'Female',
  allergy: 'None',
  phone: '01713999888',
});
ok(mum.phone === '01713999888' && !mum.sharedPhone, 'own number kept when given');
await rej(
  store.createBooking({
    patient: { id: mum.id },
    accountId: fam.accountId,
    doctorId: doc,
    branchId: br,
    slotStart: at(wd(6), '12:30'),
    contactPhone: '01713999888',
  }),
  'max two upcoming bookings',
);
await rej(
  store.registerPatient({ name: 'Someone', phone: '01713000001', actor: 't' }),
  'number belongs to the booker, not duplicated',
);
console.log(`pass ${pass} fail ${fail}`);
