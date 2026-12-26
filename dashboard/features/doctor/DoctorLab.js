'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { Due } from '@/features/lab/Due';
import { TagInput } from '@/components/TagInput';
import { downloadFile, openFile } from '@/lib/files';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';

export function DoctorLab({ user }) {
  const { data = [] } = useQuery({
    queryKey: ['lab'],
    queryFn: store.labOrders,
    refetchInterval: 4000,
  });
  const [c, setC] = useState({});
  const [openPid, setOpenPid] = useState(null);
  const [m, err] = useAct(({ id }) =>
    store.advanceLab(id, {
      status: 'REVIEWED',
      review: { by: user.name, comments: c[id] || '', at: new Date().toISOString() },
    }),
  );
  const { data: pts = [] } = useQuery({
    queryKey: ['dp', user.doctorId, ''],
    queryFn: () => store.doctorPatients({ doctorId: user.doctorId, q: '' }),
  });
  const { data: tests = [] } = useQuery({
    queryKey: ['l-lt'],
    queryFn: () => store.list('labTests'),
  });
  const [pid, setPid] = useState('');
  const [t, setT] = useState('');
  const [needBy, setNeedBy] = useState('');
  const [om, oerr] = useAct(
    async () => {
      if (!pid) throw new Error('Choose a patient.');
      const names = t
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      if (!names.length) throw new Error('Type at least one test.');
      for (const n of names)
        await store.createLabOrder({
          patientId: pid,
          doctorId: user.doctorId,
          test: n,
          dueAt: needBy ? `${needBy}T18:00:00+06:00` : undefined,
        });
    },
    () => {
      setT('');
      setNeedBy('');
    },
  );
  // one row per patient; reports waiting for the doctor's review come first, then the newest orders
  const mine = data.filter((o) => o.doctorId === user.doctorId);
  const groups = [];
  mine.forEach((o) => {
    let g = groups.find((x) => x.pid === o.patientId);
    if (!g) groups.push((g = { pid: o.patientId, patient: o.patient, orders: [] }));
    g.orders.push(o);
  });
  const waiting = (g) => g.orders.filter((o) => o.status === 'REPORT_UPLOADED').length;
  const newest = (g) =>
    g.orders
      .map((o) => o.orderedAt || '')
      .sort()
      .reverse()[0];
  groups.sort((a, b) => (waiting(b) > 0) - (waiting(a) > 0) || newest(b).localeCompare(newest(a)));
  return (
    <>
      <div className="card">
        <h2>Order a lab test</h2>
        <p className="note">For a test you forgot during the visit, or one more later on.</p>
        <div className="f">
          <div>
            <label>Patient</label>
            <select value={pid} onChange={(e) => setPid(e.target.value)}>
              <option value="">Select…</option>
              {pts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.patientId}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: 2 }}>
            <label>Test(s)</label>
            <TagInput
              value={t}
              onChange={setT}
              suggestions={tests.filter((x) => x.active !== false).map((x) => x.name)}
            />
          </div>
          <div>
            <label>Needed by (optional)</label>
            <input
              type="date"
              min={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })}
              value={needBy}
              onChange={(e) => setNeedBy(e.target.value)}
            />
          </div>
        </div>
        {oerr && <p className="err">{oerr}</p>}
        <button className="b" disabled={om.isPending} onClick={() => om.mutate()}>
          Send order to lab
        </button>
      </div>
      <div className="card">
        {err && <p className="err">{err}</p>}
        {!groups.length ? (
          <p>No lab orders yet.</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Tests</th>
                  <th>Reports</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => {
                  const open = openPid === g.pid;
                  const ready = g.orders.filter((o) =>
                    ['REPORT_UPLOADED', 'REVIEWED'].includes(o.status),
                  ).length;
                  return [
                    <tr key={g.pid}>
                      <td>
                        <b>{g.patient?.name}</b>
                        <br />
                        <small>{g.patient?.patientId}</small>
                      </td>
                      <td>
                        {g.orders.length} test{g.orders.length === 1 ? '' : 's'}
                        <br />
                        <small>{g.orders.map((o) => o.test).join(', ')}</small>
                      </td>
                      <td>
                        {ready} of {g.orders.length} ready
                        {waiting(g) > 0 && (
                          <>
                            <br />
                            <span className="badge REPORT_UPLOADED">{waiting(g)} to review</span>
                          </>
                        )}
                      </td>
                      <td>
                        <button className="b o" onClick={() => setOpenPid(open ? null : g.pid)}>
                          {open ? 'Hide' : 'Open'}
                        </button>
                      </td>
                    </tr>,
                    open && (
                      <tr key={g.pid + '-d'}>
                        <td colSpan={4} style={{ background: 'var(--brand-50)' }}>
                          {g.orders.map((o) => (
                            <div className="labline" key={o.id}>
                              <div className="labmain">
                                <b>{o.test}</b>
                                <small>Ordered {fmt(o.orderedAt)}</small>
                              </div>
                              <Due o={o} />
                              <Badge s={o.status} />
                              <div className="labfiles" style={{ flexBasis: '100%' }}>
                                {(o.reports || []).map((r) => (
                                  <div key={r.version}>
                                    <small>
                                      v{r.version} · {r.name}
                                      {r.notes && ` · ${r.notes}`}
                                    </small>{' '}
                                    {r.hasFile && (
                                      <span className="rowact">
                                        <button
                                          className="b o"
                                          onClick={async () =>
                                            openFile(
                                              await store.labFile({
                                                orderId: o.id,
                                                version: r.version,
                                              }),
                                            )
                                          }
                                        >
                                          View report
                                        </button>
                                        <button
                                          className="b o"
                                          onClick={async () =>
                                            downloadFile(
                                              await store.labFile({
                                                orderId: o.id,
                                                version: r.version,
                                              }),
                                            )
                                          }
                                        >
                                          Download
                                        </button>
                                      </span>
                                    )}
                                  </div>
                                ))}
                                {o.status === 'REPORT_UPLOADED' && (
                                  <div className="rowact" style={{ marginTop: 8 }}>
                                    <input
                                      placeholder="Your review comment (the patient will see it)"
                                      onChange={(e) => setC({ ...c, [o.id]: e.target.value })}
                                    />
                                    <button className="b" onClick={() => m.mutate({ id: o.id })}>
                                      Mark reviewed (visible to patient)
                                    </button>
                                  </div>
                                )}
                                {o.status === 'REVIEWED' && (
                                  <p className="mycomment">
                                    <b>Your comment</b> · {fmt(o.review.at)}
                                    <br />
                                    {o.review.comments || 'Reviewed, no comment.'}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </td>
                      </tr>
                    ),
                  ];
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}