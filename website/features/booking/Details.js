'use client';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { store } from '@/lib/datastore';
import { when } from './helpers';

const phoneOk = (p) => /^(\+?88)?01[3-9]\d{8}$/.test(String(p || '').replace(/[\s-]/g, ''));

const dmy = (d) =>
  new Date(d + 'T12:00:00+06:00').toLocaleDateString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

// Step 2 of booking: confirm the patient's details (pre-filled from the profile; only incomplete profiles must type), see visit history, then book.
const RELATIONS = [
  'Father',
  'Mother',
  'Wife',
  'Husband',
  'Son',
  'Daughter',
  'Brother',
  'Sister',
  'Other',
];

export function Details({ ses, who, holder, summary, onBack, onBooked }) {
  const isNew = who === 'new';
  const qc = useQueryClient();
  const [createdId, setCreatedId] = useState('');
  const [rel, setRel] = useState('');
  const [email, setEmail] = useState('');
  const { data: ctx0 } = useQuery({
    queryKey: ['bctx', ses.accountId, who],
    queryFn: () => store.bookingContext({ accountId: ses.accountId, patientId: who }),
    enabled: !isNew,
  });
  const ctx = isNew
    ? {
        profile: { name: '', relation: '' },
        contactPhone: holder?.phone || '',
        missing: ['name'],
        isReturning: false,
        visits: { count: 0, recent: [] },
      }
    : ctx0;
  const family = isNew || !!ctx?.profile?.parentPatientId;
  const [f, setF] = useState(null);
  const [phone, setPhone] = useState('');
  const [editing, setEditing] = useState(false);
  const [noAllergy, setNoAllergy] = useState(true);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!ctx) return;
    const p = ctx.profile;
    setRel(p.relation || '');
    const al = String(p.allergy ?? '');
    setF({
      name: p.name || '',
      age: p.age || '',
      sex: p.sex || '',
      maritalStatus: p.maritalStatus || '',
      occupation: p.occupation || '',
      address: p.address || '',
      allergy: al,
    });
    setPhone(ctx.contactPhone || '');
    setNoAllergy(!al || /^none$/i.test(al));
  }, [ctx?.profile?.id, isNew]);
  const m = useMutation({
    mutationFn: async () => {
      const patch = { ...f, allergy: noAllergy ? 'None' : f.allergy.trim() };
      const you = family ? 'their' : 'your';
      if (!patch.name.trim() || !String(patch.age).trim() || !patch.sex)
        throw new Error(`Please fill in ${you} name, age and sex.`);
      if (family && !rel) throw new Error('Choose how this person is related to you.');
      if (!noAllergy && !patch.allergy)
        throw new Error('Tell us what the allergy is, or tick "No known allergies".');
      if (!phoneOk(phone)) throw new Error('Enter a valid mobile number (01XXXXXXXXX).');
      if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()))
        throw new Error('Enter a valid email address, or leave it empty.');
      let pid = who;
      if (isNew) {
        if (!createdId) {
          const p = await store.addFamilyMember({
            accountId: ses.accountId,
            ...patch,
            relation: rel,
            phone: phone.replace(/[\s-]/g, ''),
            email: email.trim(),
          });
          setCreatedId(p.id);
          pid = p.id;
        } else {
          pid = createdId;
          await store.updateProfile({
            accountId: ses.accountId,
            patientId: pid,
            patch: { ...patch, relation: rel },
          });
        }
      } else
        await store.updateProfile({
          accountId: ses.accountId,
          patientId: who,
          patch: family ? { ...patch, relation: rel } : patch,
        });
      return store.createBooking({
        patient: { id: pid },
        accountId: ses.accountId,
        doctorId: summary.doctorId,
        branchId: summary.branchId,
        slotStart: summary.slotStart,
        contactPhone: phone.replace(/[\s-]/g, ''),
      });
    },
    onSuccess: (a) => {
      qc.invalidateQueries({ queryKey: ['slots'] });
      qc.invalidateQueries({ queryKey: ['portal'] });
      qc.invalidateQueries({ queryKey: ['bctx'] });
      qc.invalidateQueries({ queryKey: ['profiles'] });
      qc.invalidateQueries({ queryKey: ['limits'] });
      onBooked(a);
    },
    onError: (e) => {
      setErr(e.message);
      qc.invalidateQueries({ queryKey: ['slots'] });
    },
  });
  if (!ctx || !f) return <p className="note">Loading details…</p>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const complete = ctx.missing.length === 0;
  const showAll = editing || !complete || isNew;
  const v = ctx.visits;
  return (
    <div>
      <button className="btn ghost" style={{ marginBottom: 18 }} onClick={onBack}>
        ← Change slot
      </button>
      <div className="ticket" style={{ gridTemplateColumns: '1fr', marginBottom: 24 }}>
        <div>
          <p className="note">You are booking</p>
          <p className="token" style={{ fontSize: '1.4rem' }}>
            {when(summary.slotStart)}
          </p>
          <p>
            {summary.doctorName} · {summary.branchName}
          </p>
        </div>
      </div>
      {ctx.isReturning ? (
        <div
          className="book"
          style={{ marginBottom: 22, background: 'var(--brand-50)', boxShadow: 'none' }}
        >
          <h3>Welcome back, {ctx.profile.name.split(' ')[0]}</h3>
          <p style={{ margin: '6px 0' }}>
            {v.count > 0 ? (
              <>
                You have visited us <b>{v.count}</b> time{v.count === 1 ? '' : 's'}
                {v.firstVisit && <> since {dmy(v.firstVisit)}</>}
                {v.lastVisit && (
                  <>
                    . Your last visit was on <b>{dmy(v.lastVisit)}</b>.
                  </>
                )}
              </>
            ) : (
              <>We have your record{v.firstVisit && <> from {dmy(v.firstVisit)}</>}.</>
            )}
          </p>
          {v.recent.length > 0 && (
            <table style={{ marginTop: 8 }}>
              <tbody>
                {v.recent.map((x) => (
                  <tr key={x.token}>
                    <td>{dmy(x.date)}</td>
                    <td>{x.doctor}</td>
                    <td>{x.branch}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div
          className="book"
          style={{ marginBottom: 22, background: 'var(--brand-50)', boxShadow: 'none' }}
        >
          <h3>{family ? 'Booking for a family member' : 'Welcome'}</h3>
          <p style={{ marginTop: 6 }}>
            {family ? (
              <>
                Enter <b>their own name</b> and details. They get their own patient record and ID,
                linked to you as the person who booked.
              </>
            ) : (
              'This looks like your first visit. Please confirm your details so the doctor is ready for you.'
            )}
          </p>
        </div>
      )}
      <h3 style={{ marginBottom: 12 }}>{family ? 'Family member’s details' : 'Patient details'}</h3>
      {!showAll ? (
        <div className="book" style={{ boxShadow: 'none', marginBottom: 18 }}>
          <p>
            <b>{f.name}</b>
            {family && rel && ` (${rel})`} · {f.age} · {f.sex}
            {f.maritalStatus && ` · ${f.maritalStatus}`}
          </p>
          <p className="note">{[f.occupation, f.address].filter(Boolean).join(' · ')}</p>
          <p className="note">Allergy: {noAllergy ? 'No known allergies' : f.allergy}</p>
          <button className="btn ghost" style={{ marginTop: 10 }} onClick={() => setEditing(true)}>
            Edit details
          </button>
        </div>
      ) : (
        <div className="row" style={{ marginBottom: 8 }}>
          {family && (
            <div>
              <label>Relation to you *</label>
              <select value={rel} onChange={(e) => setRel(e.target.value)}>
                <option value="">—</option>
                {RELATIONS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label>{family ? 'Their full name *' : 'Full name *'}</label>
            <input value={f.name} onChange={set('name')} />
          </div>
          <div>
            <label>Age *</label>
            <input value={f.age} onChange={set('age')} placeholder="e.g. 34Y" />
          </div>
          <div>
            <label>Sex *</label>
            <select value={f.sex} onChange={set('sex')}>
              <option value="">—</option>
              <option>Male</option>
              <option>Female</option>
            </select>
          </div>
          <div>
            <label>Marital status</label>
            <select value={f.maritalStatus} onChange={set('maritalStatus')}>
              <option value="">—</option>
              <option>Single</option>
              <option>Married</option>
              <option>Divorced</option>
              <option>Widowed</option>
            </select>
          </div>
          <div>
            <label>Occupation</label>
            <input value={f.occupation} onChange={set('occupation')} />
          </div>
          <div>
            <label>Address</label>
            <input value={f.address} onChange={set('address')} />
          </div>
        </div>
      )}
      {showAll && (
        <div style={{ marginBottom: 18 }}>
          <label>Allergies *</label>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--ink)' }}>
            <input
              type="checkbox"
              style={{ width: 'auto' }}
              checked={noAllergy}
              onChange={(e) => setNoAllergy(e.target.checked)}
            />{' '}
            No known allergies
          </label>
          {!noAllergy && (
            <input
              style={{ marginTop: 8 }}
              placeholder="e.g. Penicillin, latex, local anaesthetic"
              value={f.allergy === 'None' ? '' : f.allergy}
              onChange={set('allergy')}
            />
          )}
        </div>
      )}
      <div style={{ maxWidth: 320, marginBottom: 20 }}>
        <label>{family ? 'Mobile number *' : 'Mobile number for this booking *'}</label>
        <input
          inputMode="tel"
          placeholder="01XXXXXXXXX"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={!!phone && !phoneOk(phone)}
        />
        {phone && !phoneOk(phone) && (
          <p className="err">Enter a valid mobile number (01XXXXXXXXX).</p>
        )}
        <p className="note">
          {family
            ? 'Leave your own number here if they do not have one. It is saved on their record.'
            : 'The clinic may call this number about your appointment.'}
        </p>
        {isNew && (
          <>
            <label style={{ marginTop: 10 }}>Their email (optional)</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </>
        )}
      </div>
      {err && (
        <p className="err" role="alert">
          {err}
        </p>
      )}
      <button
        className="btn"
        disabled={m.isPending}
        onClick={() => {
          setErr('');
          m.mutate();
        }}
      >
        {m.isPending ? 'Booking…' : 'Confirm booking'}
      </button>
      <p className="note" style={{ marginTop: 12 }}>
        No payment is needed to book. You pay at the front desk when you visit.
      </p>
    </div>
  );
}
