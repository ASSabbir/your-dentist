import { pdfDocs } from '@/lib/pdf';
import { saveBlob } from '@/lib/files';

export const downloadInvoice = (inv, ctx) =>
  saveBlob(pdfDocs.invoice(inv, ctx).blob(), `Invoice-${inv.billNo}.pdf`);
