// Path: lib/datastore/billing.js
import { ACTIVE, cleanItems, wordsBDT } from './rules.js';
import { base, dayKey, delay, iso, load, save, uid } from './core.js';

Object.assign(base, {
  // ---- billing ----
  async recordPayment({
    appointmentId,
    items = [],
    amount = 0,
    discount = 0,
    method,
    trxId,
    account,
    parts,
    remarks,
    receivedBy,
  }) {
    // can be called any time: before the doctor, after, or in parts. `items` creates the bill or ADDS services to the existing one.
    await delay();
    const list = load('appointments');
    const a = list.find((x) => x.id === appointmentId);
    if (!a) throw new Error('Appointment not found');
    if (!ACTIVE.includes(a.status))
      throw new Error('Payment cannot be taken for a cancelled or no-show appointment.');
    // one payment, or several (split between methods / accounts): `parts` = [{ method, amount, trxId, account }]
    const split = (parts?.length ? parts : [{ method, amount, trxId, account }])
      .map((x) => ({ ...x, amount: Number(x.amount || 0) }))
      .filter((x) => x.amount !== 0);
    if (split.some((x) => !Number.isFinite(x.amount) || x.amount < 0))
      throw new Error('Amount must be positive.');
    amount = split.reduce((s, x) => s + x.amount, 0);
    discount = Number(discount || 0);
    if (!Number.isFinite(discount) || discount < 0) throw new Error('Discount cannot be negative.');
    const clean = cleanItems(items);
    // paying nothing is fine when a bill is being created or added to (the whole amount stays as due)
    if (!(amount > 0) && !(discount > 0) && !clean.length)
      throw new Error('Amount must be positive.');
    const inv = load('invoices');
    const pay = load('payments');
    const meta = load('meta');
    let i = inv.find((x) => x.appointmentId === appointmentId && x.status !== 'VOID');
    if (!i) {
      if (!clean.length) throw new Error('Choose at least one service for the bill.');
      i = {
        id: uid('inv'),
        billNo: meta.billNo++,
        appointmentId,
        patientId: a.patientId,
        doctorId: a.doctorId,
        branchId: a.branchId,
        date: iso(new Date()),
        items: [],
        paid: 0,
      };
      inv.push(i);
    }
    i.items.push(...clean);
    i.subtotal = i.items.reduce((s, x) => s + x.amount, 0);
    i.discount = (i.discount || 0) + discount;
    if (i.discount > i.subtotal) throw new Error('Discount cannot be more than the bill total.');
    i.total = i.subtotal - i.discount;
    if (i.paid > i.total)
      throw new Error('This discount would make the bill less than what is already paid.');
    if (amount > i.total - i.paid) throw new Error('Payment exceeds invoice balance.'); // nothing saved yet, so a rejected payment never burns a bill number
    save('meta', meta);
    base._audit(
      receivedBy,
      discount > 0 ? 'payment+discount ' + discount : 'payment',
      'invoice',
      i.id,
    );
    let left = i.total - i.paid; // running due, saved on each payment for the payment sheet
    split.forEach((x) =>
      pay.push({
        id: uid('pay'),
        invoiceId: i.id,
        patientId: a.patientId,
        paidAt: iso(new Date()),
        amount: x.amount,
        dueAfter: (left -= x.amount),
        method: x.method,
        trxId: x.trxId,
        account: x.account,
        purpose: i.items.map((y) => y.name).join(', '),
        remarks,
        receivedBy,
      }),
    );
    if (split.length) save('payments', pay);
    i.paid += amount;
    i.due = i.total - i.paid;
    i.status = i.due === 0 ? 'PAID' : i.paid > 0 ? 'PARTIAL' : 'UNPAID';
    i.words = wordsBDT(i.paid);
    save('invoices', inv);
    if (amount > 0)
      await base._notify(
        'Patient:' + a.patientId,
        `Payment received: ${'৳' + amount.toLocaleString('en-IN')} (Bill ${i.billNo})`,
      );
    return i;
  },
  async walkIn({
    patient,
    doctorId,
    branchId,
    slotStart,
    items = [],
    amount,
    method = 'Cash',
    trxId,
    receivedBy,
  }) {
    // booking + optional payment + check-in as ONE step: if anything fails nothing is left behind
    await delay();
    const clean = cleanItems(items);
    const total = clean.reduce((s, x) => s + x.amount, 0);
    const paid = clean.length ? Number(amount || total) : 0;
    if (clean.length && (!Number.isFinite(paid) || !(paid > 0)))
      throw new Error('Amount must be positive.');
    if (paid > total) throw new Error('Payment exceeds invoice balance.');
    const snap = { patients: load('patients'), meta: load('meta') };
    const a = await base.createBooking({
      patient,
      doctorId,
      branchId,
      slotStart,
      source: 'walk-in',
      createdBy: receivedBy,
    });
    let inv = null;
    try {
      if (paid > 0)
        inv = await base.recordPayment({
          appointmentId: a.id,
          items: clean,
          amount: paid,
          method,
          trxId,
          receivedBy,
        });
      await base.setStatus(a.id, 'CHECKED_IN', receivedBy);
    } catch (e) {
      save(
        'appointments',
        load('appointments').filter((x) => x.id !== a.id),
      );
      if (!patient.id) {
        save('patients', snap.patients);
        save('meta', snap.meta);
      }
      throw e;
    }
    return { a: { ...a, status: 'CHECKED_IN' }, inv };
  },
  async invoices({ patientId } = {}) {
    await delay();
    return load('invoices').filter((i) => !patientId || i.patientId === patientId);
  },
  async payments({ patientId } = {}) {
    await delay();
    return load('payments').filter((p) => !patientId || p.patientId === patientId);
  },
  async invoiceSearch({ q = '', status, branchId, from, to, limit = 20, offset = 0 } = {}) {
    await delay();
    const s = q.trim().toLowerCase();
    const byId = new Map(load('patients').map((p) => [p.id, p]));
    const dd = (i) => dayKey(i.date);
    const rows = load('invoices')
      .filter(
        (i) =>
          (!status || i.status === status) &&
          (!branchId || i.branchId === branchId) &&
          (!from || dd(i) >= from) &&
          (!to || dd(i) <= to),
      )
      .map((i) => ({ ...i, patient: byId.get(i.patientId) }))
      .filter(
        (i) =>
          !s ||
          [
            String(i.billNo),
            i.patient?.name,
            i.patient?.phone,
            i.patient?.patientId,
            i.patient?.legacyRefNo,
          ].some((v) =>
            String(v || '')
              .toLowerCase()
              .includes(s),
          ),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    return {
      rows: rows.slice(offset, offset + limit),
      total: rows.length,
      sum: {
        total: rows.reduce((t, i) => t + (i.status === 'VOID' ? 0 : i.total), 0),
        paid: rows.reduce((t, i) => t + (i.status === 'VOID' ? 0 : i.paid), 0),
        due: rows.reduce((t, i) => t + (i.status === 'VOID' ? 0 : i.due || 0), 0),
      },
    };
  },
  async billingFor(appointmentIds) {
    await delay();
    const set = new Set(appointmentIds);
    const out = {};
    load('invoices').forEach((i) => {
      if (set.has(i.appointmentId) && i.status !== 'VOID') out[i.appointmentId] = i;
    });
    return out;
  },
  async closingPreview({ branchId, date }) {
    await delay();
    const br = Object.fromEntries(load('invoices').map((i) => [i.id, i.branchId]));
    const cash = load('payments').filter(
      (p) => p.method === 'Cash' && br[p.invoiceId] === branchId && dayKey(p.paidAt) === date,
    );
    const all = load('closings');
    const prev = all
      .filter((c) => c.branchId === branchId && c.date < date)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    return {
      cashReceived: cash.filter((p) => p.amount > 0).reduce((s, p) => s + p.amount, 0),
      cashRefunds: -cash.filter((p) => p.amount < 0).reduce((s, p) => s + p.amount, 0),
      opening: prev ? prev.actual : 0,
      done: all.find((c) => c.branchId === branchId && c.date === date) || null,
    };
  },
  async saveClosing(c) {
    await delay();
    const all = load('closings');
    if (all.some((x) => x.branchId === c.branchId && x.date === c.date))
      throw new Error('This day is already closed.');
    if (c.date > dayKey(new Date())) throw new Error('You cannot close a future day.');
    const pv = await base.closingPreview({ branchId: c.branchId, date: c.date });
    const opening = Number(c.opening) >= 0 ? Number(c.opening) : pv.opening;
    const actual = Number(c.actual);
    if (!(actual >= 0)) throw new Error('Enter the cash you counted.'); // totals are recomputed here, never trusted from the screen
    const expected = opening + pv.cashReceived - pv.cashRefunds;
    const difference = actual - expected;
    if (difference !== 0 && !c.remarks?.trim())
      throw new Error('Explain the difference in remarks.');
    const r = {
      ...c,
      opening,
      actual,
      cashReceived: pv.cashReceived,
      cashRefunds: pv.cashRefunds,
      id: uid('cl'),
      expected,
      difference,
      at: iso(new Date()),
    };
    all.push(r);
    save('closings', all);
    base._audit(c.by, 'daily closing', 'branch', c.branchId);
    return r;
  },
  async closings(branchId) {
    await delay();
    return load('closings')
      .filter((c) => !branchId || c.branchId === branchId)
      .sort((a, b) => b.date.localeCompare(a.date));
  },
  // ---- void / refund: manager requests, admin decides, history preserved ----
  async requestVoid({ invoiceId, reason, by }) {
    await delay();
    const v = load('voidRequests');
    if (!reason?.trim()) throw new Error('A reason is required.');
    const i = load('invoices').find((x) => x.id === invoiceId);
    if (!i) throw new Error('Invoice not found.');
    if (i.status === 'VOID') throw new Error('This bill is already cancelled.');
    if (v.some((x) => x.invoiceId === invoiceId && x.status === 'PENDING'))
      throw new Error('A request is already pending.');
    v.push({
      id: uid('vr'),
      invoiceId,
      billNo: i.billNo,
      reason,
      by,
      status: 'PENDING',
      at: iso(new Date()),
    });
    save('voidRequests', v);
    base._audit(by, 'void request', 'invoice', invoiceId);
    await base._notify('Admin', 'Bill cancellation requested');
  },
  async voidRequests() {
    await delay();
    return load('voidRequests');
  },
  async decideVoid(id, approve, by) {
    await delay();
    const v = load('voidRequests');
    const r = v.find((x) => x.id === id);
    if (!r) throw new Error('Request not found.');
    if (r.status !== 'PENDING') throw new Error('This request was already decided.');
    const inv = load('invoices');
    const i = inv.find((x) => x.id === r.invoiceId);
    if (approve && (!i || i.status === 'VOID'))
      throw new Error('This bill is already cancelled or missing.');
    r.status = approve ? 'APPROVED' : 'REJECTED';
    r.decidedBy = by;
    r.decidedAt = iso(new Date());
    save('voidRequests', v);
    if (approve) {
      i.status = 'VOID';
      i.voidReason = r.reason;
      save('invoices', inv);
      const pay = load('payments');
      pay
        .filter((p) => p.invoiceId === i.id && p.amount > 0)
        .forEach((p) =>
          pay.push({
            ...p,
            id: uid('pay'),
            amount: -p.amount,
            paidAt: iso(new Date()),
            remarks: 'Refund event (bill cancelled)',
            receivedBy: by,
          }),
        );
      save('payments', pay);
    }
    base._audit(by, r.status.toLowerCase() + ' void', 'invoice', r.invoiceId);
    return r;
  },
});