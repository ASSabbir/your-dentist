import { base, delay, iso, load, save, uid } from './core.js';
import { own } from './helpers.js';

Object.assign(base, {
  async patientLabReports(patientId) {
    await delay();
    return load('labOrders').filter((o) => o.patientId === patientId && o.status === 'REVIEWED');
  },
  async createLabOrder(o) {
    await delay();
    const all = load('labOrders');
    const now = new Date();
    const x = {
      ...o,
      id: uid('lab'),
      status: 'ORDERED',
      orderedAt: iso(now),
      dueAt: o.dueAt || iso(new Date(now.getTime() + 48 * 3600e3)),
    };
    all.push(x);
    save('labOrders', all);
    await base._notify('Lab', 'New lab order');
    return x;
  },
  async labOrders() {
    await delay();
    const pts = load('patients');
    return load('labOrders').map((o) => ({ ...o, patient: pts.find((p) => p.id === o.patientId) }));
  },
  async advanceLab(id, patch) {
    await delay();
    const all = load('labOrders');
    const o = all.find((x) => x.id === id);
    if (!o) throw new Error('Lab order not found.');
    const { report, actor, ...rest } = patch;
    if (rest.status === 'SAMPLE_COLLECTED' && o.status === 'ORDERED') {
      o.sampleAt = iso(new Date());
      o.sampleBy = actor;
    }
    if (rest.status === 'IN_PROGRESS' && o.status === 'SAMPLE_COLLECTED') {
      o.startedAt = iso(new Date());
      o.startedBy = actor;
    }
    Object.assign(o, rest);
    if (report) {
      const { data, ...meta } = report;
      const version = (o.reports?.length || 0) + 1;
      if (data) {
        meta.type = meta.type || 'application/octet-stream';
        if (String(data).length > 2.4e6)
          throw new Error(
            'File is too large for demo storage (about 1.7 MB max). The real backend will accept larger files.',
          );
        const files = load('labFiles');
        files[`${o.id}:${version}`] = { name: meta.name, type: meta.type, data };
        save('labFiles', files);
        meta.hasFile = true;
      }
      o.reports = [...(o.reports || []), { ...meta, version }];
      o.report = o.reports[o.reports.length - 1];
      o.status = 'REPORT_UPLOADED';
      o.review = null;
      await base._notify('Doctor:' + o.doctorId, `Lab report uploaded: ${o.test}`);
    }
    if (rest.status === 'REVIEWED')
      await base._notify('Patient:' + o.patientId, `Lab report ready: ${o.test}`);
    save('labOrders', all);
    return o;
  },
  async labFile({ orderId, version }) {
    await delay();
    const f = load('labFiles')[`${orderId}:${version}`];
    if (!f) throw new Error('No file was stored for this report (sample data).');
    return f;
  },
  async portalLabFile({ accountId, patientId, orderId, version }) {
    await delay();
    own(accountId, patientId);
    const o = load('labOrders').find(
      (x) => x.id === orderId && x.patientId === patientId && x.status === 'REVIEWED',
    );
    if (!o) throw new Error('Report not available.');
    const f = load('labFiles')[`${orderId}:${version}`];
    if (!f) throw new Error('No file was stored for this report (sample data).');
    return f;
  },
});
