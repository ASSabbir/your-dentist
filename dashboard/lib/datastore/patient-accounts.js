import { base, delay, iso, load, save, uid } from './core.js';
import {
  cancelFollowUp,
  hashPw,
  newPatient,
  normPhone,
  own,
  phoneOk,
  profileIds,
} from './helpers.js';
import { sweep } from './rules.js';

const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim());

const normEmail = (e) =>
  String(e || '')
    .trim()
    .toLowerCase();

const DEMO_MAIL = process.env.NEXT_PUBLIC_DEMO_MAIL === 'on';

const SITE_BASE = process.env.NEXT_PUBLIC_SITE_URL || '';

async function sendMail(to, subject, body) {
  const m = load('mailbox');
  m.unshift({ id: uid('ml'), to, subject, body, at: iso(new Date()) });
  save('mailbox', m.slice(0, 50));
} // BACKEND: send a real email here (SMTP / provider)

Object.assign(base, {
  // ---- public contact form and Google sign-in link ----
  async sendMessage({ name, phone, message, website }) {
    await delay();
    if (website) return { ok: true }; // honeypot filled = bot; pretend success
    if (!name?.trim() || !message?.trim()) throw new Error('Enter your name and a message.');
    if (!phoneOk(phone)) throw new Error('Enter a valid mobile number.');
    const all = load('messages');
    const ph = normPhone(phone);
    if (all.some((m) => m.phone === ph && Date.now() - new Date(m.at) < 30000))
      throw new Error('Please wait a moment before sending another message.');
    all.unshift({
      id: uid('msg'),
      name: name.trim(),
      phone: ph,
      message: message.trim().slice(0, 1000),
      at: iso(new Date()),
      handled: false,
    });
    save('messages', all);
    await base._notify('Admin', `New message from ${name.trim()}`);
    return { ok: true };
  },
  async googleLookup({ providerUid }) {
    await delay();
    const a = load('accounts').find((x) => x.providerUid === providerUid);
    return a ? { accountId: a.id, profileId: a.patientId } : null;
  },
  async registerGoogle({ providerUid, email, name, phone }) {
    await delay();
    if (!phoneOk(phone)) throw new Error('Enter a valid mobile number.');
    const ph = normPhone(phone);
    const accs = load('accounts');
    let acc =
      accs.find((a) => a.phone === ph) || accs.find((a) => email && a.email === normEmail(email));
    if (acc) {
      if (acc.providerUid && acc.providerUid !== providerUid)
        throw new Error('This account is linked to a different Google account.');
      acc.providerUid = providerUid;
      acc.email = acc.email || normEmail(email);
    } else {
      const p =
        load('patients').find((x) => x.phone === ph && !x.parentPatientId) ||
        newPatient({ name: name || 'Patient', phone: ph, email: normEmail(email) });
      acc = {
        id: uid('acc'),
        phone: ph,
        passHash: null,
        providerUid,
        email: normEmail(email),
        patientId: p.id,
        failed: 0,
        lockedUntil: null,
        createdAt: iso(new Date()),
      };
      accs.push(acc);
    }
    save('accounts', accs);
    return { accountId: acc.id, profileId: acc.patientId };
  },
  async register({ name, email, phone, password }) {
    await delay();
    if (!name?.trim()) throw new Error('Name is required.');
    if (!emailOk(email)) throw new Error('Enter a valid email address.');
    if (!phoneOk(phone)) throw new Error('Enter a valid mobile number (01XXXXXXXXX).');
    if ((password || '').length < 8) throw new Error('Password must be at least 8 characters.');
    const ph = normPhone(phone),
      em = normEmail(email);
    const accs = load('accounts');
    if (accs.some((a) => a.phone === ph))
      throw new Error('An account with this mobile number already exists. Sign in instead.');
    if (accs.some((a) => a.email === em))
      throw new Error('An account with this email already exists. Sign in instead.');
    const pts = load('patients');
    let p = pts.find((x) => x.phone === ph && !x.parentPatientId && !x.mergedInto);
    if (p) {
      if (!p.email) {
        p.email = em;
        save('patients', pts);
      }
    } else p = newPatient({ name: name.trim(), phone: ph, email: em });
    const acc = {
      id: uid('acc'),
      phone: ph,
      email: em,
      passHash: await hashPw(password),
      patientId: p.id,
      failed: 0,
      lockedUntil: null,
      createdAt: iso(new Date()),
    };
    accs.push(acc);
    save('accounts', accs);
    return {
      accountId: acc.id,
      profileId: p.id,
      existingPatient: !!(
        p.createdAt &&
        p.patientId &&
        load('appointments').some((a) => a.patientId === p.id)
      ),
    };
  },
  async login({ identifier, phone, password }) {
    await delay();
    const id = String(identifier ?? phone ?? '').trim();
    const accs = load('accounts');
    const a = accs.find((x) =>
      id.includes('@') ? x.email === normEmail(id) : x.phone === normPhone(id),
    );
    if (!a) throw new Error('Wrong mobile/email or password.');
    if (a.lockedUntil && new Date(a.lockedUntil) > new Date())
      throw new Error('Too many attempts. Try again in a few minutes or reset your password.');
    const good = a.passHash
      ? a.passHash === (await hashPw(password))
      : a.demo && password === 'Demo@1234';
    if (!good) {
      a.failed += 1;
      if (a.failed >= 5) {
        a.lockedUntil = iso(new Date(Date.now() + 15 * 60000));
        a.failed = 0;
      }
      save('accounts', accs);
      throw new Error('Wrong mobile/email or password.');
    }
    a.failed = 0;
    a.lockedUntil = null;
    a.lastLoginAt = iso(new Date());
    save('accounts', accs);
    return { accountId: a.id, profileId: a.patientId };
  },
  async requestReset({ email }) {
    await delay();
    if (!emailOk(email)) throw new Error('Enter a valid email address.');
    const em = normEmail(email);
    const a = load('accounts').find((x) => x.email === em);
    const out = { ok: true }; // same answer whether or not the email exists
    if (a) {
      const token = uid('rs') + Math.random().toString(36).slice(2, 12);
      const r = load('resets').filter((x) => x.accountId !== a.id);
      r.push({ token, accountId: a.id, expires: iso(new Date(Date.now() + 30 * 60000)) });
      save('resets', r);
      const link = `${SITE_BASE}/forgot-password?token=${token}`;
      await sendMail(
        em,
        'Reset your Your Dentist password',
        `Open this link within 30 minutes to choose a new password:\n${link}\nIf you did not ask for this, ignore this email.`,
      );
      if (DEMO_MAIL) out.demoMail = { to: em, path: `/forgot-password?token=${token}` };
    }
    return out;
  },
  async resetPasswordByToken({ token, password }) {
    await delay();
    if ((password || '').length < 8) throw new Error('Password must be at least 8 characters.');
    const r = load('resets');
    const t = r.find((x) => x.token === token);
    if (!t || new Date(t.expires) < new Date())
      throw new Error('This reset link is invalid or has expired. Request a new one.');
    const accs = load('accounts');
    const a = accs.find((x) => x.id === t.accountId);
    if (!a) throw new Error('Account not found.');
    a.passHash = await hashPw(password);
    a.failed = 0;
    a.lockedUntil = null;
    save('accounts', accs);
    save(
      'resets',
      r.filter((x) => x.token !== token),
    );
  },
  async myProfiles(accountId) {
    await delay();
    const acc = own(accountId, (load('accounts').find((a) => a.id === accountId) || {}).patientId);
    const pts = load('patients');
    return profileIds(acc).map((id) => pts.find((p) => p.id === id));
  },
  // A family member booked by the account holder: a separate patient record (own Patient ID) with a small reference to the booker.
  // If no mobile is given, the booker's number is copied onto the profile and flagged `sharedPhone` so it never blocks that person's own number later.
  async addFamilyMember({
    accountId,
    name,
    relation,
    age,
    sex,
    phone,
    email,
    maritalStatus,
    occupation,
    address,
    allergy,
  }) {
    await delay();
    const acc = own(accountId, (load('accounts').find((a) => a.id === accountId) || {}).patientId);
    if (!String(name || '').trim()) throw new Error("Enter the family member's own name.");
    if (!String(relation || '').trim())
      throw new Error('Choose how this person is related to you (father, mother, wife…).');
    const holder = load('patients').find((p) => p.id === acc.patientId);
    if (
      String(name).trim().toLowerCase() ===
      String(holder?.name || '')
        .trim()
        .toLowerCase()
    )
      throw new Error('Use a different name. This booking is for another person, not for you.');
    const members = load('patients').filter((p) => p.parentPatientId === acc.patientId);
    if (members.length >= 6) throw new Error('You can save up to 6 family members.');
    const own_ = String(phone || '').trim();
    if (own_ && !phoneOk(own_))
      throw new Error('Enter a valid mobile number, or leave it empty to use yours.');
    const mine = own_ ? normPhone(own_) : null;
    const shared = !mine || mine === holder?.phone || mine === acc.phone;
    const ph = shared ? holder?.phone || acc.phone || null : mine;
    const em = String(email || '').trim();
    if (em && !emailOk(em)) throw new Error('Enter a valid email address, or leave it empty.');
    return newPatient({
      name: name.trim(),
      relation: relation.trim(),
      age,
      sex,
      maritalStatus,
      occupation,
      address,
      allergy,
      phone: ph,
      sharedPhone: shared || undefined,
      email: em ? normEmail(em) : undefined,
      parentPatientId: acc.patientId,
      bookedBy: acc.patientId,
      referredBy: `${holder?.name || ''} (${holder?.patientId || ''})`,
      referenceOf: holder?.patientId,
    });
  },
  async addDependent({ accountId, name, age, sex, relation }) {
    await delay();
    const acc = own(accountId, (load('accounts').find((a) => a.id === accountId) || {}).patientId);
    if (!name?.trim()) throw new Error('Name is required.');
    return newPatient({ name: name.trim(), age, sex, relation, parentPatientId: acc.patientId });
  },
  async updateProfile({ accountId, patientId, patch }) {
    await delay();
    own(accountId, patientId);
    if ('name' in patch && !String(patch.name || '').trim()) throw new Error('Name is required.');
    const pts = load('patients');
    const p = pts.find((x) => x.id === patientId);
    ['name', 'age', 'sex', 'maritalStatus', 'occupation', 'address', 'allergy', 'relation'].forEach(
      (k) => {
        if (k in patch) p[k] = typeof patch[k] === 'string' ? patch[k].trim() : patch[k];
      },
    );
    save('patients', pts);
    return p;
  },
  async portal({ accountId, patientId }) {
    await delay();
    own(accountId, patientId);
    const st = load('settings');
    const docs = load('doctors');
    const brs = load('branches');
    const appts = load('appointments');
    if (sweep(appts)) save('appointments', appts);
    const latest = (rows) =>
      rows.filter((r) =>
        rows.every((x) => x.appointmentId !== r.appointmentId || x.version <= r.version),
      );
    const dn = (id) => docs.find((d) => d.id === id)?.name;
    return {
      appointments: appts
        .filter((a) => a.patientId === patientId)
        .map((a) => ({
          ...a,
          doctorName: dn(a.doctorId),
          branchName: brs.find((b) => b.id === a.branchId)?.name,
        }))
        .sort((a, b) => b.slotStart.localeCompare(a.slotStart)),
      invoices: load('invoices').filter((i) => i.patientId === patientId),
      payments: load('payments').filter((p) => p.patientId === patientId),
      prescriptions: latest(
        load('prescriptions').filter((x) => x.patientId === patientId && x.finalizedAt),
      ).map((x) => ({ ...x, doctorName: dn(x.doctorId) })),
      labReports: load('labOrders').filter(
        (o) => o.patientId === patientId && o.status === 'REVIEWED',
      ),
      records: latest(load('records').filter((r) => r.patientId === patientId && r.locked)).map(
        (r) => ({
          id: r.id,
          createdAt: r.createdAt,
          version: r.version,
          doctorName: dn(r.doctorId),
          fields: Object.fromEntries((st.patientRecordFields || []).map((k) => [k, r[k]])),
          consent: r.consent,
        }),
      ),
      notifications: load('notifications').filter((n) => n.to === 'Patient:' + patientId),
    };
  },
  async cancelByPatient({ accountId, appointmentId }) {
    await delay();
    const list = load('appointments');
    const a = list.find((x) => x.id === appointmentId);
    if (!a) throw new Error('Appointment not found.');
    own(accountId, a.patientId);
    if (a.status !== 'BOOKED') throw new Error('This appointment can no longer be cancelled.');
    const h = load('settings').cancelCutoffHours;
    if (new Date(a.slotStart) - Date.now() < h * 3600000)
      throw new Error(
        `Appointments can be cancelled up to ${h} hours before the slot. Please call the clinic.`,
      );
    a.status = 'CANCELLED';
    a.log.push({ at: iso(new Date()), to: 'CANCELLED', by: 'patient' });
    save('appointments', list);
    cancelFollowUp(a, 'patient');
    await base._notify('Manager', `Cancelled by patient: ${a.tokenNo}`);
    return a;
  },
  async reschedule({ accountId, appointmentId, slotStart }) {
    await delay();
    const old = load('appointments').find((x) => x.id === appointmentId);
    if (!old) throw new Error('Appointment not found.');
    own(accountId, old.patientId);
    if (old.status !== 'BOOKED') throw new Error('This appointment can no longer be rescheduled.');
    const h = load('settings').cancelCutoffHours;
    if (new Date(old.slotStart) - Date.now() < h * 3600000)
      throw new Error(
        `Appointments can be changed up to ${h} hours before the slot. Please call the clinic.`,
      );
    const na = await base.createBooking({
      patient: { id: old.patientId },
      doctorId: old.doctorId,
      branchId: old.branchId,
      slotStart,
      source: old.source,
      createdBy: accountId,
      contactPhone: old.contactPhone,
    });
    const list = load('appointments');
    const o = list.find((x) => x.id === old.id);
    const n = list.find((x) => x.id === na.id);
    o.status = 'RESCHEDULED';
    o.replacedBy = n.id;
    o.log.push({ at: iso(new Date()), to: 'RESCHEDULED', by: 'patient' });
    n.rescheduledFromId = o.id;
    {
      const inv = load('invoices');
      let ch = false;
      inv
        .filter((i) => i.appointmentId === o.id)
        .forEach((i) => {
          i.appointmentId = n.id;
          ch = true;
        });
      if (ch) save('invoices', inv);
    }
    save('appointments', list);
    return n;
  },
});
