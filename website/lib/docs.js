import JSZip from 'jszip';
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const page = (t, b) =>
  `<!doctype html><meta charset="utf-8"><title>${esc(t)}</title><body style="font-family:sans-serif;max-width:720px;margin:24px auto"><h2>YOUR DENTIST</h2>${b}</body>`;
const bdt = (n) => 'BDT ' + Number(n).toLocaleString('en-IN');
export async function downloadAll(d, profile) {
  // only the active profile's documents are passed in
  const z = new JSZip();
  d.invoices.forEach((i) =>
    z.file(
      `invoices/bill-${i.billNo}.html`,
      page(
        'Invoice ' + i.billNo,
        `<p>Bill No ${i.billNo} · ${esc(i.status)}</p><ul>${i.items.map((x) => `<li>${esc(x.name)} × ${x.qty} = ${bdt(x.amount)}</li>`).join('')}</ul><p>Total ${bdt(i.total)} · Paid ${bdt(i.paid)} · Due ${bdt(i.due)}</p><p>${esc(i.words)}</p>`,
      ),
    ),
  );
  d.prescriptions.forEach((r) =>
    z.file(
      `prescriptions/rx-v${r.version}-${r.id}.html`,
      page(
        'Prescription',
        `<p>${esc(r.doctorName)}</p><p>Diagnosis: ${esc(r.diagnosis)}</p><table border="1" cellpadding="6"><tr><th>Medicine</th><th>Dose</th><th>Frequency</th><th>Duration</th><th>Instruction</th></tr>${r.items.map((i) => `<tr>${[i.drug, i.dose, i.frequency, i.duration, i.instruction].map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table><p>${esc(r.advice)}</p>`,
      ),
    ),
  );
  d.labReports.forEach((o) =>
    z.file(
      `lab-reports/${o.test.replace(/\W+/g, '-')}-${o.id}.txt`,
      `${o.test}\nReviewed by ${o.review?.by}: ${o.review?.comments || ''}\nFiles: ${(o.reports || []).map((r) => r.name).join(', ')}\n(Demo: report files are not stored in this phase.)`,
    ),
  );
  d.records.forEach((r) =>
    z.file(
      `clinical-records/record-v${r.version}-${r.id}.html`,
      page(
        'Record',
        Object.entries(r.fields)
          .map(([k, v]) => `<p><b>${esc(k)}</b>: ${esc(v)}</p>`)
          .join(''),
      ),
    ),
  );
  z.file(
    'payments/payment-sheet.csv',
    [
      'date,amount,purpose,remarks',
      ...d.payments.map((p) =>
        [p.paidAt.slice(0, 10), p.amount, p.purpose, p.remarks || p.method]
          .map((c) => `"${String(c ?? '').replaceAll('"', '""')}"`)
          .join(','),
      ),
    ].join('\n'),
  );
  const blob = await z.generateAsync({ type: 'blob' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `your-dentist-${profile.patientId}.zip`;
  a.click();
}
