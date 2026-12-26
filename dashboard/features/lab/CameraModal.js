'use client';
import { useEffect, useRef, useState } from 'react';

// ---- take a photo of the report with the device camera
export function CameraModal({ onShot, onClose }) {
  const vid = useRef(null);
  const [stream, setStream] = useState(null);
  const [err, setErr] = useState('');
  const [shot, setShot] = useState(null);
  useEffect(() => {
    let s;
    (async () => {
      try {
        s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        setStream(s);
      } catch {
        setErr(
          'The camera could not be opened. Allow camera access in the browser (it needs https or localhost), or use your phone’s camera below.',
        );
      }
    })();
    return () => s && s.getTracks().forEach((t) => t.stop());
  }, []);
  useEffect(() => {
    if (stream && vid.current) vid.current.srcObject = stream;
  }, [stream, shot]);
  const snap = () => {
    const v = vid.current;
    const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(v.videoWidth * k);
    c.height = Math.round(v.videoHeight * k);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    c.toBlob((b) => setShot({ blob: b, url: URL.createObjectURL(b) }), 'image/jpeg', 0.82);
  };
  const use = () =>
    onShot(
      new File(
        [shot.blob],
        `lab-report-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.jpg`,
        { type: 'image/jpeg' },
      ),
    );
  return (
    <div className="overlay center">
      <div className="card modal">
        <div className="rowbetween">
          <h2>Take a photo of the report</h2>
          <button className="b o" onClick={onClose}>
            Cancel
          </button>
        </div>
        {err ? (
          <>
            <p className="err">{err}</p>
            <label className="b o filebtn">
              Open phone camera
              <input
                hidden
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => e.target.files[0] && onShot(e.target.files[0])}
              />
            </label>
          </>
        ) : (
          <>
            {shot ? (
              <img
                src={shot.url}
                alt="Captured report"
                style={{ width: '100%', borderRadius: 8, marginTop: 10 }}
              />
            ) : (
              <video
                ref={vid}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  borderRadius: 8,
                  marginTop: 10,
                  background: '#000',
                  minHeight: 200,
                }}
              />
            )}
            <p style={{ marginTop: 10 }}>
              {shot ? (
                <>
                  <button className="b" onClick={use}>
                    Use this photo
                  </button>{' '}
                  <button className="b o" onClick={() => setShot(null)}>
                    Retake
                  </button>
                </>
              ) : (
                <button className="b" disabled={!stream} onClick={snap}>
                  {stream ? 'Take photo' : 'Opening camera…'}
                </button>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
