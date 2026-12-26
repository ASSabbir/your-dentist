// Path: features/documents/RxPaper.js
import { dmy } from '@/lib/format';
import { LogoWhite } from './LogoWhite';

const Lines = ({ t }) =>
  String(t || '')
    .split('\n')
    .filter(Boolean)
    .map((x, i) => <span key={i}>{x}</span>);

// 2. Prescription letterhead: purple logo + doctors on top, grey left column (problems), white right column (medicines).
export function RxPaper({ rx, patient: p, doctors, branches, record }) {
  const docs = doctors.filter((x) => x.active !== false);
  const half = Math.ceil(docs.length / 2) > 3 ? 3 : Math.ceil(docs.length / 2);
  const L = docs.slice(0, half);
  const R = docs.slice(half);
  const Dr = ({ d }) => {
    const t = d.name.split(' ');
    const k = t.length >= 4 ? 2 : 1;
    return (
      <div>
        <span className="dn">
          {t.slice(0, -k).join(' ')} <b>{t.slice(-k).join(' ')}</b>
        </span>
        <Lines t={d.degrees} />
        <Lines t={d.designation} />
        {d.bmdc && <span>BMDC Reg. No. {d.bmdc}</span>}
      </div>
    );
  };
  const left = [
    ['Complaint', rx.complaint || record?.c_o],
    ['Diagnosis', rx.diagnosis || record?.diagnosis],
    ['Investigations', rx.investigations || record?.investigations],
    ['Treatment plan', record?.treatment_plan],
  ].filter((x) => x[1]);
  const dr = doctors.find((x) => x.id === rx.doctorId);
  return (
    <div className="paper printarea docprint rxpaper fullbleed">
      <div className="rxtop">
        <div className="rxbrand">
          <LogoWhite />
        </div>
        <div className="rxdocs">
          <div className="col">
            {L.map((d) => (
              <Dr key={d.id} d={d} />
            ))}
          </div>
          <div className="col r">
            {R.map((d) => (
              <Dr key={d.id} d={d} />
            ))}
          </div>
        </div>
      </div>
      <div className="rxmain">
        <div className="rxleft">
          {left.length
            ? left.map(([h, v]) => (
                <div key={h}>
                  <h4>{h}</h4>
                  <p>{v}</p>
                </div>
              ))
            : null}
        </div>
        <section className="rxright">
          <div className="rxpt">
            <span>
              Name: <b>{p?.name}</b>
            </span>
            <span>Date: {dmy(rx.finalizedAt || rx.createdAt)}</span>
            <span>Age: {p?.age || ''}</span>
            <span>Sex: {p?.sex || ''}</span>
            <span style={{ fontSize: 10, color: '#555', textAlign: 'left' }}>
              {p?.patientId}
              {p?.legacyRefNo ? ` · REF ${p.legacyRefNo}` : ''}
            </span>
          </div>
          <div className="rxrx">
            <p className="rxsym">Rx</p>
            {rx.items.map((i, k) => (
              <div className="med" key={k}>
                <span className="n">{k + 1}.</span>
                <div>
                  <b>
                    {i.drug}
                    {i.dose && !String(i.drug).includes(i.dose) ? ` · ${i.dose}` : ''}
                  </b>
                  <span className="tl">
                    {[i.frequency, i.duration, i.instruction].filter(Boolean).join('  ·  ')}
                  </span>
                </div>
              </div>
            ))}
            {rx.advice && (
              <div className="adv">
                <b>Advice</b>
                {rx.advice}
              </div>
            )}
            {rx.nextVisit && (
              <div className="adv">
                <b>Next visit</b>
                {dmy(rx.nextVisit)}
              </div>
            )}
            {!rx.finalizedAt && (
              <p style={{ color: '#c43d4b', marginTop: 10 }}>DRAFT, not finalized</p>
            )}
            <div className="sg">
              {dr?.name}
              <br />
              <small>Digital signature · version {rx.version}</small>
            </div>
          </div>
        </section>
      </div>
      <div className="rxfoot">
        {branches.map((b, i) => (
          <div key={i}>
            {b.address}
            {(b.phones || []).length ? `. Tel: ${b.phones.join(', ')}` : ''}
          </div>
        ))}
        <div>Web: www.yourdentistbd.com</div>
      </div>
    </div>
  );
}