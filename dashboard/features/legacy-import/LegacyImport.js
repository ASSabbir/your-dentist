'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';

const dl = (name, text) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = name;
  a.click();
};

const q = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;

function parseCSV(text) {
  const rows = [];
  let row = [],
    cur = '',
    inq = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inq) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else inq = false;
      } else cur += c;
    } else if (c === '"') inq = true;
    else if (c === ',') {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur);
      cur = '';
      rows.push(row);
      row = [];
    } else cur += c;
  }
  if (cur !== '' || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

async function readXlsx(file) {
  const X = await import('xlsx');
  const wb = X.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
}

const pad = (n) => String(n).padStart(2, '0');

function parseDate(v) {
  if (v === '' || v == null) return { blank: true };
  let y, m, d;
  if (v instanceof Date) {
    const t = new Date(v.getTime() + 12 * 36e5);
    y = t.getUTCFullYear();
    m = t.getUTCMonth() + 1;
    d = t.getUTCDate();
  } else if (typeof v === 'number') {
    const t = new Date(Math.round((v - 25569) * 864e5));
    y = t.getUTCFullYear();
    m = t.getUTCMonth() + 1;
    d = t.getUTCDate();
  } else {
    const s = String(v).trim();
    let x = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (x) {
      d = +x[1];
      m = +x[2];
      y = +x[3];
    } else if ((x = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) {
      y = +x[1];
      m = +x[2];
      d = +x[3];
    } else return { bad: true };
  }
  const t = new Date(Date.UTC(y, m - 1, d));
  if (
    t.getUTCFullYear() !== y ||
    t.getUTCMonth() !== m - 1 ||
    t.getUTCDate() !== d ||
    y < 1900 ||
    y > 2100
  )
    return { bad: true };
  return { iso: `${y}-${pad(m)}-${pad(d)}` };
}

function parseAge(v) {
  const s = String(v ?? '').trim();
  if (!s) return { blank: true };
  const m = s.match(/^(\d{1,3})\s*([YyMmDd]?)$/);
  if (!m) return { bad: true };
  const u = (m[2] || 'Y').toUpperCase();
  if (u === 'Y' && +m[1] > 120) return { bad: true };
  return { val: `${+m[1]}${u}` };
}

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const nname = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z\u0980-\u09ff ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function validate(raw, existing) {
  const head = (raw[0] || []).map(norm);
  const ix = {
    ref: head.findIndex((h) => h === 'refno' || h === 'ref'),
    name: head.findIndex((h) => h === 'nameofpatient' || h === 'name'),
    age: head.indexOf('age'),
    date: head.indexOf('date'),
    addr: head.indexOf('address'),
  };
  if (ix.ref < 0 || ix.name < 0)
    throw new Error(
      'Columns not found. The first row must contain REF.NO and NAME OF PATIENT (plus AGE, DATE, ADDRESS).',
    );
  const exRefs = new Set(existing.map((p) => p.legacyRefNo).filter(Boolean));
  const exNames = {};
  existing.forEach((p) => {
    (exNames[nname(p.name)] ||= []).push(p);
  });
  const seenRef = {},
    seenName = {};
  const out = [];
  raw.slice(1).forEach((r, i) => {
    if (r.every((c) => String(c ?? '').trim() === '')) return;
    const line = i + 2;
    const g = (k) => (ix[k] >= 0 ? r[ix[k]] : '');
    const refNo = String(g('ref') ?? '').trim();
    const name = String(g('name') ?? '')
      .trim()
      .replace(/\s+/g, ' ');
    const issues = [];
    let candidates = [];
    if (!refNo) issues.push({ level: 'error', msg: 'REF.NO is blank (malformed row)' });
    if (!name) issues.push({ level: 'error', msg: 'Name is blank (malformed row)' });
    if (refNo && (exRefs.has(refNo) || seenRef[refNo]))
      issues.push({
        level: 'error',
        msg: exRefs.has(refNo)
          ? 'REF.NO already exists in the system'
          : `REF.NO repeated (first at row ${seenRef[refNo]})`,
      });
    if (refNo) seenRef[refNo] ||= line;
    const d = parseDate(g('date'));
    if (d.blank)
      issues.push({ level: 'warn', msg: 'Date is blank; first visit date will be empty' });
    if (d.bad) issues.push({ level: 'error', msg: 'Invalid date (use dd.mm.yyyy)' });
    const a = parseAge(g('age'));
    if (a.bad) issues.push({ level: 'error', msg: 'Invalid age format (use 55Y, 6M or 10D)' });
    const nn = nname(name);
    if (nn) {
      candidates = exNames[nn] || [];
      if (candidates.length || seenName[nn])
        issues.push({
          level: 'warn',
          code: 'dup',
          msg: candidates.length
            ? `Same name as ${candidates.length} existing patient(s)`
            : `Same name as row ${seenName[nn]}`,
        });
      seenName[nn] ||= line;
    }
    const status = issues.some((x) => x.level === 'error')
      ? 'error'
      : issues.length
        ? 'warning'
        : 'ok';
    out.push({
      line,
      refNo,
      name,
      age: a.val || '',
      date: d.iso || null,
      address: String(g('addr') ?? '').trim(),
      issues,
      status,
      dup: issues.some((x) => x.code === 'dup'),
      candidates,
    });
  });
  if (!out.length) throw new Error('The file has no data rows.');
  return out;
}

const BADGE = { ok: 'COMPLETED', warning: 'PARTIAL', error: 'CANCELLED' };

export function LegacyImport({ user }) {
  const { data: existing = [] } = useQuery({
    queryKey: ['pts-all'],
    queryFn: () => store.patients(''),
  });
  const [rows, setRows] = useState(null);
  const [ferr, setFerr] = useState('');
  const [dec, setDec] = useState({});
  const [res, setRes] = useState(null);
  const onFile = async (f) => {
    if (!f) return;
    setRes(null);
    setFerr('');
    setDec({});
    try {
      const raw = /\.xlsx?$/i.test(f.name)
        ? await readXlsx(f)
        : parseCSV((await f.text()).replace(/^\uFEFF/, ''));
      setRows(validate(raw, existing));
    } catch (e) {
      setFerr(e.message);
      setRows(null);
    }
  };
  const ok = (rows || []).filter((r) => r.status !== 'error');
  const need = ok.filter(
    (r) =>
      r.dup && !(dec[r.line]?.action && (dec[r.line].action !== 'link' || dec[r.line].targetId)),
  );
  const errs = (rows || []).filter((r) => r.status === 'error');
  const [m, err] = useAct(
    () =>
      store.importLegacy({
        actor: user.name,
        rows: ok.map((r) => ({
          refNo: r.refNo,
          name: r.name,
          age: r.age,
          date: r.date,
          address: r.address,
          decision: r.dup ? dec[r.line].action : 'import',
          targetId: dec[r.line]?.targetId,
        })),
      }),
    (r) => {
      setRes(r);
      setRows(null);
    },
  );
  const report = () =>
    dl(
      'import-error-report.csv',
      [
        'row,ref_no,name,level,message',
        ...rows.flatMap((r) =>
          r.issues.map((x) => [r.line, r.refNo, r.name, x.level, x.msg].map(q).join(',')),
        ),
      ].join('\n'),
    );
  return (
    <>
      <div className="card">
        <p style={{ marginBottom: 10 }}>
          Upload the clinic's patient list (CSV or Excel) with columns{' '}
          <b>REF.NO, NAME OF PATIENT, AGE, DATE, ADDRESS</b>. Nothing is saved until you press
          Import. Patients are imported without phone numbers and are never merged automatically.
        </p>
        <input
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={(e) => onFile(e.target.files[0])}
          style={{ maxWidth: 360 }}
        />{' '}
        <button
          className="b o"
          onClick={() =>
            dl(
              'legacy-template.csv',
              'REF.NO,NAME OF PATIENT,AGE,DATE,ADDRESS\nA-001,Sample Patient,55Y,02.04.2002,"House 1, Road 2, Dhanmondi"\n',
            )
          }
        >
          Download CSV template
        </button>
        {ferr && <p className="err">{ferr}</p>}
      </div>
      {res && (
        <div className="card">
          <h2>Import finished</h2>
          <p className="ok">
            {res.created} new legacy patients, {res.linked} linked to existing patients,{' '}
            {res.skipped} skipped.
          </p>
          {res.failed.length > 0 && (
            <>
              <p className="err">{res.failed.length} could not be imported:</p>
              {res.failed.map((f, i) => (
                <p key={i}>
                  {f.refNo}: {f.msg}
                </p>
              ))}
            </>
          )}
        </div>
      )}
      {rows && (
        <div className="card">
          <p>
            <b>{rows.length}</b> rows read ·{' '}
            <span className="ok">{rows.filter((r) => r.status === 'ok').length} ready</span> ·{' '}
            {rows.filter((r) => r.status === 'warning').length} need review ·{' '}
            <span className="err">{errs.length} errors (will be skipped)</span>
          </p>
          <p style={{ margin: '10px 0' }}>
            {errs.length > 0 && (
              <button className="b o" onClick={report}>
                Download error report
              </button>
            )}
          </p>
          <div style={{ overflow: 'auto', maxHeight: 460 }}>
            <table>
              <thead>
                <tr>
                  <th>Row</th>
                  <th>REF.NO</th>
                  <th>Name</th>
                  <th>Age</th>
                  <th>Date</th>
                  <th>Address</th>
                  <th>Status</th>
                  <th>Issues / decision</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.line}>
                    <td>{r.line}</td>
                    <td>{r.refNo}</td>
                    <td>{r.name}</td>
                    <td>{r.age}</td>
                    <td>{r.date ? r.date.split('-').reverse().join('.') : ''}</td>
                    <td>{r.address}</td>
                    <td>
                      <span className={`badge ${BADGE[r.status]}`}>{r.status}</span>
                    </td>
                    <td>
                      {r.issues.map((x, i) => (
                        <div
                          key={i}
                          style={{ color: x.level === 'error' ? 'var(--bad)' : 'var(--warn)' }}
                        >
                          {x.msg}
                        </div>
                      ))}
                      {r.dup && r.status !== 'error' && (
                        <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                          <select
                            value={dec[r.line]?.action || ''}
                            onChange={(e) =>
                              setDec({ ...dec, [r.line]: { action: e.target.value } })
                            }
                          >
                            <option value="">Decide…</option>
                            <option value="import">Different person: import as new</option>
                            <option value="skip">Skip this row</option>
                            {r.candidates.length > 0 && (
                              <option value="link">Same person: link to existing</option>
                            )}
                          </select>
                          {dec[r.line]?.action === 'link' && (
                            <select
                              value={dec[r.line].targetId || ''}
                              onChange={(e) =>
                                setDec({
                                  ...dec,
                                  [r.line]: { action: 'link', targetId: e.target.value },
                                })
                              }
                            >
                              <option value="">Which patient?</option>
                              {r.candidates.map((c) => (
                                <option key={c.id} value={c.id}>
                                  {c.patientId} {c.phone || c.legacyRefNo || ''}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {err && <p className="err">{err}</p>}
          {need.length > 0 && (
            <p className="err">Decide {need.length} duplicate-name row(s) before importing.</p>
          )}
          <button
            className="b"
            style={{ marginTop: 12 }}
            disabled={!ok.length || need.length > 0 || m.isPending}
            onClick={() => m.mutate()}
          >
            Import {ok.length} row(s)
          </button>
        </div>
      )}
    </>
  );
}
