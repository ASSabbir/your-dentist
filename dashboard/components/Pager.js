export function Pager({ page, pageSize, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize)
    return (
      <p className="note" style={{ marginTop: 8 }}>
        {total} result{total === 1 ? '' : 's'}
      </p>
    );
  return (
    <div className="pager">
      <button className="b o" disabled={page === 0} onClick={() => onPage(page - 1)}>
        ← Previous
      </button>
      <span>
        Page {page + 1} of {pages} · {total} results
      </span>
      <button className="b o" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>
        Next →
      </button>
    </div>
  );
}
