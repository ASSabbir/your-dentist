import { base, delay, load } from './core.js';
import { newPatient, normPhone, phoneOk } from './helpers.js';

Object.assign(base, {
  async registerPatient({ actor, ...f }) {
    await delay();
    if (!f.name?.trim()) throw new Error('Name is required.');
    let phone = null;
    if (String(f.phone || '').trim()) {
      if (!phoneOk(f.phone)) throw new Error('Enter a valid mobile number.');
      phone = normPhone(f.phone);
      const dup = load('patients').find(
        (p) => p.phone === phone && !p.mergedInto && !p.sharedPhone,
      );
      if (dup) throw new Error(`This number already belongs to ${dup.name} (${dup.patientId}).`);
    }
    const ref = f.legacyRefNo?.trim();
    if (ref && load('patients').some((p) => p.legacyRefNo === ref))
      throw new Error('REF.NO already exists.');
    const p = newPatient({
      name: f.name.trim(),
      phone,
      age: f.age,
      sex: f.sex,
      address: f.address,
      occupation: f.occupation,
      maritalStatus: f.maritalStatus,
      referredBy: f.referredBy,
      ...(ref ? { legacyRefNo: ref } : {}),
      ...(phone ? {} : { legacy: true }),
    });
    base._audit(actor, 'register patient', 'patient', p.id);
    return p;
  },
  // ---- front desk: patient search, daily cash closing ----
  async patients(q = '') {
    await delay();
    const s = q.trim().toLowerCase();
    return load('patients').filter(
      (p) =>
        !p.mergedInto &&
        (!s ||
          [p.name, p.phone, p.patientId, p.legacyRefNo, ...(p.extraRefs || [])].some((x) =>
            String(x || '')
              .toLowerCase()
              .includes(s),
          )),
    );
  },
  // ---- scalable lookups: always paged and capped, never "return everything". Backend: index name/phone/patientId/legacy ref; exact phone or ID is a single key lookup. ----
  async searchPatients({ q = '', limit = 20, offset = 0 } = {}) {
    await delay();
    const s = q.trim().toLowerCase();
    const num = /^[\d\s+-]+$/.test(s);
    const digits = s.replace(/\D/g, '');
    let rows = load('patients').filter((p) => !p.mergedInto);
    if (s) {
      const score = (p) => {
        const name = String(p.name || '').toLowerCase();
        const ph = String(p.phone || '').replace(/\D/g, '');
        const ids = [p.patientId, p.legacyRefNo, ...(p.extraRefs || [])].map((x) =>
          String(x || '').toLowerCase(),
        );
        if (ids.includes(s) || (num && digits.length >= 6 && ph.endsWith(digits))) return 0;
        if (
          name.startsWith(s) ||
          ids.some((x) => x.startsWith(s)) ||
          (num && digits.length >= 3 && ph.includes(digits))
        )
          return 1;
        if (
          name.includes(s) ||
          ids.some((x) => x.includes(s)) ||
          String(p.email || '')
            .toLowerCase()
            .includes(s)
        )
          return 2;
        return 9;
      };
      rows = rows
        .map((p) => [score(p), p])
        .filter(([x]) => x < 9)
        .sort((a, b) => a[0] - b[0] || String(a[1].name).localeCompare(String(b[1].name)))
        .map((x) => x[1]);
    } else
            rows = rows.sort(
        (a, b) =>
          String(b.createdAt || '').localeCompare(String(a.createdAt || '')) ||
          String(b.patientId || '').localeCompare(String(a.patientId || '')),
      );
    return { rows: rows.slice(offset, offset + limit), total: rows.length };
  },
  async patientSummaries(ids) {
    await delay();
    const set = new Set(ids);
    const out = Object.fromEntries(ids.map((id) => [id, { visits: 0, lastVisit: null, due: 0 }]));
    load('appointments').forEach((a) => {
      if (set.has(a.patientId) && a.status === 'COMPLETED') {
        const o = out[a.patientId];
        o.visits++;
        const d = a.slotStart.slice(0, 10);
        if (!o.lastVisit || d > o.lastVisit) o.lastVisit = d;
      }
    });
    load('invoices').forEach((i) => {
      if (set.has(i.patientId) && i.status !== 'VOID') out[i.patientId].due += i.due || 0;
    });
    return out;
  },
  async patientFull(patientId) {
    await delay();
    const p = load('patients').find((x) => x.id === patientId);
    if (!p) throw new Error('Patient not found.');
    const docs = load('doctors'),
      brs = load('branches');
    const dn = (id) => docs.find((d) => d.id === id)?.name || '';
    const by = (k) => load(k).filter((x) => x.patientId === patientId);
    return {
      patient: p,
      appointments: by('appointments')
        .map((a) => ({
          ...a,
          doctorName: dn(a.doctorId),
          branchName: brs.find((b) => b.id === a.branchId)?.name,
        }))
        .sort((a, b) => b.slotStart.localeCompare(a.slotStart)),
      invoices: by('invoices').sort((a, b) => b.date.localeCompare(a.date)),
      payments: by('payments').sort((a, b) => b.paidAt.localeCompare(a.paidAt)),
      records: by('records')
        .map((r) => ({ ...r, doctorName: dn(r.doctorId) }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      prescriptions: by('prescriptions')
        .map((r) => ({ ...r, doctorName: dn(r.doctorId), patient: p }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      labOrders: by('labOrders').map((o) => ({ ...o, doctorName: dn(o.doctorId) })),
      scans: by('scans')
        .map(({ data, ...m }) => m)
        .sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    };
  },
});
