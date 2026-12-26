import { D } from './helpers';

// 3. Patient file record: the pink paper form.
export function RecordPaper({ rec, patient }) {
  const p = patient || {};
  const c = rec.consent;
  const aes = c?.anaesthesia;
  const self = !c || c.relation === 'self';
  const Sec = ({ l, v, tall, sub }) => (
    <div className={`sec${tall ? ' tall' : ''}${sub ? ' sub' : ''}`}>
      <b>{l}</b>
      <i>{v || ''}</i>
    </div>
  );
  return (
    <div className="paper printarea docprint recpaper fullbleed">
      <div className="t">YOUR DENTIST</div>
      <div className="r">
        <span>
          DATE : <u>{D(rec.createdAt)}</u>
        </span>
        <span>
          REF NO.: <u>{p.legacyRefNo || ''}</u>
        </span>
      </div>
      <div className="box">
        <div>NAME : {p.name}</div>
        <div className="grid3">
          <span>AGE : {p.age}</span>
          <span>SEX : {p.sex}</span>
          <span>MARITAL STATUS : {p.maritalStatus || ''}</span>
        </div>
        <div>OCCUPATION : {p.occupation || ''}</div>
        <div>ADDRESS : {p.address || ''}</div>
        <div>TELEPHONE : {p.phone || ''}</div>
        <div>REFERRED BY : {p.referredBy || ''}</div>
      </div>
      <Sec l="C/O" v={rec.c_o} />
      <Sec l="HPI" v={rec.hpi} />
      <Sec l="PMH" v={rec.pmh} />
      <Sec l="DRUGS" v={rec.drugs} />
      <Sec l="ALLERGY" v={rec.allergy} />
      <Sec l="O/E (01) INTRAORAL" v={rec.intraoral} tall />
      <Sec l="(02) EXTRAORAL" v={rec.extraoral} tall sub />
      <Sec l="(03) LYMPH NODE" v={rec.lymph_node} tall sub />
      <Sec l="INVESTIGATIONS" v={rec.investigations} tall />
      <Sec l="DIAGNOSIS" v={rec.diagnosis} />
      <Sec l="TREATMENT PLAN" v={rec.treatment_plan} />
      <Sec l="REFERRALS" v={rec.referrals} />
      <div className="grow" />
      <div className="consent">
        I, <u>{c?.signer || '\u00a0'.repeat(24)}</u> do hereby agree to undergo necessary treatment
        of {self ? <b>myself</b> : 'myself'} / {self ? 'my ____________' : <b>my {c.relation}</b>}{' '}
        under {aes === 'local' ? <b>local</b> : 'local'} anaesthesia /{' '}
        {aes === 'general' ? <b>general</b> : 'general'} anaesthesia. The procedure and the
        potential complications (if any) were explained to me.
        <br />
        Signature: ____________________ &nbsp; Name: {c?.signer || ''}
        {rec.version > 1 && <span style={{ float: 'right' }}>Version {rec.version}</span>}
      </div>
    </div>
  );
}
