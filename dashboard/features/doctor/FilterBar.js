import { today } from '@/lib/format';

export function FilterBar({ q, setQ, from, setFrom, to, setTo, state, setState, placeholder }) {
  return (
    <div className="card noprint">
      <div className="f">
        <div style={{ gridColumn: 'span 2' }}>
          <label>Search</label>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
        </div>
        <div>
          <label>From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label>To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div>
          <label>State</label>
          <select value={state} onChange={(e) => setState(e.target.value)}>
            <option value="">All</option>
            <option value="locked">Locked (final)</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>
      <div className="actions">
        <button
          className="b o"
          onClick={() => {
            setQ('');
            setFrom('');
            setTo('');
            setState('');
          }}
        >
          Clear
        </button>
        <button
          className="b o"
          onClick={() => {
            setFrom(today());
            setTo(today());
          }}
        >
          Today
        </button>
        <button
          className="b o"
          onClick={() => {
            const d = new Date();
            d.setDate(d.getDate() - 6);
            setFrom(d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }));
            setTo(today());
          }}
        >
          Last 7 days
        </button>
      </div>
    </div>
  );
}
