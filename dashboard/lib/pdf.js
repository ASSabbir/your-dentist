// PDF documents built in the browser (invoice, prescription, clinical record, tables) and "everything for one patient" as a ZIP.
import { jsPDF } from 'jspdf';
const NAVY = [6, 50, 58],
  MUTED = [91, 112, 119],
  LINE = [200, 220, 224];
const tk = (n) => 'Tk ' + Number(n || 0).toLocaleString('en-IN');
const D = (d) =>
  new Date(d && d.length === 10 ? d + 'T12:00:00+06:00' : d)
    .toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' })
    .replaceAll('/', '.');
const nonLatin = (s) => /[^\u0000-ÿ]/.test(String(s));
function textPng(text, px, bold, rgb) {
  const c = document.createElement('canvas');
  const f = `${bold ? '600 ' : ''}${px}px system-ui, "Noto Sans Bengali", sans-serif`;
  const cx = c.getContext('2d');
  cx.font = f;
  const w = Math.ceil(cx.measureText(text).width) + 4;
  c.width = w * 2;
  c.height = Math.ceil(px * 1.5) * 2;
  const x = c.getContext('2d');
  x.scale(2, 2);
  x.font = f;
  x.fillStyle = `rgb(${rgb.join(',')})`;
  x.textBaseline = 'top';
  x.fillText(text, 2, 2);
  return { url: c.toDataURL('image/png'), w: c.width / 2, h: c.height / 2 };
}
class Pdf {
  constructor(sub, { landscape = false } = {}) {
    this.d = new jsPDF({ orientation: landscape ? 'l' : 'p', unit: 'mm', format: 'a4' });
    this.W = this.d.internal.pageSize.getWidth();
    this.H = this.d.internal.pageSize.getHeight();
    this.m = 15;
    this.sub = sub;
    this.band();
  }
  band() {
    const { d, W } = this;
    d.setFillColor(...NAVY);
    d.rect(0, 0, W, 20, 'F');
    d.setFont('times', 'bold');
    d.setFontSize(17);
    d.setTextColor(255, 255, 255);
    d.text('YOUR DENTIST', this.m, 13);
    d.setFont('helvetica', 'normal');
    d.setFontSize(9);
    d.setTextColor(190, 227, 234);
    d.text(this.sub, W - this.m, 13, { align: 'right' });
    this.y = 30;
  }
  ensure(h) {
    if (this.y + h > this.H - 16) {
      this.d.addPage();
      this.y = this.m + 4;
    }
  }
  put(text, x, y, { size = 10, bold = false, color = NAVY, align = 'left' } = {}) {
    text = String(text ?? '');
    if (nonLatin(text)) {
      const t = textPng(text, size * 3, bold, color);
      const w = (t.w / 3) * 0.3528,
        h = (t.h / 3) * 0.3528;
      this.d.addImage(t.url, 'PNG', align === 'right' ? x - w : x, y - h * 0.78, w, h);
      return;
    }
    const { d } = this;
    d.setFont('helvetica', bold ? 'bold' : 'normal');
    d.setFontSize(size);
    d.setTextColor(...color);
    d.text(text, x, y, { align });
  }
  h(text) {
    this.ensure(12);
    this.y += 3;
    this.put(text.toUpperCase(), this.m, this.y, { size: 9, bold: true, color: MUTED });
    this.y += 1.5;
    this.d.setDrawColor(...LINE);
    this.d.line(this.m, this.y, this.W - this.m, this.y);
    this.y += 5;
  }
  kv(k, v) {
    this.ensure(7);
    this.put(k.toUpperCase(), this.m, this.y, { size: 8, color: MUTED });
    this.put(v || '—', this.m + 38, this.y, { size: 10.5, bold: true });
    this.y += 6.5;
  }
  para(text, { size = 10, bold = false, color = NAVY } = {}) {
    const t = String(text ?? '');
    if (!t) return;
    if (nonLatin(t)) {
      this.ensure(7);
      this.put(t, this.m, this.y, { size, bold, color });
      this.y += 6;
      return;
    }
    this.d.setFont('helvetica', bold ? 'bold' : 'normal');
    this.d.setFontSize(size);
    const lines = this.d.splitTextToSize(t, this.W - this.m * 2);
    lines.forEach((l) => {
      this.ensure(5.5);
      this.d.setTextColor(...color);
      this.d.text(l, this.m, this.y);
      this.y += 5;
    });
    this.y += 1;
  }
  table(cols, rows, { zebra = true } = {}) {
    const { d } = this;
    const total = cols.reduce((s, c) => s + c.w, 0);
    const scale = (this.W - this.m * 2) / total;
    const cw = cols.map((c) => ({ ...c, w: c.w * scale }));
    const head = () => {
      this.ensure(9);
      d.setFillColor(231, 243, 245);
      d.rect(this.m, this.y - 4.5, this.W - this.m * 2, 7, 'F');
      let x = this.m;
      cw.forEach((c) => {
        this.put(c.h.toUpperCase(), c.right ? x + c.w - 2 : x + 2, this.y, {
          size: 8,
          bold: true,
          color: MUTED,
          align: c.right ? 'right' : 'left',
        });
        x += c.w;
      });
      this.y += 6;
    };
    head();
    rows.forEach((r, ri) => {
      d.setFont('helvetica', 'normal');
      d.setFontSize(9.5);
      const cells = r.map((v, i) => {
        const s = String(v ?? '');
        return nonLatin(s) ? [s] : d.splitTextToSize(s, cw[i].w - 4);
      });
      const h = Math.max(...cells.map((c) => c.length)) * 4.4 + 2.4;
      if (this.y + h > this.H - 16) {
        d.addPage();
        this.y = this.m + 4;
        head();
      }
      if (zebra && ri % 2) {
        d.setFillColor(248, 251, 251);
        d.rect(this.m, this.y - 4, this.W - this.m * 2, h, 'F');
      }
      let x = this.m;
      cells.forEach((c, i) => {
        c.forEach((l, k) =>
          this.put(l, cw[i].right ? x + cw[i].w - 2 : x + 2, this.y + k * 4.4, {
            size: 9.5,
            align: cw[i].right ? 'right' : 'left',
          }),
        );
        x += cw[i].w;
      });
      this.y += h;
    });
    this.y += 3;
  }
  footer(text) {
    const n = this.d.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      this.d.setPage(i);
      this.put(`${text}   Page ${i} of ${n}`, this.W / 2, this.H - 8, {
        size: 8,
        color: MUTED,
        align: 'center',
      });
    }
  }
  blob() {
    return this.d.output('blob');
  }
  save(name) {
    this.d.save(name);
  }
}
const FIELDS = [
  ['c_o', 'Chief complaint'],
  ['hpi', 'History of present illness'],
  ['pmh', 'Past medical history'],
  ['drugs', 'Current drugs'],
  ['allergy', 'Allergy'],
  ['intraoral', 'Intraoral'],
  ['extraoral', 'Extraoral'],
  ['lymph_node', 'Lymph node'],
  ['investigations', 'Investigations'],
  ['diagnosis', 'Diagnosis'],
  ['treatment_plan', 'Treatment plan'],
  ['referrals', 'Referrals'],
];
export const pdfDocs = {
  invoice(inv, { patient, doctor, branch }) {
    const p = new Pdf('BILL INVOICE');
    p.kv('Bill no', String(inv.billNo));
    p.kv('Date', D(inv.date));
    p.kv('Patient', `${patient?.name || ''} (${patient?.patientId || ''})`);
    p.kv('Attended by', doctor?.name);
    p.kv('Branch', branch?.name);
    p.y += 2;
    p.table(
      [
        { h: 'Work description', w: 90 },
        { h: 'Rate', w: 28, right: true },
        { h: 'Qty', w: 16, right: true },
        { h: 'Amount', w: 32, right: true },
      ],
      [...inv.items.map((x) => [x.name, tk(x.rate), x.qty, tk(x.amount)])],
    );
    p.put('TOTAL', p.W - 75, p.y, { size: 10, bold: true });
    p.put(tk(inv.total), p.W - p.m, p.y, { size: 10, bold: true, align: 'right' });
    p.y += 6;
    p.put('PAID', p.W - 75, p.y, { size: 10 });
    p.put(tk(inv.paid), p.W - p.m, p.y, { size: 10, align: 'right' });
    p.y += 6;
    p.put('DUE', p.W - 75, p.y, { size: 10 });
    p.put(tk(inv.due), p.W - p.m, p.y, { size: 10, align: 'right' });
    p.y += 10;
    p.para(`Paid amount in words: ${inv.words || ''}`, { size: 9, color: MUTED });
    p.para(`Status: ${inv.status}${inv.voidReason ? ' (' + inv.voidReason + ')' : ''}`, {
      bold: true,
    });
    p.footer(`Your Dentist · ${branch?.address || ''}`);
    return p;
  },
  prescription(rx, { patient, doctors = [], branches = [] }) {
    const doc = doctors.find((x) => x.id === rx.doctorId);
    const p = new Pdf('PRESCRIPTION');
    p.kv(
      'Patient',
      `${patient?.name || rx.patient?.name || ''} (${patient?.patientId || rx.patient?.patientId || ''})`,
    );
    p.kv(
      'Age / Sex',
      `${patient?.age || rx.patient?.age || '—'} / ${patient?.sex || rx.patient?.sex || '—'}`,
    );
    p.kv('Date', D(rx.finalizedAt || rx.createdAt));
    p.kv('Doctor', [doc?.name, doc?.degrees].filter(Boolean).join(', '));
    if (rx.diagnosis) p.kv('Diagnosis', rx.diagnosis);
    p.h('Rx');
    p.table(
      [
        { h: 'Medicine', w: 62 },
        { h: 'Dose', w: 24 },
        { h: 'Times / day', w: 26 },
        { h: 'Duration', w: 24 },
        { h: 'Instruction', w: 46 },
      ],
      rx.items.map((i) => [i.drug, i.dose, i.frequency, i.duration, i.instruction]),
    );
    if (rx.advice) {
      p.h('Advice');
      p.para(rx.advice);
    }
    if (rx.investigations) {
      p.h('Investigations');
      p.para(rx.investigations);
    }
    if (rx.nextVisit) p.kv('Next visit', D(rx.nextVisit));
    if (!rx.finalizedAt) p.para('DRAFT, not finalized', { bold: true, color: [196, 61, 75] });
    p.y += 8;
    p.para(`${doc?.name || ''}  ·  digital signature  ·  version ${rx.version || 1}`, {
      size: 9,
      color: MUTED,
    });
    p.footer(branches.map((b) => `${b.name}: ${b.phones?.join(', ')}`).join('   |   '));
    return p;
  },
  record(rec, { patient }) {
    const p = new Pdf('CLINICAL RECORD');
    p.kv('Patient', `${patient?.name || ''} (${patient?.patientId || ''})`);
    p.kv('Age / Sex', `${patient?.age || '—'} / ${patient?.sex || '—'}`);
    p.kv('Date', D(rec.createdAt));
    p.kv('Version', `v${rec.version || 1}${rec.locked ? ' (locked)' : ' (draft)'}`);
    if (patient?.legacyRefNo) p.kv('Old REF.NO', patient.legacyRefNo);
    FIELDS.forEach(([k, l]) => {
      if (rec[k]) {
        p.h(l);
        p.para(rec[k]);
      }
    });
    if (rec.consent) {
      p.h('Consent');
      p.para(
        `${rec.consent.signer} (${rec.consent.relation}) agreed to treatment under ${rec.consent.anaesthesia} anaesthesia.`,
      );
    }
    p.footer('Your Dentist · clinical record');
    return p;
  },
  table(title, subtitle, cols, rows, { landscape = true } = {}) {
    const p = new Pdf(title, { landscape });
    if (subtitle) {
      p.put(subtitle, p.m, p.y, { size: 11, bold: true });
      p.y += 8;
    }
    p.table(cols, rows);
    p.footer(`Printed ${new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}`);
    return p;
  },
};
export async function patientZip(full, ctx) {
  // full = store.patientFull(); ctx = { doctors, branches }
  const { default: JSZip } = await import('jszip');
  const z = new JSZip();
  const pt = full.patient;
  const safe = (s) => String(s).replace(/[^\w.-]+/g, '_');
  const dn = (id) => ctx.doctors.find((d) => d.id === id);
  const bn = (id) => ctx.branches.find((b) => b.id === id);
  full.invoices.forEach((i) =>
    z.file(
      `invoices/Invoice-${i.billNo}.pdf`,
      pdfDocs.invoice(i, { patient: pt, doctor: dn(i.doctorId), branch: bn(i.branchId) }).blob(),
    ),
  );
  full.prescriptions
    .filter((r) => r.finalizedAt)
    .forEach((r, k) =>
      z.file(
        `prescriptions/Prescription-${D(r.finalizedAt)}-v${r.version}-${k + 1}.pdf`,
        pdfDocs
          .prescription(r, { patient: pt, doctors: ctx.doctors, branches: ctx.branches })
          .blob(),
      ),
    );
  full.records
    .filter((r) => r.locked)
    .forEach((r, k) =>
      z.file(
        `records/Clinical-record-${D(r.createdAt)}-v${r.version}-${k + 1}.pdf`,
        pdfDocs.record(r, { patient: pt }).blob(),
      ),
    );
  const { store } = await import('./datastore');
  for (const o of full.labOrders)
    for (const r of o.reports || []) {
      if (!r.hasFile) continue;
      try {
        const f = await store.labFile({ orderId: o.id, version: r.version });
        z.file(`lab-reports/${safe(o.test)}-v${r.version}-${safe(r.name)}`, f.data.split(',')[1], {
          base64: true,
        });
      } catch {}
    }
  const rows = [
    ['Date', 'Bill', 'Amount', 'Method', 'Purpose', 'Received by'],
    ...full.payments.map((p) => [
      D(p.paidAt),
      full.invoices.find((i) => i.id === p.invoiceId)?.billNo || '',
      p.amount,
      p.method,
      p.purpose,
      p.receivedBy,
    ]),
  ];
  z.file(
    'payments.csv',
    '﻿' +
      rows
        .map((r) => r.map((c) => `"${String(c ?? '').replaceAll('"', '""')}"`).join(','))
        .join('\n'),
  );
  z.file(
    'README.txt',
    `Documents for ${pt.name} (${pt.patientId})\nCreated ${new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}\nInvoices, finalized prescriptions, locked clinical records, lab report files and a payments list.`,
  );
  return {
    blob: await z.generateAsync({ type: 'blob' }),
    name: `${safe(pt.name)}-${pt.patientId}-documents.zip`,
  };
}
