import { base, delay, iso, load, save, uid } from './core.js';

Object.assign(base, {
  // ---- clinical ----
  async saveRecord(rec) {
    await delay();
    const all = load('records');
    const prev = all.filter((r) => r.appointmentId === rec.appointmentId);
    const last = prev[prev.length - 1];
    if (last && !last.locked) {
      Object.assign(last, rec, { updatedAt: iso(new Date()) });
      save('records', all);
      return last;
    }
    if (last && last.locked && !rec.newVersion)
      throw new Error('Record is locked. Create a new version to correct it.');
    const r = { ...rec, id: uid('rec'), version: prev.length + 1, createdAt: iso(new Date()) };
    all.push(r);
    save('records', all);
    return r;
  },
  async records({ patientId } = {}) {
    await delay();
    return load('records').filter((r) => !patientId || r.patientId === patientId);
  },
  // ---- prescriptions: versioned, locked once finalized ----
  async savePrescription(p) {
    await delay();
    const all = load('prescriptions');
    const prev = all.filter((x) => x.appointmentId === p.appointmentId);
    const last = prev[prev.length - 1];
    if (!p.items?.length) throw new Error('Add at least one medicine.');
    if (p.items.some((i) => !['drug', 'dose', 'duration'].every((k) => String(i[k] || '').trim())))
      throw new Error(
        'Each medicine needs a name, a dose and a duration. (Times per day is optional.)',
      );
    const { finalize, newVersion, ...body } = p;
    const now = finalize ? iso(new Date()) : null;
    if (last && !last.finalizedAt) {
      Object.assign(last, body, { finalizedAt: now });
      save('prescriptions', all);
      return last;
    }
    if (last && last.finalizedAt && !newVersion)
      throw new Error('Prescription is finalized. Create a new version to correct it.');
    const r = {
      ...body,
      id: uid('rx'),
      version: prev.length + 1,
      createdAt: iso(new Date()),
      finalizedAt: now,
    };
    all.push(r);
    save('prescriptions', all);
    base._audit(p.doctorId, 'prescription v' + r.version, 'prescription', r.id);
    return r;
  },
  async prescriptions({ patientId, doctorId } = {}) {
    await delay();
    const pts = load('patients');
    return load('prescriptions')
      .filter(
        (x) => (!patientId || x.patientId === patientId) && (!doctorId || x.doctorId === doctorId),
      )
      .map((x) => ({ ...x, patient: pts.find((p) => p.id === x.patientId) }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
    async doctorPatients({ doctorId, q = '' }) {
    await delay();
    // every patient this doctor has an appointment with, with visit count and last visit; latest first
    const seen = new Map();
    load('appointments')
      .filter(
        (a) =>
          a.doctorId === doctorId && !['CANCELLED', 'RESCHEDULED', 'NO_SHOW'].includes(a.status),
      )
      .forEach((a) => {
        const r = seen.get(a.patientId) || { visits: 0, lastVisit: '' };
        if (a.status === 'COMPLETED') r.visits += 1;
        if (a.slotStart > r.lastVisit) r.lastVisit = a.slotStart;
        seen.set(a.patientId, r);
      });
    const s = q.trim().toLowerCase();
    return load('patients')
      .filter(
        (p) =>
          seen.has(p.id) &&
          !p.mergedInto &&
          (!s ||
            [p.name, p.phone, p.patientId, p.legacyRefNo].some((x) =>
              String(x || '')
                .toLowerCase()
                .includes(s),
            )),
      )
      .map((p) => ({ ...p, ...seen.get(p.id) }))
      .sort((a, b) => b.lastVisit.localeCompare(a.lastVisit));
  },
  async patientHistory({ doctorId, patientId }) {
    await delay();
    if (!load('appointments').some((a) => a.doctorId === doctorId && a.patientId === patientId))
      throw new Error('This patient is not assigned to you.');
    const by = (k) => load(k).filter((x) => x.patientId === patientId);
    return {
      patient: load('patients').find((x) => x.id === patientId),
      appointments: by('appointments').sort((a, b) => b.slotStart.localeCompare(a.slotStart)),
      records: by('records').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      prescriptions: by('prescriptions').sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      labOrders: by('labOrders'),
    };
  },
  async searchMedicines(q = '', limit = 8) {
    await delay(0);
    const s = q.trim().toLowerCase();
    const all = load('medicines').filter((m) => m.active !== false);
    const hit = s
      ? all
          .filter(
            (m) =>
              m.name.toLowerCase().includes(s) ||
              String(m.generic || '')
                .toLowerCase()
                .includes(s),
          )
          .sort(
            (a, b) =>
              (b.name.toLowerCase().startsWith(s) ? 1 : 0) -
                (a.name.toLowerCase().startsWith(s) ? 1 : 0) || a.name.localeCompare(b.name),
          )
      : all.sort((a, b) => a.name.localeCompare(b.name));
    return hit.slice(0, limit);
  },
});
