// Path: features/admin/Crud.js
'use client';
import { RemoveButton } from '@/components/RemoveButton';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useUnsaved } from '@/hooks/useUnsaved';
import { bdt } from './helpers';

// ---------- generic catalogue editor ----------
export function Crud({ k, fields, user, archive = true, remove = false, force = {} }) {
  let { data = [] } = useQuery({
    queryKey: ['list', k],
    queryFn: () => store.list(k),
  });
  const { data: refs = {} } = useQuery({
    queryKey: ['refs'],
    queryFn: async () => ({
      branches: await store.list('branches'),
      doctors: await store.list('doctors'),
    }),
  });
  const [f, setF] = useState(null);
  const [warn, setWarn] = useState(null);
  useUnsaved(f !== null);
  const set = (key, v) => setF({ ...f, [key]: v });
  const open = (it) => {
    setWarn(null);
    setF(
      it
        ? Object.fromEntries(
            Object.entries(it).map(([a, b]) => [
              a,
              Array.isArray(b) && fields.find((x) => x.k === a)?.t === 'list' ? b.join(', ') : b,
            ]),
          )
        : {},
    );
  };
  const [m, err] = useAct(
    async () => {
      const out = { ...f, ...force };
      for (const fl of fields) {
        if (fl.r && !String(out[fl.k] ?? '').trim()) throw new Error(`${fl.l} is required.`);
        if (fl.t === 'list')
          out[fl.k] = String(out[fl.k] || '')
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean);
        if (fl.t === 'number') {
          out[fl.k] = Number(out[fl.k]);
          if (!(out[fl.k] > 0)) throw new Error(`${fl.l} must be positive.`);
        }
      }
      return k === 'exceptions'
        ? store.saveException(out, user.name)
        : store.saveItem(k, out, user.name);
    },
    (r) => {
      if (r?.impacted?.length) setWarn(r.impacted);
      setF(null);
    },
  );
  const [tg] = useAct(({ id, a }) => store.setActive(k, id, a, user.name));
  const [rm] = useAct((id) => store.removeException(id, user.name));
  const nm = (src, id) => (refs[src] || []).find((x) => x.id === id)?.name || '';
  const show = (it, fl) => {
    const v = it[fl.k];
    return fl.t === 'multi'
      ? (v || []).map((x) => nm(fl.src, x)).join(', ')
      : fl.t === 'list'
        ? (v || []).join(', ')
        : fl.src
          ? nm(fl.src, v)
          : fl.t === 'number'
            ? bdt(v)
            : v;
  };
  return (
    <div className="card">
      {warn && (
        <p className="err">
          Heads up: {warn.length} existing booking(s) fall on this date (
          {warn.map((a) => a.tokenNo).join(', ')}). They were not changed. Contact the patients and
          reschedule.
        </p>
      )}
      {!f && (
        <button className="b" onClick={() => open(null)}>
          Add new
        </button>
      )}
      {f && (
        <div>
          <div className="f">
            {fields.map((fl) => (
              <div key={fl.k}>
                <label>
                  {fl.l}
                  {fl.r && ' *'}
                </label>
                {fl.t === 'select' ? (
                  <select value={f[fl.k] ?? ''} onChange={(e) => set(fl.k, e.target.value)}>
                    <option value="">{fl.r ? 'Select' : 'All / none'}</option>
                    {(fl.o || refs[fl.src] || []).map((o) =>
                      typeof o === 'string' ? (
                        <option key={o}>{o}</option>
                      ) : (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ),
                    )}
                  </select>
                ) : fl.t === 'multi' ? (
                  <select
                    multiple
                    value={f[fl.k] || []}
                    onChange={(e) =>
                      set(
                        fl.k,
                        [...e.target.selectedOptions].map((o) => o.value),
                      )
                    }
                  >
                    {(refs[fl.src] || []).map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={fl.t === 'number' ? 'number' : fl.t === 'date' ? 'date' : 'text'}
                    value={f[fl.k] ?? ''}
                    onChange={(e) => set(fl.k, e.target.value)}
                  />
                )}
              </div>
            ))}
          </div>
          {err && <p className="err">{err}</p>}
          <button className="b" onClick={() => m.mutate()}>
            Save
          </button>
          <button className="b o" onClick={() => confirm('Discard this form?') && setF(null)}>
            Cancel
          </button>
        </div>
      )}
      <table style={{ marginTop: 14 }}>
        <thead>
          <tr>
            {fields.slice(0, 4).map((x) => (
              <th key={x.k}>{x.l}</th>
            ))}
            <th></th>
          </tr>
        </thead>
        <tbody>
          {(data = data.filter((it) => Object.entries(force).every(([a, b]) => it[a] === b)))
            .length === 0 && (
            <tr>
              <td colSpan={5}>Nothing here yet. Use “Add new”.</td>
            </tr>
          )}
          {data.map((it) => (
            <tr key={it.id} style={{ opacity: it.active === false ? 0.5 : 1 }}>
              {fields.slice(0, 4).map((x) => (
                <td key={x.k}>{show(it, x)}</td>
              ))}
              <td>
                <button className="b o" onClick={() => open(it)}>
                  Edit
                </button>
                {archive && (
                  <button
                    className="b o"
                    onClick={() => tg.mutate({ id: it.id, a: it.active === false })}
                  >
                    {it.active === false ? 'Restore' : 'Archive'}
                  </button>
                )}
                {remove && <RemoveButton label="Delete" onClick={() => rm.mutate(it.id)} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}