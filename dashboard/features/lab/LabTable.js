'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { downloadFile, openFile } from '@/lib/files';
import { fmt } from '@/lib/format';
import { store } from '@/lib/datastore';
import { useAct } from '@/hooks/useAct';
import { useDebounce } from '@/hooks/useDebounce';
import { useRefs } from '@/features/documents/useRefs';
import { Due } from './Due';
import { ReportUpload } from './ReportUpload';
import { dueOf, dueState } from './dueDates';

const STAGES = {
  new: {
    states: ['ORDERED'],
    step: ['SAMPLE_COLLECTED', 'Sample taken'],
    empty: 'No new orders. New orders from the doctors appear here by themselves.',
    note: 'Take the sample, then press “Sample taken”.',
  },
  sample: {
    states: ['SAMPLE_COLLECTED'],
    step: ['IN_PROGRESS', 'Start processing'],
    empty: 'No samples waiting.',
    note: 'Samples that are taken and waiting to be processed.',
  },
  processing: {
    states: ['IN_PROGRESS'],
    upload: true,
    empty: 'Nothing is being processed.',
    note: 'When the result is ready, take a photo of the report or upload the file.',
  },
  sent: {
    states: ['REPORT_UPLOADED', 'REVIEWED'],
    upload: true,
    empty: 'No reports sent yet.',
    note: 'Reports are with the doctor. If you uploaded the wrong file, upload a newer version.',
  },
  all: {
    states: null,
    empty: 'No lab orders yet. Doctors create them during a consultation.',
    note: 'Every order, any stage.',
  },
};

const STEPS = {
  ORDERED: ['SAMPLE_COLLECTED', 'Sample taken'],
  SAMPLE_COLLECTED: ['IN_PROGRESS', 'Start processing'],
};

const ext = (n = '') => (n.includes('.') ? n.split('.').pop().toUpperCase().slice(0, 5) : 'FILE');

export function LabTable({ user, stage }) {
  const S = STAGES[stage];
  const { doctors } = useRefs();
  const { data = [] } = useQuery({
    queryKey: ['lab'],
    queryFn: store.labOrders,
    refetchInterval: 4000,
  });
  const [q, setQ] = useState('');
  const dq = useDebounce(q.trim().toLowerCase(), 250);
  const [m, err] = useAct(({ id, patch }) => store.advanceLab(id, { ...patch, actor: user.name }));
  const mine = data.filter((o) => !S.states || S.states.includes(o.status));
  const late = mine.filter((o) => dueState(o) === 'late').length;
  const today = mine.filter((o) => dueState(o) === 'today').length;
  const rows = mine
    .filter(
      (o) =>
        !dq ||
        [o.test, o.patient?.name, o.patient?.patientId, o.patient?.phone].some((v) =>
          String(v || '')
            .toLowerCase()
            .includes(dq),
        ),
    )
    .sort((a, b) =>
      ['sent', 'all'].includes(stage)
        ? (b.orderedAt || '').localeCompare(a.orderedAt || '')
        : dueOf(a).localeCompare(dueOf(b)),
    );
  const upload = (o, report) =>
    m.mutate({ id: o.id, patch: { report: { ...report, by: user.name } } });
  return (
    <>
      <div className="card">
        <div className="rowbetween">
          <div>
            <p style={{ margin: 0 }}>
              <b>{mine.length}</b> order{mine.length === 1 ? '' : 's'}
              {late > 0 && (
                <>
                  {' '}
                  ·{' '}
                  <span className="dueamt">
                    <b>{late}</b> overdue
                  </span>
                </>
              )}
              {today > 0 && (
                <>
                  {' '}
                  · <b>{today}</b> due today
                </>
              )}
            </p>
            <p className="note" style={{ margin: '4px 0 0' }}>
              {S.note}
            </p>
          </div>
          <div className="f" style={{ margin: 0, minWidth: 260 }}>
            <div>
              <label>Search patient, mobile, ID or test</label>
              <input value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        {err && <p className="err">{err}</p>}
        {!rows.length ? (
          <p>{mine.length ? 'Nothing matches this search.' : S.empty}</p>
        ) : (
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Deadline</th>
                  <th>Patient</th>
                  <th>Test</th>
                  <th>Doctor</th>
                  <th>Progress</th>
                  {S.states?.some((s) =>
                    ['IN_PROGRESS', 'REPORT_UPLOADED', 'REVIEWED'].includes(s),
                  ) || !S.states ? (
                    <th>Report</th>
                  ) : null}
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Due o={o} />
                    </td>
                    <td>
                      <div className="stack">
                        <b>{o.patient?.name}</b>
                        <small>
                          {o.patient?.patientId} · {o.patient?.phone}
                        </small>
                        {o.patient?.allergy && (
                          <small className="dueamt">Allergy: {o.patient.allergy}</small>
                        )}
                      </div>
                    </td>
                    <td>
                      <b>{o.test}</b>
                    </td>
                    <td>{doctors.find((d) => d.id === o.doctorId)?.name || '—'}</td>
                    <td>
                      <div className="stack">
                        <Badge s={o.status} />
                        <small>Ordered {fmt(o.orderedAt)}</small>
                        {o.sampleAt && (
                          <small>
                            Sample {fmt(o.sampleAt)}
                            {o.sampleBy && ` · ${o.sampleBy}`}
                          </small>
                        )}
                        {o.startedAt && <small>Started {fmt(o.startedAt)}</small>}
                      </div>
                    </td>
                    {S.states?.some((s) =>
                      ['IN_PROGRESS', 'REPORT_UPLOADED', 'REVIEWED'].includes(s),
                    ) || !S.states ? (
                      <td>
                        {(o.reports || []).map((r) => (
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
                                      await store.labFile({ orderId: o.id, version: r.version }),
                                    )
                                  }
                                >
                                  View
                                </button>
                                <button
                                  className="b o"
                                  onClick={async () =>
                                    downloadFile(
                                      await store.labFile({ orderId: o.id, version: r.version }),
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
                      </td>
                    ) : null}
                    <td>
                      {STEPS[o.status] && (
                        <button
                          className="b"
                          disabled={m.isPending}
                          onClick={() =>
                            m.mutate({ id: o.id, patch: { status: STEPS[o.status][0] } })
                          }
                        >
                          {STEPS[o.status][1]}
                        </button>
                      )}
                      {o.status === 'IN_PROGRESS' && (
                        <ReportUpload o={o} label="Upload report" onSend={(r) => upload(o, r)} />
                      )}
                      {['REPORT_UPLOADED', 'REVIEWED'].includes(o.status) && (
                        <ReportUpload
                          o={o}
                          label="Upload newer version"
                          onSend={(r) => upload(o, r)}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
