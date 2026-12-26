'use client';
import { useState } from 'react';
import { PrintInvoice } from './PrintInvoice';
import { PrintRecord } from './PrintRecord';
import { PrintRx } from './PrintRx';
import { PrintSheet } from './PrintSheet';

// ---------------------------------------------------------------- the hook every screen uses
export function useDocs() {
  const [d, setD] = useState(null);
  const close = () => setD(null);
  const open = (auto) => (kind, data, patient) =>
    setD({ kind, data, patient, auto, n: Date.now() });
  const k = d?.n;
  const c = { onClose: close, autoPrint: d?.auto, patient: d?.patient };
  const node = !d ? null : d.kind === 'invoice' ? (
    <PrintInvoice key={k} {...c} inv={d.data} />
  ) : d.kind === 'rx' ? (
    <PrintRx key={k} {...c} rx={d.data} />
  ) : d.kind === 'record' ? (
    <PrintRecord key={k} {...c} rec={d.data} />
  ) : (
    <PrintSheet key={k} {...c} />
  );
  return { view: open(false), print: open(true), node };
}
