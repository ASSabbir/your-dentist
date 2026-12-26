import { base, dayKey, delay, iso, load, save, uid } from './core.js';
import { cleanItems, wordsBDT } from './rules.js';
import { newPatient, normPhone, phoneOk } from './helpers.js';

Object.assign(base, {
  // ---- old records (front desk): the clinic's paper file, typed in and/or scanned. Everything here is kept as legacy:true. ----
  async oldPatients({ q = '', limit = 20, offset = 0 } = {}) {
    await delay();
    const s = q.trim().toLowerCase();
    const scans = load('scans');
    const cnt = (k, id) => load(k).filter((x) => x.patientId === id && x.legacy).length;
    const rows = load('patients')
      .filter(
        (p) =>
          p.legacyRefNo &&
          !p.mergedInto &&
          (!s ||
            [p.name, p.legacyRefNo, p.phone, p.patientId, ...(p.extraRefs || [])].some((v) =>
              String(v || '')
                .toLowerCase()
                .includes(s),
            )),
      )
      .sort((a, b) =>
        String(a.legacyRefNo).localeCompare(String(b.legacyRefNo), undefined, { numeric: true }),
      );
    return {
      total: rows.length,
      rows: rows.slice(offset, offset + limit).map((p) => ({
        ...p,
        oldDocs:
          cnt('invoices', p.id) +
          cnt('payments', p.id) +
          cnt('records', p.id) +
          cnt('prescriptions', p.id) +
          scans.filter((x) => x.patientId === p.id).length,
      })),
    };
  },
  async saveOldPatient({ id, actor, ...f }) {
    await delay();
    const ref = String(f.legacyRefNo || '').trim();
    const name = String(f.name || '')
      .trim()
      .replace(/\s+/g, ' ');
    if (!ref) throw new Error('REF.NO is required for an old patient.');
    if (!name) throw new Error('Name is required.');
    let phone = null;
    if (String(f.phone || '').trim()) {
      if (!phoneOk(f.phone)) throw new Error('Enter a valid mobile number, or leave it blank.');
      phone = normPhone(f.phone);
    }
    const first = String(f.firstVisitDate || '').trim();
    if (first && !/^\d{4}-\d{2}-\d{2}$/.test(first))
      throw new Error('Enter the date of the first visit.');
    if (first > dayKey(new Date())) throw new Error('The first visit cannot be in the future.');
    const pts = load('patients');
    if (
      pts.some(
        (p) =>
          p.id !== id &&
          !p.mergedInto &&
          (p.legacyRefNo === ref || (p.extraRefs || []).includes(ref)),
      )
    )
      throw new Error('This REF.NO already belongs to another patient.');
    if (
      phone &&
      pts.some((p) => p.id !== id && !p.mergedInto && !p.sharedPhone && p.phone === phone)
    )
      throw new Error(
        'This mobile number already belongs to another patient. If it is the same person, use Old-record patients > Link.',
      );
    const fields = {
      legacyRefNo: ref,
      name,
      age: String(f.age || '').trim(),
      sex: f.sex || '',
      maritalStatus: f.maritalStatus || '',
      occupation: f.occupation || '',
      address: f.address || '',
      referredBy: f.referredBy || '',
      allergy: f.allergy || '',
      firstVisitDate: first || undefined,
      phone,
    };
    if (id) {
      const p = pts.find((x) => x.id === id);
      if (!p) throw new Error('Patient not found.');
      Object.assign(p, fields, { legacy: !phone });
      save('patients', pts);
      base._audit(actor, 'edited old patient ' + ref, 'patient', id);
      return p;
    }
    const p = newPatient({ ...fields, legacy: !phone });
    base._audit(actor, 'added old patient ' + ref, 'patient', p.id);
    return p;
  },
  async addOldDoc({ patientId, kind, date, doctorId, data = {}, scans = [], note = '', actor }) {
    await delay();
    const pt = load('patients').find((x) => x.id === patientId);
    if (!pt) throw new Error('Patient not found.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || '')))
      throw new Error('Enter the date of the visit on the paper.');
    if (date > dayKey(new Date())) throw new Error('An old record cannot be dated in the future.');
    const at = `${date}T12:00:00+06:00`;
    const txt = (v) => String(v || '').trim();
    let docId = null;
    let write = null;
    if (kind === 'invoice') {
      const items = cleanItems((data.items || []).filter((x) => txt(x.name)));
      if (items.length) {
        const subtotal = items.reduce((t, x) => t + x.amount, 0);
        const discount = Number(data.discount || 0);
        const paid = Number(data.paid || 0);
        if (!(discount >= 0) || discount > subtotal)
          throw new Error('Discount cannot be more than the bill.');
        const total = subtotal - discount;
        if (!(paid >= 0) || paid > total)
          throw new Error('Paid amount cannot be more than the bill total.');
        const meta = load('meta');
        let billNo = txt(data.billNo);
        if (!billNo) {
          meta.oldSeq = (meta.oldSeq || 0) + 1;
          billNo = 'OLD-' + meta.oldSeq;
          save('meta', meta);
        } else if (/^\d+$/.test(billNo)) billNo = Number(billNo);
        docId = uid('inv');
        write = () => {
          const all = load('invoices');
          all.push({
            id: docId,
            billNo,
            appointmentId: null,
            patientId,
            doctorId: doctorId || null,
            branchId: load('branches')[0]?.id,
            date: at,
            items,
            subtotal,
            discount,
            total,
            paid,
            due: total - paid,
            status: total - paid <= 0 ? 'PAID' : paid > 0 ? 'PARTIAL' : 'UNPAID',
            words: wordsBDT(paid),
            legacy: true,
            note,
          });
          save('invoices', all);
        };
      }
    } else if (kind === 'sheet') {
      const rows = (data.rows || []).filter(
        (r) => (r.amount !== '' && r.amount != null) || txt(r.purpose),
      );
      if (rows.length) {
        rows.forEach((r) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.date || date)) || !(Number(r.amount) > 0))
            throw new Error('Each payment-sheet row needs a date and an amount above 0.');
        });
        write = () => {
          const all = load('payments');
          rows.forEach((r) =>
            all.push({
              id: uid('pay'),
              invoiceId: null,
              patientId,
              paidAt: `${r.date || date}T12:00:00+06:00`,
              amount: Number(r.amount),
              method: 'Old record',
              trxId: '',
              purpose: txt(r.purpose),
              remarks: txt(r.remarks),
              receivedBy: actor,
              legacy: true,
            }),
          );
          save('payments', all);
        };
        docId = 'sheet';
      }
    } else if (kind === 'record') {
      const F = [
        'c_o',
        'hpi',
        'pmh',
        'drugs',
        'allergy',
        'intraoral',
        'extraoral',
        'lymph_node',
        'investigations',
        'diagnosis',
        'treatment_plan',
        'referrals',
      ];
      if (F.some((k) => txt(data[k]))) {
        docId = uid('rec');
        write = () => {
          const all = load('records');
          all.push({
            id: docId,
            appointmentId: 'old-' + docId,
            patientId,
            doctorId: doctorId || null,
            version: all.filter((r) => r.patientId === patientId).length + 1,
            ...Object.fromEntries(F.map((k) => [k, txt(data[k])])),
            locked: true,
            createdAt: at,
            legacy: true,
            note,
          });
          save('records', all);
        };
      }
    } else if (kind === 'rx') {
      const items = (data.items || [])
        .filter((i) => txt(i.drug))
        .map((i) => ({
          drug: txt(i.drug),
          dose: txt(i.dose),
          frequency: txt(i.frequency),
          duration: txt(i.duration),
          instruction: txt(i.instruction),
        }));
      if (
        items.length ||
        ['complaint', 'diagnosis', 'investigations', 'advice'].some((k) => txt(data[k]))
      ) {
        docId = uid('rx');
        write = () => {
          const all = load('prescriptions');
          all.push({
            id: docId,
            appointmentId: 'old-' + docId,
            patientId,
            doctorId: doctorId || null,
            version: 1,
            complaint: txt(data.complaint),
            diagnosis: txt(data.diagnosis),
            investigations: txt(data.investigations),
            items,
            advice: txt(data.advice),
            nextVisit: txt(data.nextVisit),
            createdAt: at,
            finalizedAt: at,
            legacy: true,
            note,
          });
          save('prescriptions', all);
        };
      }
    } else throw new Error('Unknown document type.');
    if (!write && !scans.length)
      throw new Error('Add the details, or a scanned copy (camera or file).');
    try {
      if (scans.length) {
        const all = load('scans');
        scans.forEach((x) => {
          if (!x.data || String(x.data).length > 2.4e6)
            throw new Error(`“${x.name}” is too large for this demo (about 1.6 MB).`);
          all.push({
            id: uid('scan'),
            patientId,
            kind,
            date,
            docId: write ? docId : null,
            name: x.name || 'scan',
            type: x.type || 'application/octet-stream',
            size: x.size || 0,
            data: x.data,
            note,
            addedBy: actor,
            addedAt: iso(new Date()),
          });
        });
        save('scans', all);
      }
      write && write();
    } catch (e) {
      if (e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || '')))
        throw new Error(
          'The browser storage used by this demo is full. Remove some scans, or wait for the real backend.',
        );
      throw e;
    }
    base._audit(actor, `old record added (${kind}, ${date})`, 'patient', patientId);
    return { docId, scans: scans.length };
  },
  async scanFile({ id }) {
    await delay();
    const x = load('scans').find((s) => s.id === id);
    if (!x) throw new Error('File not found.');
    return { name: x.name, type: x.type, data: x.data };
  },
  async removeOldDoc({ collection, id, actor }) {
    await delay();
    if (!['invoices', 'payments', 'records', 'prescriptions', 'scans'].includes(collection))
      throw new Error('Not allowed.');
    const all = load(collection);
    const x = all.find((r) => r.id === id);
    if (!x) throw new Error('Not found.');
    if (collection !== 'scans' && !x.legacy)
      throw new Error('Only old-record documents can be deleted here.');
    save(
      collection,
      all.filter((r) => r.id !== id),
    );
    if (collection !== 'scans')
      save(
        'scans',
        load('scans').filter((r) => r.docId !== id),
      );
    base._audit(actor, `deleted old ${collection} ${id}`, 'patient', x.patientId);
    return true;
  },
});
