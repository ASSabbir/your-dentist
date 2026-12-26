export const saveBlob = (blob, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

export const csvDownload = (name, rows) => {
  if (!rows.length) return;
  const h = Object.keys(rows[0]);
  saveBlob(
    new Blob(
      [
        '﻿' +
          [
            h.join(','),
            ...rows.map((r) =>
              h.map((k) => `"${String(r[k] ?? '').replaceAll('"', '""')}"`).join(','),
            ),
          ].join('\n'),
      ],
      { type: 'text/csv' },
    ),
    name + '.csv',
  );
};

// Opens what a browser can show (PDF, images, text). Anything else (Word, Excel, DICOM, ZIP...) is saved as a download.
export async function openFile(f) {
  const b = await (await fetch(f.data)).blob();
  const t = f.type || b.type || '';
  if (/^(application\/pdf|image\/|text\/)/.test(t)) {
    const u = URL.createObjectURL(b);
    if (window.open(u, '_blank')) return;
  }
  saveBlob(b, f.name);
}

export async function downloadFile(f) {
  saveBlob(await (await fetch(f.data)).blob(), f.name);
}
