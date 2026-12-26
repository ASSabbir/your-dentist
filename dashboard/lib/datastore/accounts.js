import { base, dayKey, delay, load } from './core.js';

// Money views: who owes what, recently finished patients, and the numbers behind the Accounts page.
Object.assign(base, {
  // Patients with an unpaid balance, one row per patient, largest first.
  async dues({ branchId } = {}) {
    await delay();
    const pts = new Map(load('patients').map((p) => [p.id, p]));
    const appts = new Map(load('appointments').map((a) => [a.id, a]));
    const pays = load('payments');
    const by = new Map();
    load('invoices')
      .filter(
        (i) => i.status !== 'VOID' && (i.due || 0) > 0 && (!branchId || i.branchId === branchId),
      )
      .forEach((i) => {
        const patient = pts.get(i.patientId);
        const appointment = appts.get(i.appointmentId);
        const r = by.get(i.patientId) || {
          patient,
          bills: [],
          due: 0,
          oldest: i.date,
          lastPaid: '',
        };
        r.bills.push({ ...i, appointment: appointment && { ...appointment, patient } });
        r.due += i.due;
        if (i.date < r.oldest) r.oldest = i.date;
        pays
          .filter((p) => p.invoiceId === i.id && p.amount > 0)
          .forEach((p) => {
            if (p.paidAt > r.lastPaid) r.lastPaid = p.paidAt;
          });
        by.set(i.patientId, r);
      });
    return [...by.values()].sort((a, b) => b.due - a.due);
  },

  // Patients whose visit is finished, latest first (for the payment sheet's quick list).
  async recentPatients({ branchId, limit = 30 } = {}) {
    await delay();
    const pts = new Map(load('patients').map((p) => [p.id, p]));
    const docs = new Map(load('doctors').map((d) => [d.id, d.name]));
    const inv = load('invoices').filter((i) => i.status !== 'VOID');
    const seen = new Set();
    const out = [];
    load('appointments')
      .filter((a) => a.status === 'COMPLETED' && (!branchId || a.branchId === branchId))
      .sort((a, b) => b.slotStart.localeCompare(a.slotStart))
      .forEach((a) => {
        if (seen.has(a.patientId) || out.length >= limit) return;
        seen.add(a.patientId);
        out.push({
          patient: pts.get(a.patientId),
          lastVisit: a.slotStart,
          doctor: docs.get(a.doctorId) || '',
          due: inv.filter((i) => i.patientId === a.patientId).reduce((s, i) => s + (i.due || 0), 0),
        });
      });
    return out.filter((r) => r.patient);
  },

  // Everything the Accounts page shows, for a date range (YYYY-MM-DD, Dhaka days) and optional branch.
  async accountsSummary({ from, to, branchId } = {}) {
    await delay();
    const inRange = (iso) => (!from || dayKey(iso) >= from) && (!to || dayKey(iso) <= to);
    const brs = new Map(load('branches').map((b) => [b.id, b.name]));
    const docs = new Map(load('doctors').map((d) => [d.id, d.name]));
    const pts = new Map(load('patients').map((p) => [p.id, p]));
    const allInv = load('invoices');
    const invById = new Map(allInv.map((i) => [i.id, i]));
    const inv = allInv.filter(
      (i) => i.status !== 'VOID' && inRange(i.date) && (!branchId || i.branchId === branchId),
    );
    const pay = load('payments').filter((p) => {
      const i = invById.get(p.invoiceId);
      return i && inRange(p.paidAt) && (!branchId || i.branchId === branchId);
    });
    const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
    const group = (rows, key, val) => {
      const m = new Map();
      rows.forEach((r) => m.set(key(r), (m.get(key(r)) || 0) + val(r)));
      return [...m.entries()].map(([l, v]) => ({ l, v })).sort((a, b) => b.v - a.v);
    };
    const received = sum(
      pay.filter((p) => p.amount > 0),
      (p) => p.amount,
    );
    const refunds = -sum(
      pay.filter((p) => p.amount < 0),
      (p) => p.amount,
    );
    const days = new Map();
    pay.forEach((p) => days.set(dayKey(p.paidAt), (days.get(dayKey(p.paidAt)) || 0) + p.amount));
    const series = [...days.entries()].sort().map(([d, v]) => ({ l: d.slice(8), v, d }));
    const items = [];
    inv.forEach((i) => i.items.forEach((x) => items.push({ name: x.name, amount: x.amount })));
    const openInv = allInv.filter(
      (i) => i.status !== 'VOID' && (i.due || 0) > 0 && (!branchId || i.branchId === branchId),
    );
    return {
      kpi: {
        billed: sum(inv, (i) => i.subtotal || 0),
        discounts: sum(inv, (i) => i.discount || 0),
        netBilled: sum(inv, (i) => i.total || 0),
        received,
        refunds,
        collected: received - refunds,
        due: sum(openInv, (i) => i.due || 0),
        bills: inv.length,
        patients: new Set(inv.map((i) => i.patientId)).size,
        avgBill: inv.length ? Math.round(sum(inv, (i) => i.total || 0) / inv.length) : 0,
      },
      byMethod: group(
        pay,
        (p) => p.method || 'Other',
        (p) => p.amount,
      ).filter((x) => x.v !== 0),
      byAccount: group(
        pay.filter((p) => p.account),
        (p) => `${p.method} · ${p.account}`,
        (p) => p.amount,
      ),
      byBranch: group(
        inv,
        (i) => brs.get(i.branchId) || '—',
        (i) => i.total || 0,
      ),
      byDoctor: group(
        inv,
        (i) => docs.get(i.doctorId) || '—',
        (i) => i.total || 0,
      ),
      byService: group(
        items,
        (x) => x.name,
        (x) => x.amount,
      ).slice(0, 8),
      series,
      topDues: openInv
        .map((i) => ({
          billNo: i.billNo,
          patient: pts.get(i.patientId)?.name || '—',
          patientId: pts.get(i.patientId)?.patientId,
          due: i.due,
          date: i.date,
        }))
        .sort((a, b) => b.due - a.due)
        .slice(0, 8),
      recent: pay
        .slice()
        .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
        .slice(0, 12)
        .map((p) => ({
          at: p.paidAt,
          patient: pts.get(p.patientId)?.name || '—',
          method: p.method,
          account: p.account,
          amount: p.amount,
          by: p.receivedBy,
        })),
    };
  },
});