export const KINDS = {
  invoice: 'Invoice',
  sheet: 'Payment sheet',
  record: 'Patient file record',
  rx: 'Prescription',
};

export const F = ({ l, children, wide }) => (
  <div style={wide ? { gridColumn: '1 / -1' } : undefined}>
    <label>{l}</label>
    {children}
  </div>
);
