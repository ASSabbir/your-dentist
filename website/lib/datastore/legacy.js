import { base, delay, iso, load, save, uid } from './core.js';
import { normPhone, phoneOk } from './helpers.js';

Object.assign(base, {
  // ---- legacy patient migration (MIG-01..06): never auto-merge, humans decide ----
  async importLegacy({ rows, actor }) {
    await delay();
    const pts = load('patients');
    const meta = load('meta');
    const out = { created: 0, linked: 0, skipped: 0, failed: [] };
    for (const r of rows) {
      const ref = String(r.refNo || '').trim();
      if (r.decision === 'skip') {
        out.skipped++;
        continue;
      }
      if (!ref || !String(r.name || '').trim()) {
        out.failed.push({ refNo: ref, msg: 'Missing REF.NO or name' });
        continue;
      }
      if (pts.some((p) => p.legacyRefNo === ref)) {
        out.failed.push({ refNo: ref, msg: 'REF.NO already exists' });
        continue;
      }
      if (r.decision === 'link') {
        const t = pts.find((p) => p.id === r.targetId);
        if (!t) {
          out.failed.push({ refNo: ref, msg: 'Link target not found' });
          continue;
        }
        if (t.legacyRefNo && t.legacyRefNo !== ref)
          t.extraRefs = [...new Set([...(t.extraRefs || []), ref])];
        else t.legacyRefNo = ref;
        if (r.date && (!t.firstVisitDate || r.date < t.firstVisitDate)) t.firstVisitDate = r.date;
        out.linked++;
        continue;
      }
      meta.patientSeq += 1;
      pts.push({
        id: uid('p'),
        patientId: 'YD-' + String(meta.patientSeq).padStart(6, '0'),
        legacyRefNo: ref,
        name: r.name.trim(),
        age: r.age || '',
        address: r.address || '',
        firstVisitDate: r.date || null,
        phone: null,
        legacy: true,
        createdAt: iso(new Date()),
      });
      out.created++;
    }
    save('patients', pts);
    save('meta', meta);
    base._audit(
      actor,
      `legacy import: ${out.created} new, ${out.linked} linked, ${out.skipped} skipped`,
      'patients',
      'legacy',
    );
    return out;
  },
  async legacyPatients(q = '') {
    await delay();
    const s = q.trim().toLowerCase();
    return load('patients').filter(
      (p) =>
        p.legacy &&
        !p.phone &&
        !p.mergedInto &&
        (!s ||
          [p.name, p.legacyRefNo, p.patientId].some((x) =>
            String(x || '')
              .toLowerCase()
              .includes(s),
          )),
    );
  },
  async verifyLegacy({ patientId, phone, actor }) {
    await delay();
    if (!phoneOk(phone)) throw new Error('Enter a valid mobile number.');
    const ph = normPhone(phone);
    const pts = load('patients');
    const other = pts.find((p) => p.phone === ph && p.id !== patientId && !p.mergedInto);
    if (other)
      throw new Error(
        `This number already belongs to ${other.name} (${other.patientId}). If they are the same person, use Link instead.`,
      );
    const p = pts.find((x) => x.id === patientId);
    p.phone = ph;
    p.legacyVerifiedAt = iso(new Date());
    save('patients', pts);
    base._audit(actor, 'verify legacy phone', 'patient', patientId);
    return p;
  },
  async linkLegacy({ legacyId, intoId, actor }) {
    await delay();
    if (legacyId === intoId) throw new Error('Choose a different patient.');
    const pts = load('patients');
    const l = pts.find((p) => p.id === legacyId);
    const t = pts.find((p) => p.id === intoId);
    if (!l || !t) throw new Error('Patient not found.');
    if (t.legacyRefNo && l.legacyRefNo && t.legacyRefNo !== l.legacyRefNo)
      t.extraRefs = [...new Set([...(t.extraRefs || []), l.legacyRefNo, ...(l.extraRefs || [])])];
    else t.legacyRefNo = t.legacyRefNo || l.legacyRefNo;
    if (l.firstVisitDate && (!t.firstVisitDate || l.firstVisitDate < t.firstVisitDate))
      t.firstVisitDate = l.firstVisitDate;
    l.mergedInto = t.id;
    l.active = false;
    save('patients', pts);
    ['appointments', 'invoices', 'payments', 'records', 'prescriptions', 'labOrders'].forEach(
      (k) => {
        const all = load(k);
        let ch = false;
        all.forEach((x) => {
          if (x.patientId === legacyId) {
            x.patientId = intoId;
            ch = true;
          }
        });
        if (ch) save(k, all);
      },
    );
    base._audit(actor, `linked legacy ${l.legacyRefNo} into ${t.patientId}`, 'patient', intoId);
    return t;
  },
});
