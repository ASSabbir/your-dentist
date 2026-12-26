import { base, delay, load, save, uid } from './core.js';

Object.assign(base, {
  async branches() {
    await delay();
    return load('branches').filter((b) => b.active);
  },
  async doctors(branchId) {
    await delay();
    return load('doctors').filter((d) => d.active && (!branchId || d.branches.includes(branchId)));
  },
  async services() {
    await delay();
    return load('services');
  },
  async users() {
    await delay();
    return load('users')
      .filter((u) => u.active !== false)
      .map(({ passHash, lockedUntil, failed, ...u }) => u);
  },
  // ---- admin: generic catalogue CRUD (branches, doctors, services, users, labTests, exceptions) ----
  async list(key) {
    await delay();
    return load(key);
  },
  async saveItem(key, item, actor = 'admin') {
    await delay();
    const all = load(key);
    let it;
    if (item.id) {
      const i = all.findIndex((x) => x.id === item.id);
      it = { ...all[i], ...item };
      all[i] = it;
    } else {
      it = {
        active: true,
        ...item,
        id: uid(key.slice(0, 3)),
        ...(key === 'users' ? { mustChange: true } : {}),
      };
      all.push(it);
    }
    save(key, all);
    base._audit(actor, item.id ? 'update' : 'create', key, it.id);
    return it;
  },
  async setActive(key, id, active, actor = 'admin') {
    await delay();
    const all = load(key);
    const it = all.find((x) => x.id === id);
    it.active = active;
    save(key, all);
    base._audit(actor, active ? 'restore' : 'archive', key, id);
    return it;
  },
  async removeException(id, actor) {
    await delay();
    save(
      'exceptions',
      load('exceptions').filter((e) => e.id !== id),
    );
    base._audit(actor, 'delete', 'exceptions', id);
  },
  async saveException(ex, actor) {
    const item = await base.saveItem('exceptions', ex, actor); // warn, never silently drop bookings
    const impacted = load('appointments').filter(
      (a) =>
        ['PENDING_PAYMENT', 'CONFIRMED'].includes(a.status) &&
        a.slotStart.slice(0, 10) === ex.date &&
        (!ex.doctorId || a.doctorId === ex.doctorId) &&
        (!ex.branchId || a.branchId === ex.branchId),
    );
    return { item, impacted };
  },
  async schedule() {
    await delay();
    return load('schedule');
  },
  async saveSchedule(sc, actor) {
    await delay();
    save('schedule', sc);
    base._audit(actor, 'update', 'schedule', 'weekly');
    return sc;
  },
  // ---- patient accounts and portal ----
  async settings() {
    await delay();
    return load('settings');
  },
  async saveSettings(s, actor) {
    await delay();
    if (!(s.cancelCutoffHours >= 0)) throw new Error('Cut-off hours must be 0 or more.');
    save('settings', s);
    base._audit(actor, 'update', 'settings', 'portal');
    return s;
  },
});
