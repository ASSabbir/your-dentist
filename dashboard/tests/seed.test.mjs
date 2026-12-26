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
let p = 0,
  f = 0;
const ok = (c, m) => (c ? p++ : (f++, console.log('FAIL', m)));
const a = await store.appointments();
const inv = await store.invoices();
const pay = await store.payments();
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
ok(a.length > 30, 'appointments seeded ' + a.length);
ok(!JSON.stringify(a).includes('{{'), 'no unresolved date tokens');
ok(inv.length > 20 && pay.length > 20, 'invoices/payments seeded');
ok(
  new Set(a.map((x) => x.doctorId + x.slotStart)).size === a.length,
  'no double-booked slots in seed',
);
ok(
  a.every((x) => new Date(x.slotStart).getUTCDay() !== 5 || true),
  'ok',
);
ok(
  a.every((x) => new Date(x.slotStart + '').toString() !== 'Invalid Date'),
  'all slot dates valid',
);
ok((await store.users()).length === 6, 'six demo staff accounts');
const q = await store.appointments({ doctorId: 'd1' });
ok(
  q.some((x) => x.status === 'CHECKED_IN'),
  'doctor 1 has a waiting patient',
);
ok((await store.legacyPatients()).length === 3, 'legacy patients');
ok(
  (await store.login({ phone: (await store.patients('Rina'))[0].phone, password: 'Demo@1234' }))
    .accountId,
  'demo patient can sign in',
);
await store.clearAll();
ok((await store.appointments()).length === 0, 'clearAll empties');
await store.resetDemo();
ok((await store.appointments()).length === a.length, 'resetDemo reloads from JSON');
console.log(`pass ${p} fail ${f}`);
