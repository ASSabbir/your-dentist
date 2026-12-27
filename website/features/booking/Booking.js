'use client';
import { QRCodeSVG } from 'qrcode.react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { downloadSlip } from '@/lib/slip';
import { store } from '@/lib/datastore';
import { today } from '@/lib/format';
import { useLang } from '@/lib/i18n';
import { useSession } from '@/lib/session';
import { Details } from './Details';
import { SlotGrid } from './SlotGrid';
import { when } from './helpers';

export default function Booking({ title, lede, compact = false }) {
  const { t, n } = useLang();
  const ses = useSession();
  const [branchId, setB] = useState('');
  const [doctorId, setD] = useState('');
  const [date, setDate] = useState(today());
  const [sel, setSel] = useState(null);
  const [pid, setPid] = useState('');
  const [step, setStep] = useState('pick');
  const [done, setDone] = useState(null);
  const [dl, setDl] = useState(false);
  const [mode, setMode] = useState('');
  const { data: br = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const { data: docs = [] } = useQuery({
    queryKey: ['doctors', branchId],
    queryFn: () => store.doctors(branchId),
    enabled: !!branchId,
  });
  const qc = useQueryClient();
  // Always show live availability: never reuse old slot data, re-check every few seconds,
  // and refresh the moment another tab or the front desk books something.
  const { data: slots = [], isFetching } = useQuery({
    queryKey: ['slots', doctorId, branchId, date],
    queryFn: () => store.slots({ doctorId, branchId, date }),
    enabled: !!(doctorId && branchId),
    staleTime: 0,
    refetchInterval: 8000,
    refetchOnWindowFocus: true,
    refetchOnMount: 'always',
  });
  useEffect(() => {
    const refresh = () => qc.invalidateQueries({ queryKey: ['slots'] });
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [qc]);
  useEffect(() => {
    // the chosen slot was taken meanwhile: drop the selection
    if (sel && slots.length && slots.find((x) => x.start === sel.start)?.state !== 'AVAILABLE') {
      setSel(null);
      setStep('pick');
    }
  }, [slots, sel]);
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles', ses?.accountId],
    queryFn: () => store.myProfiles(ses.accountId),
    enabled: !!ses,
  });
  const { data: sc } = useQuery({ queryKey: ['sched'], queryFn: store.schedule });
  const { data: lim } = useQuery({
    queryKey: ['limits', ses?.accountId],
    queryFn: () => store.bookingLimits({ accountId: ses.accountId }),
    enabled: !!ses,
  });
  const holder = profiles.find((p) => !p.parentPatientId) || profiles[0];
  const members = profiles.filter((p) => p.parentPatientId);
  const full = lim && lim.total >= lim.max;
  // one booking per person per day: who is already booked on the chosen date?
  const bookedOn = (id) =>
    !!lim?.upcoming?.some((u) => u.patientId === id && u.slotStart.slice(0, 10) === date);
  const selfBooked = !!holder && bookedOn(holder.id);
  const forWho = selfBooked ? 'family' : mode || 'self';
  const who = forWho === 'self' ? holder?.id : pid;
  if (done)
    return (
      <section id="book" className="section book-sec">
        <div className="wrap">
          <div className="ticket">
            <div>
              <p className="ok" style={{ fontWeight: 600 }}>
                ✓ {t('Booked')}
              </p>
              <p className="note">
                {t(
                  'Your appointment is booked. No payment is needed now. Pay at the front desk when you visit. Show this token or QR code.',
                )}
              </p>
              <div className="token">{done.tokenNo}</div>
              <p>
                {done.patient.name} · {done.patient.patientId}
              </p>
              <p>{when(done.slotStart)}</p>
              <p className="note">
                {done.doctorName} · {done.branchName}
              </p>
              <div style={{ marginTop: 16, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  className="btn"
                  disabled={dl}
                  onClick={async () => {
                    setDl(true);
                    try {
                      await downloadSlip(done, { slotMinutes: sc?.slotMinutes });
                    } finally {
                      setDl(false);
                    }
                  }}
                >
                  {dl ? '…' : t('Download appointment slip (PDF)')}
                </button>
                <button
                  className="btn ghost"
                  onClick={() => {
                    setDone(null);
                    setSel(null);
                    setStep('pick');
                  }}
                >
                  {t('Book another')}
                </button>{' '}
                <a className="btn ghost" href="/patient">
                  {t('My portal')}
                </a>
              </div>
            </div>
            <QRCodeSVG value={done.qrRef} size={140} />
          </div>
        </div>
      </section>
    );
  const dr = docs.find((d) => d.id === doctorId);
  const bn = br.find((b) => b.id === branchId);
  return (
    <section id="book" className="section book-sec">
      <div className="wrap">
        {!compact && (
          <div className="book-head">
            <p className="eyebrow">Reserve your visit</p>
            <h2>
              {title || (
                <>
                  Choose a time that <em>suits</em> you
                </>
              )}
            </h2>
            <p className="lede">
              {lede ||
                'Pick a branch, a doctor and a day. Open slots can be selected; booked slots are marked.'}
            </p>
          </div>
        )}
        <div className="book">
          {step === 'details' && ses && who && sel ? (
            <Details
              ses={ses}
              who={who}
              holder={holder}
              summary={{
                slotStart: sel.start,
                doctorId,
                branchId,
                doctorName: dr?.name,
                branchName: bn?.name,
              }}
              onBack={() => setStep('pick')}
              onBooked={(a) => setDone(a)}
            />
          ) : (
            <>
              <div className="row">
                <div>
                  <label>{t('Branch')}</label>
                  <select
                    value={branchId}
                    onChange={(e) => {
                      setB(e.target.value);
                      setD('');
                      setSel(null);
                    }}
                  >
                    <option value="">{t('Select branch')}</option>
                    {br.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>{t('Doctor')}</label>
                  <select
                    value={doctorId}
                    disabled={!branchId}
                    onChange={(e) => {
                      setD(e.target.value);
                      setSel(null);
                    }}
                  >
                    <option value="">{t('Select doctor')}</option>
                    {docs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label>{t('Date')}</label>
                  <input
                    type="date"
                    min={today()}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setSel(null);
                    }}
                  />
                </div>
              </div>
              <div className="legend">
                <span>{t('Open: selectable')}</span>
                <span>{t('Booked')}</span>
                <span>{t('Closed: outside schedule')}</span>
              </div>
              {doctorId ? (
                <SlotGrid slots={slots} sel={sel} onPick={setSel} busy={isFetching} />
              ) : (
                <p className="note" style={{ marginBottom: 24 }}>
                  {t('Select a branch and doctor to see slots.')}
                </p>
              )}
              {sel &&
                ses &&
                lim &&
                (full ? (
                  <p className="err" style={{ marginBottom: 14 }}>
                    You already have {lim.total} upcoming bookings, which is the most you can hold.
                    Attend or cancel one in My portal to book again.
                  </p>
                ) : (
                  <div style={{ marginBottom: 18 }}>
                    <label>{t('Booking for')}</label>
                    <div
                      style={{ display: 'flex', gap: 14, flexWrap: 'wrap', margin: '4px 0 8px' }}
                    >
                      <label
                        style={{
                          display: 'flex',
                          gap: 6,
                          alignItems: 'center',
                          color: 'var(--ink)',
                        }}
                      >
                        <input
                          type="radio"
                          style={{ width: 'auto' }}
                          checked={forWho === 'self'}
                          disabled={selfBooked}
                          onChange={() => setMode('self')}
                        />{' '}
                        Myself
                      </label>
                      <label
                        style={{
                          display: 'flex',
                          gap: 6,
                          alignItems: 'center',
                          color: 'var(--ink)',
                        }}
                      >
                        <input
                          type="radio"
                          style={{ width: 'auto' }}
                          checked={forWho === 'family'}
                          onChange={() => {
                            setMode('family');
                            setPid('');
                          }}
                        />{' '}
                        A family member (father, mother, wife…)
                      </label>
                    </div>
                    {selfBooked && (
                      <p className="note">
                        You already have a booking for yourself on this day. Yourself can be booked
                        once a day; book another person from your family instead.
                      </p>
                    )}
                    {forWho === 'family' &&
                      (members.length === 0 ? (
                        <p className="note">
                          No family member added yet. Go to the next page to fill in your family
                          member's information, then come back and book.{' '}
                          <a className="link" href="/patient#family">
                            Add a family member
                          </a>
                        </p>
                      ) : (
                        <div style={{ maxWidth: 320 }}>
                          <select value={pid} onChange={(e) => setPid(e.target.value)}>
                            <option value="">Choose a family member</option>
                            {members.map((p) => (
                              <option key={p.id} value={p.id} disabled={bookedOn(p.id)}>
                                {p.name} ({p.relation || 'family'})
                                {bookedOn(p.id) ? ' · already booked this day' : ''}
                              </option>
                            ))}
                          </select>
                          <p className="note" style={{ marginTop: 8 }}>
                            Need to add someone new?{' '}
                            <a className="link" href="/patient#family">
                              Add a family member
                            </a>
                          </p>
                        </div>
                      ))}
                  </div>
                ))}
              {sel && ses === null ? (
                <a className="btn" href="/login?next=/%23book">
                  {t('Sign in to reserve this slot')}
                </a>
              ) : (
                <button
                  className="btn"
                  disabled={!sel || !who || !!full}
                  onClick={() => setStep('details')}
                >
                  {t('Reserve this slot')}
                </button>
              )}
              <p className="note" style={{ marginTop: 14 }}>
                {t(
                  'You need an account to book. Next you will confirm your details. No payment is needed to book.',
                )}
              </p>
            </>
          )}
        </div>
      {/* Help: book by phone */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-solid border-[var(--line)] bg-[var(--card)] p-6">
          <div>
            <p className="m-0 text-lg font-bold text-[var(--brand-900)]">
              {t('Having a problem with booking?')}
            </p>
            <p className="note" style={{ marginTop: 4 }}>
              {t('Call us and we will book your appointment for you.')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a className="btn" href="/contact">
              {t('Contact us')}
            </a>
            <a className="btn ghost" href="tel:+8801601770865">
              {t('Call Banani')}
            </a>
            <a className="btn ghost" href="tel:+8801556318055">
              {t('Call Dhanmondi')}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}