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
const day = (n) => {
  const d = new Date(Date.now() + n * 864e5);
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
};
const dow = (s) => new Date(s + 'T12:00:00+06:00').getUTCDay();
let d = 3;
while (dow(day(d)) === 5) d++;
const date = day(d);
let fri = 1;
while (dow(day(fri)) !== 5) fri++;
const docs = await store.doctors('br-bn');
ok(docs.length === 4, 'banani doctors ' + docs.length);
const doc = docs[0].id;
let sl = await store.slots({ doctorId: doc, branchId: 'br-bn', date });
ok(sl.length === 15 && sl.every((s) => s.state === 'AVAILABLE'), '15 open slots, got ' + sl.length);
sl = await store.slots({ doctorId: doc, branchId: 'br-bn', date: day(fri) });
ok(
  sl.every((s) => s.state === 'UNAVAILABLE'),
  'friday closed',
);
// accounts
await rej(
  store.register({
    name: 'Rina',
    email: 'not-an-email',
    phone: '01712345678',
    password: 'secret123',
  }),
  'bad email',
);
const s1 = await store.register({
  name: 'Rina Akter',
  email: 'Rina.T@Example.com',
  phone: '01712345678',
  password: 'secret123',
});
ok(s1.accountId, 'register without OTP');
await rej(
  store.register({
    name: 'Dup',
    email: 'rina.t@example.com',
    phone: '01712340001',
    password: 'secret123',
  }),
  'duplicate email',
);
await rej(store.login({ identifier: '01712345678', password: 'bad' }), 'bad pw');
const s2 = await store.login({ identifier: '01712345678', password: 'secret123' });
ok(s2.accountId === s1.accountId, 'login by mobile');
ok(
  (await store.login({ identifier: 'RINA.t@example.com', password: 'secret123' })).accountId ===
    s1.accountId,
  'login by email',
);
const dep = await store.addDependent({
  accountId: s1.accountId,
  name: 'Child',
  age: '6Y',
  relation: 'child',
});
ok(
  dep.parentPatientId === s1.profileId && dep.patientId !== 'YD-000001',
  'dependent id ' + dep.patientId,
);
const profiles = await store.myProfiles(s1.accountId);
ok(profiles.length === 2, 'profiles');
await store.updateProfile({
  accountId: s1.accountId,
  patientId: s1.profileId,
  patch: { name: 'Rina Akter', age: '34Y', sex: 'Female', allergy: 'None' },
});
await store.updateProfile({
  accountId: s1.accountId,
  patientId: dep.id,
  patch: { name: 'Child', age: '6Y', sex: 'Male', allergy: 'None' },
});
// booking
const slot =
  sl.length &&
  (await store.slots({ doctorId: doc, branchId: 'br-bn', date })).find((s) => s.time === '17:00');
const a = await store.createBooking({
  patient: { id: s1.profileId },
  accountId: s1.accountId,
  doctorId: doc,
  branchId: 'br-bn',
  slotStart: slot.start,
});
ok(a.status === 'BOOKED' && /^YD-BN-\d{6}-001$/.test(a.tokenNo), 'token ' + a.tokenNo);
await rej(
  store.createBooking({
    patient: { id: dep.id },
    accountId: s1.accountId,
    doctorId: doc,
    branchId: 'br-bn',
    slotStart: slot.start,
  }),
  'double booking',
);
ok(
  (await store.slots({ doctorId: doc, branchId: 'br-bn', date })).find((s) => s.time === '17:00')
    .state === 'BOOKED',
  'booked slot shows Booked',
);
const s3 = await store.register({
  name: 'Other',
  email: 'other@example.com',
  phone: '01899999999',
  password: 'secret123',
});
await rej(
  store.createBooking({
    patient: { id: s1.profileId },
    accountId: s3.accountId,
    doctorId: doc,
    branchId: 'br-bn',
    slotStart: slot.start,
  }),
  'IDOR booking for other patient',
);
await rej(store.portal({ accountId: s3.accountId, patientId: s1.profileId }), 'IDOR portal');
// payment
await rej(
  store.recordPayment({
    appointmentId: a.id,
    items: [{ name: 'Extraction', rate: 6000, qty: 1 }],
    amount: 7000,
    method: 'Cash',
    receivedBy: 'm',
  }),
  'overpay',
);
let inv = await store.recordPayment({
  appointmentId: a.id,
  items: [{ name: 'Extraction', rate: 6000, qty: 1 }],
  amount: 2000,
  method: 'Cash',
  receivedBy: 'mgr',
});
ok(
  inv.billNo === 694 && inv.status === 'PARTIAL' && inv.due === 4000,
  'partial invoice ' + JSON.stringify({ b: inv.billNo, s: inv.status, d: inv.due }),
);
ok(
  (await store.appointments())[0].status === 'BOOKED',
  'payment before check-in is allowed and does not change status',
);
inv = await store.recordPayment({
  appointmentId: a.id,
  items: [],
  amount: 4000,
  method: 'bKash',
  trxId: 'X1',
  receivedBy: 'mgr',
});
ok(inv.status === 'PAID' && inv.words === 'SIX THOUSAND TAKA ONLY', 'paid + words: ' + inv.words);
await rej(store.setStatus(a.id, 'COMPLETED'), 'illegal transition');
await store.setStatus(a.id, 'CHECKED_IN');
await store.setStatus(a.id, 'IN_CONSULTATION');
// clinical
const rec = await store.saveRecord({
  appointmentId: a.id,
  patientId: a.patient.id,
  doctorId: doc,
  diagnosis: 'Caries',
  allergy: 'Penicillin',
  locked: false,
});
await store.saveRecord({
  appointmentId: a.id,
  patientId: a.patient.id,
  doctorId: doc,
  diagnosis: 'Caries 2',
  locked: true,
});
const recs = await store.records({ patientId: a.patient.id });
ok(
  recs.length === 1 && recs[0].diagnosis === 'Caries 2' && recs[0].locked,
  'draft updated in place then locked',
);
await rej(
  store.saveRecord({
    appointmentId: a.id,
    patientId: a.patient.id,
    doctorId: doc,
    diagnosis: 'x',
    locked: true,
  }),
  'locked record overwrite',
);
await store.saveRecord({
  appointmentId: a.id,
  patientId: a.patient.id,
  doctorId: doc,
  diagnosis: 'Corrected',
  locked: true,
  newVersion: true,
});
ok((await store.records({ patientId: a.patient.id })).length === 2, 'new version kept');
await rej(
  store.savePrescription({
    appointmentId: a.id,
    patientId: a.patient.id,
    doctorId: doc,
    items: [{ drug: 'X' }],
  }),
  'incomplete rx row',
);
const rx = await store.savePrescription({
  appointmentId: a.id,
  patientId: a.patient.id,
  doctorId: doc,
  diagnosis: 'Caries',
  items: [{ drug: 'Paracetamol', dose: '500', frequency: '1+1+1', duration: '3d' }],
  finalize: true,
});
ok(rx.finalizedAt, 'rx finalized');
await rej(
  store.savePrescription({
    appointmentId: a.id,
    patientId: a.patient.id,
    doctorId: doc,
    items: rx.items,
  }),
  'locked rx overwrite',
);
await store.savePrescription({
  appointmentId: a.id,
  patientId: a.patient.id,
  doctorId: doc,
  items: rx.items,
  newVersion: true,
  finalize: true,
});
const lab = await store.createLabOrder({
  patientId: a.patient.id,
  doctorId: doc,
  appointmentId: a.id,
  test: 'OPG X-ray',
});
await store.setStatus(a.id, 'COMPLETED');
let pt = await store.portal({ accountId: s1.accountId, patientId: s1.profileId });
ok(
  pt.labReports.length === 0 && pt.prescriptions.length === 1 && pt.prescriptions[0].version === 2,
  'portal before review: latest rx only, no lab',
);
await store.advanceLab(lab.id, { status: 'SAMPLE_COLLECTED' });
await store.advanceLab(lab.id, { status: 'IN_PROGRESS' });
await store.advanceLab(lab.id, { report: { name: 'a.pdf', size: 10 } });
pt = await store.portal({ accountId: s1.accountId, patientId: s1.profileId });
ok(pt.labReports.length === 0, 'unreviewed hidden');
await store.advanceLab(lab.id, {
  status: 'REVIEWED',
  review: { by: 'Dr', comments: 'ok', at: new Date().toISOString() },
});
pt = await store.portal({ accountId: s1.accountId, patientId: s1.profileId });
ok(pt.labReports.length === 1, 'reviewed visible');
await store.advanceLab(lab.id, { report: { name: 'b.pdf', size: 10 } });
pt = await store.portal({ accountId: s1.accountId, patientId: s1.profileId });
ok(pt.labReports.length === 0, 'replacement report hides until re-review');
ok(
  Object.keys(pt.records[0].fields).join() === 'diagnosis,treatment_plan',
  'record fields limited',
);
// void
const vi = (await store.invoices())[0];
await rej(store.requestVoid({ invoiceId: vi.id, reason: '', by: 'm' }), 'void needs reason');
await store.requestVoid({ invoiceId: vi.id, reason: 'wrong patient', by: 'mgr' });
const vr = (await store.voidRequests())[0];
await store.decideVoid(vr.id, true, 'admin');
const pays = await store.payments();
ok(
  (await store.invoices())[0].status === 'VOID' &&
    pays.reduce((s, p) => s + p.amount, 0) === 0 &&
    pays.length === 4,
  'void keeps history + refund events, net 0',
);
// cancel/reschedule cutoff, expiry
const slot2 = (await store.slots({ doctorId: doc, branchId: 'br-bn', date })).find(
  (s) => s.time === '18:00',
);
const b = await store.createBooking({
  patient: { id: s1.profileId },
  accountId: s1.accountId,
  doctorId: doc,
  branchId: 'br-bn',
  slotStart: slot2.start,
});
const slot3 = (await store.slots({ doctorId: doc, branchId: 'br-bn', date })).find(
  (s) => s.time === '19:00',
);
const nb = await store.reschedule({
  accountId: s1.accountId,
  appointmentId: b.id,
  slotStart: slot3.start,
});
ok(nb.rescheduledFromId === b.id, 'rescheduled link');
ok(
  (await store.slots({ doctorId: doc, branchId: 'br-bn', date })).find((s) => s.time === '18:00')
    .state === 'AVAILABLE',
  'old slot freed',
);
await store.cancelByPatient({ accountId: s1.accountId, appointmentId: nb.id });
// closing
const pv = await store.closingPreview({
  branchId: 'br-bn',
  date: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }),
});
ok(pv.cashReceived === 2000 && pv.cashRefunds === 2000, 'closing preview ' + JSON.stringify(pv));
await rej(
  store.saveClosing({
    branchId: 'br-bn',
    date: '2026-01-01',
    opening: 0,
    cashReceived: 100,
    cashRefunds: 0,
    actual: 90,
    remarks: '',
    by: 'm',
  }),
  'diff needs remarks',
);
// walk-in w/ legacy
const imp = await store.importLegacy({
  actor: 'admin',
  rows: [
    { refNo: 'A-001', name: 'Abdul Matin', age: '55Y', date: '2002-04-02', decision: 'import' },
    { refNo: 'A-001', name: 'Dup', decision: 'import' },
  ],
});
ok(imp.created === 1 && imp.failed.length === 1, 'legacy import dup refno rejected');
const leg = (await store.legacyPatients())[0];
ok((await store.patients('A-001')).length === 1, 'search by REF.NO');
await rej(
  store.verifyLegacy({ patientId: leg.id, phone: '01712345678', actor: 'm' }),
  'verify with taken phone',
);
const w = await store.createBooking({
  patient: { id: leg.id },
  doctorId: doc,
  branchId: 'br-bn',
  slotStart: (
    await store.slots({
      doctorId: doc,
      branchId: 'br-bn',
      date: day(d + 1 + (dow(day(d + 1)) === 5 ? 1 : 0)),
    })
  ).find((s) => s.time === '10:30').start,
  source: 'walk-in',
});
ok(w.patient.id === leg.id, 'walk-in uses legacy patient, not another');
await store.linkLegacy({ legacyId: leg.id, intoId: s1.profileId, actor: 'm' });
ok(
  (await store.appointments({ patientId: s1.profileId })).some((x) => x.id === w.id),
  'link moves appointments',
);
// holiday
await store.saveException({ date, type: 'holiday', doctorId: '', branchId: '' }, 'admin');
ok(
  (await store.slots({ doctorId: doc, branchId: 'br-bn', date })).every(
    (s) => s.state !== 'AVAILABLE',
  ),
  'holiday closes slots',
);
console.log(`pass ${pass} fail ${fail}`);
