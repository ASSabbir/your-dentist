import { checkBookable, holdsSlot, isClosed, missingFields, NEXT, slotTimes } from './rules.js';
import { base, dayKey, delay, dowD, iso, load, save, uid } from './core.js';
import { cancelFollowUp, normPhone, own, phoneOk, profileIds } from './helpers.js';

Object.assign(base, {
  async slots({ doctorId, branchId, date, graceMin = 0 }) {
    // date 'YYYY-MM-DD'
    await delay();
    const sc = load('schedule');
    const appts = load('appointments');
    const ex = load('exceptions');
    const off = sc.offDays.includes(dowD(date));
    return slotTimes(sc).map((time) => {
      const start = `${date}T${time}:00+06:00`;
      const closed = off || isClosed(ex, date, time, doctorId, branchId);
      const hit = appts.some(
        (a) => a.doctorId === doctorId && a.slotStart === start && holdsSlot(a.status),
      );
      const past = new Date(start) < new Date(Date.now() - graceMin * 60000);
      return { time, start, state: closed || past ? 'UNAVAILABLE' : hit ? 'BOOKED' : 'AVAILABLE' };
    });
  },
  async createBooking({
    patient,
    doctorId,
    branchId,
    slotStart,
    source = 'online',
    createdBy,
    accountId,
    contactPhone,
  }) {
    await delay();
    const appts = load('appointments');
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+06:00$/.test(String(slotStart)))
      throw new Error('Invalid slot.');
    if (new Date(slotStart) < new Date(Date.now() - (source === 'walk-in' ? 30 : 0) * 60000))
      throw new Error('This slot is in the past.');
    checkBookable(doctorId, branchId, slotStart);
    if (
      appts.some((a) => a.doctorId === doctorId && a.slotStart === slotStart && holdsSlot(a.status))
    )
      throw new Error('This slot was just taken. Pick another.');
    const pts = load('patients');
    const meta = load('meta');
    if (!patient.id && !phoneOk(patient.phone))
      throw new Error('A valid mobile number is required.');
    if (accountId && patient.id) own(accountId, patient.id);
    const ph = patient.id ? null : normPhone(patient.phone);
    let p = patient.id
      ? pts.find((x) => x.id === patient.id)
      : pts.find((x) => x.phone === ph && !x.mergedInto && !x.sharedPhone);
    if (patient.id && !p) throw new Error('Patient not found.');
    if (p) {
      if (
        appts.some((a) => a.patientId === p.id && a.slotStart === slotStart && holdsSlot(a.status))
      )
        throw new Error('This patient already has a booking at this time.');
      if (accountId) {
        const acc = load('accounts').find((x) => x.id === accountId);
        const mine = new Set(profileIds(acc));
        const up = appts.filter(
          (a) =>
            mine.has(a.patientId) && a.status === 'BOOKED' && new Date(a.slotStart) > new Date(),
        );
        if (up.length >= 2)
          throw new Error('You can have at most 2 upcoming bookings. Cancel one or attend first.');
                // One booking per person per day: you can book yourself once a day, and each family member once a day.
        const dayOf = slotStart.slice(0, 10);
        if (
          appts.some(
            (a) =>
              a.patientId === p.id && a.slotStart.slice(0, 10) === dayOf && holdsSlot(a.status),
          )
        )
          throw new Error(
            p.id === acc.patientId
              ? 'You already have a booking on this day. You can book for yourself once a day.'
              : `${p.name} already has a booking on this day. Each family member can be booked once a day.`,
          );
      }
    }
    if (accountId) {
      const miss = missingFields(p || {});
      if (miss.length)
        throw new Error('Please complete your details first: ' + miss.join(', ') + '.');
      if (!phoneOk(contactPhone || p.phone)) throw new Error('A valid mobile number is required.');
    }
    if (!p) {
      meta.patientSeq += 1;
      p = {
        id: uid('p'),
        patientId: 'YD-' + String(meta.patientSeq).padStart(6, '0'),
        ...patient,
        phone: ph,
        createdAt: iso(new Date()),
      };
      pts.push(p);
      save('patients', pts);
      save('meta', meta);
    }
    const br = load('branches').find((b) => b.id === branchId);
    const day = dayKey(slotStart).replaceAll('-', '').slice(2);
    const same = appts.filter(
      (a) => a.branchId === branchId && a.slotStart.slice(0, 10) === slotStart.slice(0, 10),
    );
    const seq = Math.max(0, ...same.map((a) => parseInt(String(a.tokenNo).slice(-3), 10) || 0)) + 1;
    const a = {
      id: uid('ap'),
      tokenNo: `YD-${br.code}-${day}-${String(seq).padStart(3, '0')}`,
      qrRef: uid('qr'),
      patientId: p.id,
      doctorId,
      branchId,
      slotStart,
      status: 'BOOKED',
      source,
      contactPhone: contactPhone || p.phone || '',
      createdAt: iso(new Date()),
      createdBy: createdBy || p.id,
      log: [{ at: iso(new Date()), to: 'BOOKED' }],
    };
    appts.push(a);
    save('appointments', appts);
    const dr = load('doctors').find((d) => d.id === doctorId);
    const when = new Date(slotStart).toLocaleString('en-GB', {
      timeZone: 'Asia/Dhaka',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    await base._notify('Manager', `New booking ${a.tokenNo}`);
    await base._notify('Doctor:' + doctorId, `New booking: ${p.name} · ${when}`);
    await base._notify(
      'Patient:' + p.id,
      `Booked: ${a.tokenNo} on ${when}. Payment is taken at the clinic.`,
    );
    return {
      ...a,
      patient: p,
      doctorName: dr?.name,
      branchName: br?.name,
      branchAddress: br?.address,
      branchPhones: br?.phones,
    };
  },
  async appointments({ branchId, doctorId, patientId, status, date, from, to, q } = {}) {
    // date / from / to are Dhaka dates 'YYYY-MM-DD'
    await delay();
    const a = load('appointments');
    const byId = new Map(load('patients').map((p) => [p.id, p]));
    const s = (q || '').trim().toLowerCase();
    const dd = (x) => x.slotStart.slice(0, 10);
    return a
      .filter(
        (x) =>
          (!branchId || x.branchId === branchId) &&
          (!doctorId || x.doctorId === doctorId) &&
          (!patientId || x.patientId === patientId) &&
          (!status || x.status === status) &&
          (!date || dd(x) === date) &&
          (!from || dd(x) >= from) &&
          (!to || dd(x) <= to),
      )
      .map((x) => ({ ...x, patient: byId.get(x.patientId) }))
      .filter(
        (x) =>
          !s ||
          [x.tokenNo, x.patient?.name, x.patient?.phone, x.patient?.patientId].some((v) =>
            String(v || '')
              .toLowerCase()
              .includes(s),
          ),
      )
      .sort((m, n) => m.slotStart.localeCompare(n.slotStart));
  },
  async findByToken(q) {
    const all = await base.appointments();
    const s = q.trim().toLowerCase();
    return all.filter(
      (a) =>
        a.tokenNo.toLowerCase() === s ||
        a.qrRef === q.trim() ||
        (a.patient?.phone?.replace(/\D/g, '').endsWith(s.replace(/\D/g, '')) &&
          s.replace(/\D/g, '').length > 5) ||
        a.patient?.patientId?.toLowerCase() === s,
    );
  },
  async setStatus(id, to, actor = 'system') {
    await delay();
    const list = load('appointments');
    const a = list.find((x) => x.id === id);
    if (!a) throw new Error('Appointment not found');
    if (!NEXT[a.status]?.includes(to)) throw new Error(`Cannot move ${a.status} → ${to}`);
    a.status = to;
    a.log.push({ at: iso(new Date()), to, by: actor });
    if (to === 'CHECKED_IN') a.checkedInAt = iso(new Date());
    save('appointments', list);
    base._audit(actor, 'status ' + to, 'appointment', id);
    if (to === 'CHECKED_IN') {
      const p = load('patients').find((x) => x.id === a.patientId);
      await base._notify('Doctor:' + a.doctorId, `Patient waiting: ${p?.name} (${a.tokenNo})`);
    }
    if (to === 'CANCELLED') cancelFollowUp(a, actor);
    return a;
  },
  async bookingLimits({ accountId }) {
    await delay();
    const acc = load('accounts').find((x) => x.id === accountId);
    if (!acc) throw new Error('Account not found.');
    const ids = profileIds(acc);
    const up = load('appointments').filter(
      (a) =>
        ids.includes(a.patientId) && a.status === 'BOOKED' && new Date(a.slotStart) > new Date(),
    );
    return {
      total: up.length,
      max: 2,
      selfBooked: up.some((a) => a.patientId === acc.patientId),
      selfId: acc.patientId,
      upcoming: up.map((a) => ({
        id: a.id,
        patientId: a.patientId,
        slotStart: a.slotStart,
        tokenNo: a.tokenNo,
      })),
    };
  },
  async bookingContext({ accountId, patientId }) {
    await delay();
    own(accountId, patientId);
    const acc = load('accounts').find((a) => a.id === accountId);
    const p = load('patients').find((x) => x.id === patientId);
    const docs = load('doctors'),
      brs = load('branches');
    const done = load('appointments')
      .filter((a) => a.patientId === patientId && a.status === 'COMPLETED')
      .sort((x, y) => y.slotStart.localeCompare(x.slotStart));
    return {
      profile: p,
      contactPhone: p.phone || acc?.phone || '',
      missing: missingFields(p),
      isReturning: done.length > 0 || !!p.firstVisitDate || !!p.legacyRefNo,
      visits: {
        count: done.length,
        firstVisit:
          p.firstVisitDate || (done.length ? done[done.length - 1].slotStart.slice(0, 10) : null),
        lastVisit: done[0]?.slotStart.slice(0, 10) || null,
        recent: done.slice(0, 5).map((a) => ({
          date: a.slotStart.slice(0, 10),
          token: a.tokenNo,
          doctor: docs.find((d) => d.id === a.doctorId)?.name,
          branch: brs.find((b) => b.id === a.branchId)?.name,
        })),
      },
    };
  },
  // appointment id -> its live bill (for the Paid / Due column)
  async queueInfo(patientIds) {
    await delay();
    const ids = new Set(patientIds);
    const pts = load('patients');
    const recs = load('records');
    const appts = load('appointments');
    const out = {};
    patientIds.forEach((id) => {
      const p = pts.find((x) => x.id === id);
      const r = recs
        .filter((x) => x.patientId === id && x.allergy)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      const pm = recs
        .filter((x) => x.patientId === id && x.pmh)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      const done = appts
        .filter((a) => a.patientId === id && a.status === 'COMPLETED')
        .sort((a, b) => b.slotStart.localeCompare(a.slotStart));
      const al = r?.allergy || p?.allergy || '';
      out[id] = {
        allergy: /^(none|no|nil)$/i.test(al.trim()) ? '' : al,
        pmh: pm?.pmh || '',
        visits: done.length,
        lastVisit: done[0]?.slotStart.slice(0, 10) || null,
        age: p?.age,
        sex: p?.sex,
      };
    });
    return out;
  },
    // Front desk sends a checked-in patient to the doctor. The doctor only sees patients who were sent.
  async sendToDoctor(id, by) {
    await delay();
    const all = load('appointments');
    const a = all.find((x) => x.id === id);
    if (!a) throw new Error('Appointment not found.');
    if (a.status !== 'CHECKED_IN')
      throw new Error('Check the patient in first, then send them to the doctor.');
    if (a.sentToDoctorAt) return a;
    a.sentToDoctorAt = iso(new Date());
    a.sentBy = by;
    save('appointments', all);
    const p = load('patients').find((x) => x.id === a.patientId);
    base._audit(by, 'sent to doctor', 'appointment', id);
    await base._notify('Doctor:' + a.doctorId, `${p?.name || 'A patient'} is on the way to you`);
    return a;
  },
});
