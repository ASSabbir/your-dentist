// Path: features/doctor/Templates.js
'use client';
import { RemoveButton } from '@/components/RemoveButton';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { EMPTY, filled } from './helpers';
import { RxRows } from './RxRows';

export function Templates({ user }) {
  const { data = [] } = useQuery({ queryKey: ['l-tpl'], queryFn: () => store.list('rxTemplates') });
  const [name, setName] = useState('');
  const [items, setItems] = useState([{ ...EMPTY }]);
  const [m, err] = useAct(
    () => {
      if (!name.trim()) throw new Error('Template name is required.');
      if (!filled(items).length) throw new Error('Add at least one medicine.');
      return store.saveItem(
        'rxTemplates',
        { name: name.trim(), doctorId: user.doctorId, items: filled(items) },
        user.name,
      );
    },
    () => {
      setName('');
      setItems([{ ...EMPTY }]);
    },
  );
  const [rm] = useAct((id) => store.setActive('rxTemplates', id, false, user.name));
  const mine = data.filter((t) => t.doctorId === user.doctorId && t.active !== false);
  return (
    <>
      <div className="card">
        <h2>New template</h2>
        <div className="f">
          <div>
            <label>Template name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Post-extraction"
            />
          </div>
        </div>
        <RxRows items={items} setItems={setItems} />
        {err && <p className="err">{err}</p>}
        <button className="b" style={{ marginTop: 10 }} onClick={() => m.mutate()}>
          Save template
        </button>
      </div>
      <div className="card">
        <h2>Your templates</h2>
        {!mine.length ? (
          <p>
            None yet. Templates are only inserted when you apply them; they never prescribe
            automatically.
          </p>
        ) : (
          mine.map((t) => (
            <p key={t.id} style={{ margin: '8px 0' }}>
              <b>{t.name}</b> · {t.items.map((i) => i.drug).join(', ')}{' '}
              <RemoveButton onClick={() => rm.mutate(t.id)} />
            </p>
          ))
        )}
      </div>
    </>
  );
}