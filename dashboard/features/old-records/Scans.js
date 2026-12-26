// Path: features/old-records/Scans.js
'use client';
import { RemoveButton } from '@/components/RemoveButton';
import { useState } from 'react';
import { CameraModal } from '@/features/lab/CameraModal';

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

// ---- scans: camera icon + any file
export function Scans({ scans, setScans }) {
  const [cam, setCam] = useState(false);
  const [e, setE] = useState('');
  const add = async (files) => {
    setE('');
    setCam(false);
    for (const file of [].concat(files)) {
      if (!file) continue;
      if (file.size > 1.6 * 1048576) {
        setE(`“${file.name}” is bigger than about 1.6 MB (demo limit).`);
        continue;
      }
      try {
        const data = await readFile(file);
        setScans((s) => [
          ...s,
          { name: file.name, type: file.type || 'application/octet-stream', size: file.size, data },
        ]);
      } catch (x) {
        setE(x.message);
      }
    }
  };
  return (
    <div className="uploadbox">
      <label>Scanned copy of the paper (optional if you type the details)</label>
      <div className="rowact">
        <button
          type="button"
          className="b o iconbtn"
          aria-label="Take a photo of the paper"
          title="Take a photo of the paper"
          onClick={() => setCam(true)}
        >
          <CamIcon /> Photo
        </button>
        <label className="b o filebtn">
          Upload file
          <input
            hidden
            multiple
            type="file"
            onChange={(x) => {
              add([...x.target.files]);
              x.target.value = '';
            }}
          />
        </label>
      </div>
      {scans.map((s, i) => (
        <div className="filerow" key={i}>
          <span className="ftype">
            {(s.name.split('.').pop() || 'FILE').toUpperCase().slice(0, 5)}
          </span>
          <small>{s.name}</small>
          <RemoveButton onClick={() => setScans(scans.filter((_, j) => j !== i))} />
        </div>
      ))}
      {e && <p className="err">{e}</p>}
      {cam && <CameraModal onShot={(file) => add(file)} onClose={() => setCam(false)} />}
    </div>
  );
}