'use client';
import { useState } from 'react';
import { CameraModal } from './CameraModal';

const readFile = (f) =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => no(new Error('Could not read the file.'));
    r.readAsDataURL(f);
  });

const CamIcon = () => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

// ---- camera button + file upload (every file type is accepted)
export function ReportUpload({ o, onSend, label }) {
  const [note, setNote] = useState('');
  const [cam, setCam] = useState(false);
  const [e, setE] = useState('');
  const send = async (file) => {
    setE('');
    setCam(false);
    if (!file) return;
    if (file.size > 1.6 * 1048576)
      return setE(
        'This demo can store files up to about 1.6 MB. The real backend will accept larger files.',
      );
    try {
      onSend({
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        notes: note,
        at: new Date().toISOString(),
        data: await readFile(file),
      });
      setNote('');
    } catch (x) {
      setE(x.message);
    }
  };
  return (
    <div className="uploadbox">
      <input
        placeholder="Result note (optional)"
        value={note}
        onChange={(x) => setNote(x.target.value)}
      />
      <div className="rowact">
        <button
          className="b o iconbtn"
          title="Take a photo of the report"
          aria-label="Take a photo of the report"
          onClick={() => setCam(true)}
        >
          <CamIcon /> Photo
        </button>
        <label className="b o filebtn">
          {label}
          <input
            hidden
            type="file"
            onChange={(x) => {
              send(x.target.files[0]);
              x.target.value = '';
            }}
          />
        </label>
      </div>
      {e && <p className="err">{e}</p>}
      {cam && <CameraModal onShot={send} onClose={() => setCam(false)} />}
    </div>
  );
}
