import { bdt } from '@/lib/format';
import { D, TOOTH } from './helpers';

const Tooth = ({ fill = '#1f6fe0' }) => (
  <svg viewBox="0 0 24 21" aria-hidden="true">
    <path d={TOOTH} fill={fill} />
  </svg>
);

// ---------------------------------------------------------------- the papers (pure layout, no data loading)
// 1. Bill invoice: white, ruled table, "PAID" box and stamp.
export function InvoicePaper({ inv, patient, doctor, branch }) {
  const subtotal = inv.subtotal ?? inv.items.reduce((s, x) => s + x.amount, 0);
  const discount = inv.discount || 0;
  const sums = [
    ...(discount > 0
      ? [
          ['SUB-TOTAL', subtotal],
          ['DISCOUNT', -discount],
        ]
      : []),
    ...(inv.due > 0 ? [['DUE', inv.due]] : []),
  ];
  const blanks = Math.max(0, 11 - inv.items.length - sums.length);
  const stamp =
    inv.status === 'PAID'
      ? 'PAID'
      : inv.status === 'VOID'
        ? 'VOID'
        : inv.status === 'PARTIAL'
          ? `PARTLY PAID · DUE ${bdt(inv.due)}`
                    : `UNPAID · DUE ${bdt(inv.due)}`;
  return (
    <div className="paper printarea docprint invpaper">
      <div className="invlogo">
        <Tooth />
        <div className="wm">
          <b>
            YOUR <span>DENTIST</span>
          </b>
          <i>for cure &amp; care</i>
        </div>
      </div>
      <h2 className="invtitle">BILL INVOICE:</h2>
      <table className="invmeta">
        <tbody>
          <tr>
            <th>BILL NO</th>
            <td>: {inv.billNo}</td>
          </tr>
          <tr>
            <th>Date</th>
            <td>: {D(inv.date)}</td>
          </tr>
          <tr>
            <th>Patient Name</th>
            <td>
              : {patient?.name}
              {patient?.patientId && (
                <span style={{ textTransform: 'none' }}> ({patient.patientId})</span>
              )}
            </td>
          </tr>
          {patient?.legacyRefNo && (
            <tr>
              <th>REF NO</th>
              <td>: {patient.legacyRefNo}</td>
            </tr>
          )}
          <tr>
            <th>Attended By</th>
            <td>: {doctor?.name || '—'}</td>
          </tr>
        </tbody>
      </table>
      <div className="invbox">
        <table className="invtable">
          <thead>
            <tr>
              <th>DATE</th>
              <th>Work Description</th>
              <th>Rate</th>
              <th>Quantity</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((x, i) => (
              <tr key={i}>
                <td>{D(inv.date)}</td>
                <td className="desc">{x.name}</td>
                <td>{bdt(x.rate)}</td>
                <td>{x.qty}</td>
                <td>{bdt(x.amount)}</td>
              </tr>
            ))}
            {Array.from({ length: blanks }, (_, i) => (
              <tr key={'b' + i}>
                <td />
                <td />
                <td />
                <td />
                <td />
              </tr>
            ))}
            {sums.map(([l, v]) => (
              <tr key={l} className="sum">
                <td />
                <td />
                <td />
                <td>{l}</td>
                <td style={{ textAlign: 'right' }}>{v < 0 ? '− ' + bdt(-v) : bdt(v)}</td>
              </tr>
            ))}
            <tr className="sum">
              <td />
              <td />
              <td />
              <td>PAID AMOUNT</td>
              <td style={{ textAlign: 'right' }}>{bdt(inv.paid)}</td>
            </tr>
          </tbody>
        </table>
        <p className="invwords">PAID AMOUNT IN WORD : {inv.words}</p>
      </div>
      <div className="invfoot">
        <span className="paidbox">{stamp}</span>
        <div className="invsign">
          For Your Dentist
          <div className="sig" />
          <div className="stamp2">
            <b>YOUR DENTIST</b>
            {branch?.address}
          </div>
        </div>
      </div>
    </div>
  );
}
