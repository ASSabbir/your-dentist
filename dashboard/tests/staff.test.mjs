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
};
Object.defineProperty(globalThis, 'window', { value: { localStorage }, configurable: true });
const { store } = await import('../lib/datastore.js');
await store.clearAll();
let p = 0,
  f = 0;
const ok = (c, m) => (c ? p++ : (f++, console.log('FAIL', m)));
const rej = async (x, m) => {
  try {
    await x;
    f++;
    console.log('FAIL reject', m);
  } catch {
    p++;
  }
};
const us = await store.users();
ok(us.length === 6 && !('passHash' in us[0]), 'users list stripped');
await rej(store.staffLogin({ userId: 'u-mgr', password: 'nope' }), 'bad staff pw');
let u = await store.staffLogin({ userId: 'u-mgr', password: 'Demo@1234' });
ok(u.mustChange, 'must change');
await rej(
  store.changeStaffPassword({ userId: 'u-mgr', current: 'Demo@1234', next: 'Demo@1234' }),
  'same demo pw',
);
await store.changeStaffPassword({ userId: 'u-mgr', current: 'Demo@1234', next: 'Better#Pass1' });
u = await store.staffLogin({ userId: 'u-mgr', password: 'Better#Pass1' });
ok(!u.mustChange, 'changed');
await rej(store.staffLogin({ userId: 'u-mgr', password: 'Demo@1234' }), 'old pw dead');
for (let i = 0; i < 5; i++)
  await rej(store.staffLogin({ userId: 'u-lab', password: 'x' }), 'lockout attempts');
await rej(
  store.staffLogin({ userId: 'u-lab', password: 'Demo@1234' }),
  'locked even with right pw',
);
await store.resetStaffPassword({ userId: 'u-mgr', actor: 'admin' });
ok((await store.staffLogin({ userId: 'u-mgr', password: 'Demo@1234' })).mustChange, 'reset');
const pt = await store.registerPatient({ name: 'Walk Patient', phone: '', actor: 'm' });
ok(pt.legacy && !pt.phone, 'phoneless');
const p2 = await store.registerPatient({ name: 'X', phone: '01712340000', actor: 'm' });
await rej(store.registerPatient({ name: 'Y', phone: '01712340000', actor: 'm' }), 'dup phone');
const d = (
  await store.slots({
    doctorId: 'd1',
    branchId: 'br-bn',
    date: (() => {
      let n = 3;
      const g = (k) =>
        new Date(Date.now() + k * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
      while (new Date(g(n) + 'T12:00:00+06:00').getUTCDay() === 5) n++;
      return g(n);
    })(),
  })
).find((s) => s.time === '17:00');
await store.createBooking({
  patient: { id: p2.id },
  doctorId: 'd1',
  branchId: 'br-bn',
  slotStart: d.start,
  source: 'walk-in',
});
const n = await store.notificationsFor({ role: 'manager', userId: 'u-mgr' });
ok(n.unread >= 1, 'manager notified');
await store.markRead('u-mgr');
ok((await store.notificationsFor({ role: 'manager', userId: 'u-mgr' })).unread === 0, 'read mark');
ok(
  (await store.doctorPatients({ doctorId: 'd1' })).length === 1 &&
    (await store.doctorPatients({ doctorId: 'd2' })).length === 0,
  'doctor sees only own patients',
);
await rej(
  store.patientHistory({ doctorId: 'd2', patientId: p2.id }),
  'doctor 2 blocked from history',
);
ok(
  (await store.patientHistory({ doctorId: 'd1', patientId: p2.id })).appointments.length === 1,
  'history',
);
console.log(`pass ${p} fail ${f}`);
{
  const { store: s } = await import('../lib/datastore.js');
  const c = await s.staffSendCode({ userId: 'u-doc' });
  let bad = false;
  try {
    await s.staffVerifyCode({ userId: 'u-doc', code: '000000' });
  } catch {
    bad = true;
  }
  console.log(bad ? 'pass 2fa wrong code rejected' : 'FAIL 2fa wrong');
  console.log(
    (await s.staffVerifyCode({ userId: 'u-doc', code: c.demoCode }))
      ? 'pass 2fa right code'
      : 'FAIL 2fa',
  );
}
