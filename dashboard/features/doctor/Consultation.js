'use client';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TagInput } from '@/components/TagInput';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useUnsaved } from '@/hooks/useUnsaved';
import { EMPTY, FIELDS, filled } from './helpers';
import { PatientCard } from './PatientCard';
import { PrevPanel } from './PrevPanel';
import { RxRows } from './RxRows';

const TAGS = [];

export function Consultation({ a, user, done }) {
  const [f, setF] = useState(Object.fromEntries(FIELDS.map(([k]) => [k, ''])));
  const [items, setItems] = useState([{ ...EMPTY }]);
  const [advice, setAdvice] = useState('');
  const [next, setNext] = useState('');
  const [labs, setLabs] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [cons, setCons] = useState({
    agreed: false,
    signer: '',
    relation: 'self',
    anaesthesia: 'local',
  });
  const { data: recs = [] } = useQuery({
    queryKey: ['rec', a.patientId],
    queryFn: () => store.records({ patientId: a.patientId }),
  });
  const { data: rxs = [] } = useQuery({
    queryKey: ['rx', a.patientId],
    queryFn: () => store.prescriptions({ patientId: a.patientId }),
  });
  const { data: tests = [] } = useQuery({
    queryKey: ['l-lt'],
    queryFn: () => store.list('labTests'),
  });
  const { data: tpls = [] } = useQuery({
    queryKey: ['l-tpl'],
    queryFn: () => store.list('rxTemplates'),
  });
  const snap = useRef(null);
  const cur = JSON.stringify([f, items, advice, next, labs, cons]);
  useEffect(() => {
    if (loaded && snap.current === null) snap.current = cur;
  });
  useUnsaved(loaded && snap.current !== null && cur !== snap.current);
  const draft = recs.filter((r) => r.appointmentId === a.id).pop();
  const dRx = rxs.find((r) => r.appointmentId === a.id && !r.finalizedAt);
  const prior = recs.filter((r) => r.appointmentId !== a.id && r.locked);
  useEffect(() => {
    if (loaded || (!recs.length && !rxs.length)) return;
    if (draft) {
      setF((x) => ({ ...x, ...Object.fromEntries(FIELDS.map(([k]) => [k, draft[k] || ''])) }));
      if (draft.consent) setCons(draft.consent);
    }
    if (dRx) {
      setItems(dRx.items);
      setAdvice(dRx.advice || '');
      setNext(dRx.nextVisit || '');
    }
    setLoaded(true);
  }, [recs, rxs]);
  const allergy =
    f.allergy ||
    prior
      .map((r) => r.allergy)
      .filter(Boolean)
      .pop();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const rows = filled(items);
  const { data: ordered = [] } = useQuery({
    queryKey: ['lab-appt', a.id],
    queryFn: async () => (await store.labOrders()).filter((o) => o.appointmentId === a.id),
  });
  const wanted = () =>
    labs
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .filter((t) => !ordered.some((o) => o.test.toLowerCase() === t.toLowerCase()));
  const sendLabs = async () => {
    for (const t of wanted())
      await store.createLabOrder({
        patientId: a.patientId,
        doctorId: a.doctorId,
        appointmentId: a.id,
        test: t,
      });
    setLabs('');
  };
  const [lm, lerr] = useAct(async () => {
    if (!wanted().length)
      throw new Error('Type a test name first. Tests already ordered are not sent twice.');
    await sendLabs();
  });
  const [m, err] = useAct(
    async (fin) => {
      if (fin && !f.diagnosis.trim()) throw new Error('Diagnosis is required to finalize.');
      if (cons.agreed && !cons.signer.trim())
        throw new Error('Enter the name of the person who gave consent.');
      if (rows.some((i) => !['drug', 'dose', 'duration'].every((k) => i[k].trim())))
        throw new Error(
          'Each medicine needs a name, dose and duration. (Times a day is optional.)',
        );
      const rec = await store.saveRecord({
        ...f,
        consent: cons.agreed ? { ...cons, signedAt: new Date().toISOString() } : null,
        appointmentId: a.id,
        patientId: a.patientId,
        doctorId: a.doctorId,
        locked: fin,
      });
      if (rows.length)
        await store.savePrescription({
          appointmentId: a.id,
          patientId: a.patientId,
          doctorId: a.doctorId,
          recordId: rec.id,
          diagnosis: f.diagnosis,
          items: rows,
          advice,
          nextVisit: next,
          investigations: f.investigations,
          finalize: fin,
        });
      if (fin) {
        await sendLabs();
        if (a.status === 'IN_CONSULTATION') await store.setStatus(a.id, 'COMPLETED', user.name);
      }
    },
    (_) => {},
  );
  return (
    <div className="card">
      <h2>Consultation</h2>
      <PatientCard doctorId={a.doctorId} patientId={a.patientId} appt={a} />
      {allergy && <p className="warnbox">⚠ Allergy: {allergy}</p>}
      <PrevPanel doctorId={a.doctorId} patientId={a.patientId} exclude={a.id} />
      {a.status === 'COMPLETED' && (
        <p className="note">
          This visit is already completed. Saving creates a new version; the old one stays.
        </p>
      )}
      <div className="f">
        {FIELDS.map(([k, l]) => (
          <div key={k}>
            <label>{l}</label>
            {TAGS.includes(k) ? (
              <TagInput value={f[k]} onChange={(v) => setF({ ...f, [k]: v })} />
            ) : (
              <textarea value={f[k]} onChange={set(k)} />
            )}
          </div>
        ))}
      </div>
      <h2>Consent</h2>
      <label>
        <input
          type="checkbox"
          style={{ width: 'auto' }}
          checked={cons.agreed}
          onChange={(e) => setCons({ ...cons, agreed: e.target.checked })}
        />{' '}
        Patient/guardian agreed to treatment (wording per clinic form)
      </label>
      {cons.agreed && (
        <div className="f">
          <div>
            <label>Signer name</label>
            <input
              value={cons.signer}
              onChange={(e) => setCons({ ...cons, signer: e.target.value })}
            />
          </div>
          <div>
            <label>Relation</label>
            <select
              value={cons.relation}
              onChange={(e) => setCons({ ...cons, relation: e.target.value })}
            >
              <option value="self">Self</option>
              <option value="other">Other (guardian)</option>
            </select>
          </div>
          <div>
            <label>Anaesthesia</label>
            <select
              value={cons.anaesthesia}
              onChange={(e) => setCons({ ...cons, anaesthesia: e.target.value })}
            >
              <option value="local">Local</option>
              <option value="general">General</option>
              <option value="none">None</option>
            </select>
          </div>
        </div>
      )}
      <h2 style={{ marginTop: 14 }}>Prescription</h2>
      {tpls.filter((t) => t.doctorId === a.doctorId).length > 0 && (
        <div className="f">
          <div>
            <label>Apply template</label>
            <select
              value=""
              onChange={(e) => {
                const t = tpls.find((x) => x.id === e.target.value);
                if (t) setItems([...filled(items), ...t.items.map((x) => ({ ...x }))]);
              }}
            >
              <option value="">Choose…</option>
              {tpls
                .filter((t) => t.doctorId === a.doctorId)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      )}
      <RxRows items={items} setItems={setItems} allergy={allergy} />
      <div className="f">
        <div>
          <label>Advice</label>
          <textarea value={advice} onChange={(e) => setAdvice(e.target.value)} />
        </div>
        <div>
          <label>Next visit</label>
          <input type="date" value={next} onChange={(e) => setNext(e.target.value)} />
        </div>
      </div>
      <h2>Lab tests</h2>
      <p className="note">
        Type a test and press comma or Enter to add several. Orders go to the lab when you finalize,
        or press “Send lab order now”. You can order one more test at any time.
      </p>
      <TagInput
        value={labs}
        onChange={setLabs}
        suggestions={tests.filter((t) => t.active !== false).map((t) => t.name)}
        placeholder="e.g. CBC, Blood sugar, OPG X-ray"
      />
      <p style={{ margin: '8px 0' }}>
        <button className="b o" disabled={lm.isPending || !labs.trim()} onClick={() => lm.mutate()}>
          Send lab order now
        </button>
      </p>
      {lerr && <p className="err">{lerr}</p>}
      {ordered.length > 0 && (
        <p className="note" style={{ marginBottom: 12 }}>
          Already ordered for this visit:{' '}
          {ordered
            .map((o) => `${o.test} (${o.status.replaceAll('_', ' ').toLowerCase()})`)
            .join(', ')}
        </p>
      )}
      {err && <p className="err">{err}</p>}
      <button className="b o" disabled={m.isPending} onClick={() => m.mutate(false)}>
        Save draft
      </button>
      <button
        className="b"
        disabled={m.isPending}
        onClick={() => m.mutate(true, { onSuccess: done })}
      >
        Finalize & complete
      </button>
      <button className="b o" onClick={done}>
        Close
      </button>
      <p style={{ marginTop: 10, color: 'var(--muted)' }}>
        Finalizing locks the record and prescription. Corrections create a new version.
      </p>
    </div>
  );
}
