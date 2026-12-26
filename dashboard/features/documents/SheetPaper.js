// Path: features/documents/SheetPaper.js
import { bdt } from '@/lib/format';
import { D } from './helpers';

// 4. Payment sheet: sage paper, two tables of 30 rows (DATE / AMOUNT / PURPOSE / REMARKS) per page.
// `invoices` (optional) adds what is still due: in the remarks of the latest payment of each bill,
// as its own row when nothing was paid yet, and as a total at the bottom.
export function SheetPaper({ patient: p, payments, invoices = [] }) {
  const PER = 30; // normal rows per column
  const ROW = 7.5; // mm
  const open = invoices.filter((i) => i.status !== 'VOID' && (i.due || 0) > 0);
  // Due left after each payment: the latest payment of a bill shows today's due,
  // earlier ones show what was due at that time.
  const dueOnPayment = {};
  const rows = [...payments];
  invoices
    .filter((i) => i.status !== 'VOID')
    .forEach((i) => {
      const mine = payments
        .filter((x) => x.invoiceId === i.id && x.amount > 0)
        .sort((a, b) => a.paidAt.localeCompare(b.paidAt));
      let later = 0;
      for (let k = mine.length - 1; k >= 0; k--) {
        const x = mine[k];
        dueOnPayment[x.id] = k === mine.length - 1 ? i.due : (x.dueAfter ?? i.due + later);
        later += x.amount;
      }
      if (!mine.length && i.due > 0)
        rows.push({
          id: 'due-' + i.id,
          paidAt: i.date,
          amount: 0,
          purpose: i.items.map((y) => y.name).join(', '),
          due: i.due,
        });
    });
  rows.sort((a, b) => a.paidAt.localeCompare(b.paidAt));
  const total = payments.reduce((s, x) => s + x.amount, 0);
  const totalDue = open.reduce((s, i) => s + i.due, 0);
  // Remarks: the typed note (if any) and the due. The payment method is not printed.
  const note = (x) => {
    const due = x.due ?? dueOnPayment[x.id];
    return [x.remarks, due > 0 ? `Due ${bdt(due)}` : ''].filter(Boolean).join(' · ');
  };
  // Long text wraps onto more lines, so a column holds fewer rows when rows are tall.
  const height = (x) => {
    const lines = Math.max(
      Math.ceil((x.purpose || '').length / 18),
      Math.ceil(note(x).length / 11),
      1,
    );
    return Math.max(ROW, lines * 3.7 + 1);
  };
  const columns = [[]];
  let used = 0;
  rows.forEach((x) => {
    if (used + height(x) > PER * ROW && columns[columns.length - 1].length) {
      columns.push([]);
      used = 0;
    }
    columns[columns.length - 1].push(x);
    used += height(x);
  });
  const pages = [];
  for (let i = 0; i < columns.length; i += 2) pages.push([columns[i], columns[i + 1] || []]);
  const Tbl = ({ rs }) => {
    const filled = rs.reduce((s, x) => s + height(x), 0);
    const blank = Math.max(Math.floor((PER * ROW - filled) / ROW), 0);
    return (
      <table>
        <thead>
          <tr>
            <th>DATE</th>
            <th>AMOUNT</th>
            <th>PURPOSE</th>
            <th>REMARKS</th>
          </tr>
        </thead>
        <tbody>
          {rs.map((x) => (
            <tr key={x.id}>
              <td>{D(x.paidAt)}</td>
              <td>{bdt(x.amount)}</td>
              <td>{x.purpose}</td>
              <td>{note(x)}</td>
            </tr>
          ))}
          {Array.from({ length: blank }, (_, k) => (
            <tr key={'blank' + k}>
              <td />
              <td />
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      </table>
    );
  };
  return (
    <div className="printarea docprint sheetarea">
      {pages.map((pg, k) => (
        <div className="sheetpage fullbleed" key={k}>
          <h3>YOUR DENTIST</h3>
          <span className="pill">PAYMENT SHEET</span>
          <div className="sheetmeta">
            <span>
              Name of Patient : <b>{p?.name}</b>
            </span>
            <span>
              Ref. No. : <b>{p?.legacyRefNo || p?.patientId}</b>
            </span>
          </div>
          <div className="sheetgrid">
            <Tbl rs={pg[0]} />
            <Tbl rs={pg[1]} />
          </div>
          {k === pages.length - 1 && (
            <p className="sheetnet">
              <b>Net paid: {bdt(total)}</b>
              {totalDue > 0 && <b> · Due: {bdt(totalDue)}</b>}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}