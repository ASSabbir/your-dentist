'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { useRefs } from '@/features/documents/useRefs';
import { useAct } from '@/hooks/useAct';
import { useDebounce } from '@/hooks/useDebounce';
import { store } from '@/lib/datastore';
import { downloadFile, openFile } from '@/lib/files';
import { fmt } from '@/lib/format';
import { Due } from './Due';
import { dueOf, dueState } from './dueDates';
import { ReportUpload } from './ReportUpload';

// The whole lab in one page. Tabs follow the order's life: New -> Sample taken -> Report sent.
// There is no separate "processing" step: once the sample is taken the test is in progress,
// and uploading the report finishes it. One row per patient, even when they have several tests.
const TABS = [
  ['New orders', ['ORDERED']],
  ['Sample taken', ['SAMPLE_COLLECTED', 'IN_PROGRESS']],
  ['Reports sent', ['REPORT_UPLOADED', 'REVIEWED']],
  ['All orders', null],
];
const ext = (n = '') => (n.includes('.') ? n.split('.').pop().toUpperCase().slice(0, 4) : 'FILE');

export function LabDesk({ user }) {
  const { doctors } = useRefs();
  const { data = [] } = useQuery({
    queryKey: ['lab'],
    queryFn: store.labOrders,
    refetchInterval: 4000,
  });
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim().toLowerCase(), 250);
  const [m, err] = useAct(({ id, patch }) => store.advanceLab(id, { ...patch, actor: user.name }));
  const [mAll, err2] = useAct(async (ids) => {
    for (const id of ids)
      await store.advanceLab(id, { status: 'SAMPLE_COLLECTED', actor: user.name });
  });
  const [name] = TABS[tab];
  const inTab = (t) => data.filter((o) => !TABS[t][1] || TABS[t][1].includes(o.status));
  const mine = inTab(tab).filter(
    (o) =>
      !dq ||
      [o.test, o.patient?.name, o.patient?.patientId, o.patient?.phone].some((v) =>
        String(v || '')
          .toLowerCase()
          .includes(dq),
      ),
  );
  // one row per patient
  const groups = [];
  mine.forEach((o) => {
    let g = groups.find((x) => x.pid === o.patientId);
    if (!g) groups.push((g = { pid: o.patientId, patient: o.patient, orders: [] }));
    g.orders.push(o);
  });
  const urgency = (g) => g.orders.map(dueOf).sort()[0];
  const newest = (g) =>
    g.orders
      .map((o) => o.orderedAt || '')
      .sort()
      .reverse()[0];
  const byDue = tab <= 1;
  groups.sort((a, b) =>
    byDue ? urgency(a).localeCompare(urgency(b)) : newest(b).localeCompare(newest(a)),
  );
  const late = mine.filter((o) => dueState(o) === 'late').length;
  const upload = (o, report) =>
    m.mutate({ id: o.id, patch: { report: { ...report, by: user.name } } });

  return (
    <>
      <div className="labtabs" role="tablist">
        {TABS.map(([label], i) => {
          const n = inTab(i).length;
          return (
            <button
              key={label}
              role="tab"
              aria-selected={i === tab}
              className={i === tab ? 'on' : ''}
              onClick={() => setTab(i)}
            >
              <span>{label}</span>
              {i < 3 && n > 0 && <b>{n}</b>}
            </button>
          );
        })}
      </div>
      <div className="card">
        <div className="rowbetween">
          <div>
            <p style={{ margin: 0 }}>
              <b>{groups.length}</b> patient{groups.length === 1 ? '' : 's'} · <b>{mine.length}</b>{' '}
              test{mine.length === 1 ? '' : 's'}
              {byDue && late > 0 && (
                <span className="dueamt">
                  {' '}
                  · <b>{late}</b> overdue
                </span>
              )}
            </p>
            <p className="note" style={{ margin: '4px 0 0' }}>
              {tab === 0 && 'Take the sample, then press “Sample taken”.'}
              {tab === 1 &&
                'The test is in progress. Upload the report when it is ready: it goes to the doctor at once.'}
              {tab === 2 && 'Reports sent to the doctors, with their comments.'}
              {tab === 3 && 'Every lab order, newest first.'}
            </p>
          </div>
          <input
            style={{ maxWidth: 280 }}
            placeholder="Search patient, mobile or test"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {(err || err2) && <p className="err">{err || err2}</p>}
        {!groups.length ? (
          <p style={{ marginTop: 14 }}>
            {tab === 0
              ? 'No new orders. New orders from the doctors appear here by themselves.'
              : `Nothing in “${name}”.`}
          </p>
        ) : (
          <div className="labgrid">
            {groups.map((g) => {
              const fresh = g.orders.filter((o) => o.status === 'ORDERED');
              return (
                <div className="labrow" key={g.pid}>
                  <div className="labpatient">
                    <div className="stack">
                      <b>{g.patient?.name}</b>
                      <small>
                        {g.patient?.patientId}
                        {g.patient?.phone && ` · ${g.patient.phone}`}
                      </small>
                      {g.patient?.allergy && (
                        <small className="dueamt">⚠ {g.patient.allergy}</small>
                      )}
                      {fresh.length > 1 && (
                        <button
                          className="b o"
                          disabled={mAll.isPending}
                          onClick={() => mAll.mutate(fresh.map((o) => o.id))}
                        >
                          Sample taken for all {fresh.length}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="labtests">
                    {g.orders.map((o) => (
                      <div className="labline" key={o.id}>
                        <div className="labmain">
                          <b>{o.test}</b>
                          <small>
                            {doctors.find((d) => d.id === o.doctorId)?.name || '—'} · ordered{' '}
                            {fmt(o.orderedAt)}
                          </small>
                        </div>
                        <Due o={o} />
                        <Badge s={o.status} />
                        <div className="labact">
                          {o.status === 'ORDERED' && (
                            <button
                              className="b"
                              disabled={m.isPending}
                              onClick={() =>
                                m.mutate({ id: o.id, patch: { status: 'SAMPLE_COLLECTED' } })
                              }
                            >
                              Sample taken
                            </button>
                          )}
                          {['SAMPLE_COLLECTED', 'IN_PROGRESS'].includes(o.status) && (
                            <ReportUpload
                              o={o}
                              label="Upload report"
                              onSend={(r) => upload(o, r)}
                            />
                          )}
                          {['REPORT_UPLOADED', 'REVIEWED'].includes(o.status) && (
                            <ReportUpload
                              o={o}
                              label="Upload newer version"
                              onSend={(r) => upload(o, r)}
                            />
                          )}
                        </div>
                        {(o.reports || []).length > 0 && (
                          <div className="labfiles">
                            {o.reports.map((r) => (
                              <div key={r.version} className="filerow">
                                <span className="ftype">{ext(r.name)}</span>
                                <small>
                                  v{r.version} · {r.name}
                                  {r.notes && ` · ${r.notes}`}
                                </small>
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
                                      View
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
                            {o.status === 'REVIEWED' && (
                              <small className="ok">
                                Doctor’s review: {o.review?.comments || 'reviewed'}
                              </small>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}