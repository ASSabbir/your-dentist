export const Badge = ({ s }) => (
  <span className={`badge ${s}`}>{String(s).replaceAll('_', ' ')}</span>
);
