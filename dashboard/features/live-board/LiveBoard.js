'use client';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { slotRange, today } from '@/lib/format';
import { store } from '@/lib/datastore';

const shortName = (n = '') => {
  const p = n.trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || '';
};

export function LiveBoard({ user }) {
  const [branch, setBranch] = useState(user.branchId || '');
  const [now, setNow] = useState(new Date());
  const box = useRef(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    const f = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => {
      clearInterval(t);
      document.removeEventListener('fullscreenchange', f);
    };
  }, []);
  const { data: brs = [] } = useQuery({ queryKey: ['brs'], queryFn: () => store.list('branches') });
  const { data: docs = [] } = useQuery({ queryKey: ['docs-all'], queryFn: () => store.doctors() });
  const { data: all = [] } = useQuery({
    queryKey: ['live', branch],
    queryFn: () => store.appointments({ branchId: branch || undefined, date: today() }),
    refetchInterval: 3000,
  });
  const dn = (id) => docs.find((d) => d.id === id)?.name?.replace(/^Dr\.?\s*/i, 'Dr. ') || '';
  const sched = all.filter((a) => !['CANCELLED', 'RESCHEDULED', 'NO_SHOW'].includes(a.status));
  const waiting = sched
    .filter((a) => a.status === 'CHECKED_IN')
    .sort((a, b) => (a.checkedInAt || a.slotStart).localeCompare(b.checkedInAt || b.slotStart));
  const inRoom = sched.filter((a) => a.status === 'IN_CONSULTATION');
  const done = sched
    .filter((a) => a.status === 'COMPLETED')
    .sort((a, b) => b.slotStart.localeCompare(a.slotStart));
  const later = sched
    .filter((a) => a.status === 'BOOKED')
    .sort((a, b) => a.slotStart.localeCompare(b.slotStart));
  const label = {
    BOOKED: 'Booked',
    CHECKED_IN: 'Waiting',
    IN_CONSULTATION: 'With doctor',
    COMPLETED: 'Done',
  };
  const goFull = () =>
    document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.();
  return (
    <div className={`live${full ? ' full' : ''}`} ref={box}>
      <div className="livetop">
        <div>
          <b>Your Dentist</b>
          <small>{brs.find((b) => b.id === branch)?.name || 'All branches'}</small>
        </div>
        <div className="clock">
          {now.toLocaleTimeString('en-GB', {
            timeZone: 'Asia/Dhaka',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}
          <small>
            {now.toLocaleDateString('en-GB', {
              timeZone: 'Asia/Dhaka',
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </small>
        </div>
        <div className="livectl">
          {user.role === 'admin' && (
            <select value={branch} onChange={(e) => setBranch(e.target.value)} aria-label="Branch">
              <option value="">All branches</option>
              {brs.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
          <button className="b o" onClick={goFull}>
            {full ? 'Exit full screen' : 'Full screen'}
          </button>
        </div>
      </div>
      <div className="livecols">
        <section>
          <h2>
            Today’s schedule <span>{sched.length}</span>
          </h2>
          {!sched.length && <p className="empty">No appointments today.</p>}
          {sched
            .slice()
            .sort((a, b) => a.slotStart.localeCompare(b.slotStart))
            .map((a) => (
              <div key={a.id} className={`lrow  s${a.status}`}>
                <b>{slotRange(a.slotStart)}</b>
                <span>
                  {shortName(a.patient?.name)}
                  <small>
                    {a.tokenNo} · {dn(a.doctorId)}
                  </small>
                </span>
                <em>{label[a.status]}</em>
              </div>
            ))}
        </section>
        <section className="mid">
          <h2>
            Next in line <span>{waiting.length} waiting</span>
          </h2>
          {!waiting.length && <p className="empty">Nobody is waiting.</p>}
          {waiting.map((a, i) => (
            <div key={a.id} className={`lrow big ${i === 0 ? 'first' : ''}`}>
              <b className="pos">{i + 1}</b>
              <span>
                {shortName(a.patient?.name)}
                <small>
                  {a.tokenNo} · {dn(a.doctorId)}
                </small>
              </span>
              <em>
                {a.checkedInAt
                  ? `${Math.max(0, Math.round((now - new Date(a.checkedInAt)) / 60000))} min`
                  : ''}
              </em>
            </div>
          ))}
          {!!later.length && (
            <>
              <h3>Booked, not arrived yet</h3>
              {later.slice(0, 6).map((a) => (
                <div key={a.id} className="lrow BOOKED ">
                  <b>{slotRange(a.slotStart)}</b>
                  <span>
                    {shortName(a.patient?.name)}
                    <small>
                      {a.tokenNo} · {dn(a.doctorId)}
                    </small>
                  </span>
                </div>
              ))}
            </>
          )}
        </section>
        <section>
          <h2>
            With the doctor <span>{inRoom.length}</span>
          </h2>
          {!inRoom.length && <p className="empty">No consultation running.</p>}
          {inRoom.map((a) => (
            <div key={a.id} className="lrow big IN_CONSULTATION !bg-white !text-black">
              <b className="pos ">●</b>
              <span className=' font-bold'>
                {shortName(a.patient?.name)}
                <small className='!text-black font-medium'>
                  {a.tokenNo} · {dn(a.doctorId)}
                </small>
              </span>
              <em className='!text-black '>In room</em>
            </div>
          ))}
          <h3>
            Finished today <span>{done.length}</span>
          </h3>
          {!done.length && <p className="empty">None yet.</p>}
          {done.slice(0, 12).map((a) => (
            <div key={a.id} className="lrow COMPLETED">
              <b>{slotRange(a.slotStart)}</b>
              <span>
                {shortName(a.patient?.name)}
                <small>{a.tokenNo}</small>
              </span>
              <em>Done</em>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
