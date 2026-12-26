import { ALL_KEYS, EMPTY, RESET_KEYS } from './defaults.js';
import { base, delay, hasLS, iso, K, load, save, touch, uid } from './core.js';
import { ensureSeeded, resetSeeding } from './seed.js';

Object.assign(base, {
  async notificationsFor({ role, userId, doctorId }) {
    await delay();
    const to = { admin: 'Admin', manager: 'Manager', doctor: 'Doctor', lab: 'Lab' }[role];
    const items = load('notifications')
      .filter(
        (n) => n.to === to || (role === 'doctor' && doctorId && n.to === 'Doctor:' + doctorId),
      )
      .slice(0, 30);
    const last = load('readmarks')[userId] || '';
    return { items, unread: items.filter((n) => n.at > last).length };
  },
  async markRead(userId) {
    await delay(0);
    const m = load('readmarks');
    m[userId] = iso(new Date());
    save('readmarks', m);
  },
  _audit(actor, action, entity, entityId) {
    const a = load('audit');
    a.unshift({ id: uid('au'), actor, action, entity, entityId, at: iso(new Date()) });
    save('audit', a.slice(0, 500));
  },
  async audit() {
    await delay();
    return load('audit');
  },
  async _notify(to, text) {
    const n = load('notifications');
    n.unshift({ id: uid('n'), to, text, at: iso(new Date()) });
    save('notifications', n.slice(0, 100));
  },
  async notifications() {
    await delay();
    return load('notifications');
  },
  async clearAll() {
    await delay();
    RESET_KEYS.forEach((k) => save(k, EMPTY(k)));
  },
  async resetDemo() {
    if (hasLS()) ALL_KEYS.forEach((k) => localStorage.removeItem(K + k));
    touch();
    resetSeeding();
    await ensureSeeded();
  },
  async exportAll() {
    return Object.fromEntries(ALL_KEYS.map((k) => [k, load(k)]));
  },
  async importAll(obj) {
    Object.entries(obj).forEach(([k, v]) => {
      if (ALL_KEYS.includes(k)) save(k, v);
    });
  },
});
