// Path: lib/datastore/staff.js
import { base, delay, iso, load, save } from './core.js';
import { hashPw } from './helpers.js';

const checkOtp = (phone, code) => {
  const o = load('otps');
  const r = o.find((x) => x.phone === phone);
  if (!r || new Date(r.expires) < new Date()) throw new Error('Code expired. Request a new one.');
  if (r.attempts >= 5) throw new Error('Too many wrong codes. Request a new one.');
  if (r.code !== String(code).trim()) {
    r.attempts += 1;
    save('otps', o);
    throw new Error('Wrong code.');
  }
  save(
    'otps',
    o.filter((x) => x.phone !== phone),
  );
};

Object.assign(base, {
  // ---- staff auth (DEMO: default password Demo@1234, change forced on first login; backend replaces this) ----
  async staffLogin({ userId, password }) {
    await delay();
    const all = load('users');
    const u = all.find((x) => x.id === userId);
    if (!u || u.active === false) throw new Error('Account not available.');
    // Demo mode: the password shown on the sign-in page always works, even if it was changed or locked.
    const demo = process.env.NEXT_PUBLIC_DEMO_LOGIN === 'on' && password === 'Demo@1234';
    if (!demo && u.lockedUntil && new Date(u.lockedUntil) > new Date())
      throw new Error('Too many attempts. Try again in a few minutes.');
    const good =
      demo || (u.passHash ? u.passHash === (await hashPw(password)) : password === 'Demo@1234');
    if (!good) {
      u.failed = (u.failed || 0) + 1;
      if (u.failed >= 5) {
        u.lockedUntil = iso(new Date(Date.now() + 15 * 60000));
        u.failed = 0;
      }
      save('users', all);
      throw new Error('Wrong password.');
    }
    u.failed = 0;
    u.lockedUntil = null;
    u.lastLoginAt = iso(new Date());
    save('users', all);
    const { passHash, lockedUntil, failed, ...safe } = u;
    return { ...safe, mustChange: !u.passHash || !!u.mustChange };
  },
  async staffSendCode({ userId }) {
    await delay();
    const key = 'staff:' + userId;
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const o = load('otps').filter((x) => x.phone !== key);
    o.push({ phone: key, code, attempts: 0, expires: iso(new Date(Date.now() + 5 * 60000)) });
    save('otps', o);
    return { demoCode: code };
  },
  // DEMO second factor; backend: TOTP or SMS
  async staffVerifyCode({ userId, code }) {
    await delay();
    checkOtp('staff:' + userId, code);
    return true;
  },
  async changeStaffPassword({ userId, current, next }) {
    await delay();
    const all = load('users');
    const u = all.find((x) => x.id === userId);
    const good = u.passHash ? u.passHash === (await hashPw(current)) : current === 'Demo@1234';
    if (!good) throw new Error('Current password is wrong.');
    if ((next || '').length < 8 || next === 'Demo@1234')
      throw new Error(
        'New password must be at least 8 characters and different from the demo password.',
      );
    u.passHash = await hashPw(next);
    u.mustChange = false;
    save('users', all);
    base._audit(u.name, 'password changed', 'user', u.id);
  },
  async resetStaffPassword({ userId, actor }) {
    await delay();
    const all = load('users');
    const u = all.find((x) => x.id === userId);
    if (!u) throw new Error('Choose a user.');
    u.passHash = null;
    u.mustChange = true;
    u.failed = 0;
    u.lockedUntil = null;
    save('users', all);
    base._audit(actor, 'reset password', 'user', userId);
  },
    // A doctor changes their own name and photo (the website and dashboard both show the doctors list).
  async updateDoctorProfile({ userId, doctorId, name, photo }) {
    await delay();
    if (!String(name || '').trim()) throw new Error('Name cannot be empty.');
    if (String(photo || '').length > 600000)
      throw new Error('This photo is too large. Choose a smaller one.');
    const users = load('users');
    const u = users.find((x) => x.id === userId && x.doctorId === doctorId);
    const docs = load('doctors');
    const d = docs.find((x) => x.id === doctorId);
    if (!u || !d) throw new Error('Profile not found.');
    u.name = name.trim();
    d.name = name.trim();
    if (photo !== undefined) d.photo = photo || '';
    save('users', users);
    save('doctors', docs);
    base._audit(u.name, 'profile updated', 'doctor', doctorId);
    const { passHash, lockedUntil, failed, ...safe } = u;
    return { user: safe, doctor: d };
  },
});