// Path: features/doctor/DoctorProfile.js
'use client';
import { RemoveButton } from '@/components/RemoveButton';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useAct } from '@/hooks/useAct';
import { store } from '@/lib/datastore';

// Shrinks the chosen picture so it stays small enough to keep in the browser.
const toPhoto = (file) =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onerror = () => no(new Error('Could not read this file.'));
    r.onload = () => {
      const img = new Image();
      img.onerror = () => no(new Error('This file is not a picture.'));
      img.onload = () => {
        const k = Math.min(1, 480 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.82));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });

// The doctor's own settings: name, photo and password.
export function DoctorProfile({ user, setUser }) {
  const { data: docs = [] } = useQuery({
    queryKey: ['doctors-all'],
    queryFn: () => store.doctors(),
  });
  const me = docs.find((d) => d.id === user.doctorId);
  const [name, setName] = useState(user.name);
  const [photo, setPhoto] = useState(undefined); // undefined = unchanged, '' = removed
  const [e, setE] = useState('');
  const shown = photo === undefined ? me?.photo : photo;
  const [saved, setSaved] = useState(false);
  const [save, err] = useAct(
    () => store.updateDoctorProfile({ userId: user.id, doctorId: user.doctorId, name, photo }),
    (r) => {
      setUser({ ...user, name: r.user.name });
      setPhoto(undefined);
      setSaved(true);
    },
  );
  const [pw, setPw] = useState({ cur: '', next: '', again: '' });
  const [pdone, setPdone] = useState(false);
  const [pm, perr] = useAct(
    async () => {
      if (pw.next.length < 8) throw new Error('The new password needs at least 8 characters.');
      if (pw.next !== pw.again) throw new Error('The two new passwords are not the same.');
      return store.changeStaffPassword({ userId: user.id, current: pw.cur, next: pw.next });
    },
    () => {
      setPw({ cur: '', next: '', again: '' });
      setPdone(true);
    },
  );
  return (
    <>
      <div className="card">
        <h2>My profile</h2>
        <p className="note">
          Your name and photo are shown on the clinic website and in the dashboard.
        </p>
        <div className="profrow">
          <div className="profphoto">
            {shown ? (
              <img src={shown} alt={name} />
            ) : (
              <span>
                {(name.replace(/^(Dr\.|Professor|Asst\. Prof\.)\s*/g, '')[0] || '?').toUpperCase()}
              </span>
            )}
          </div>
          <div style={{ flex: 1 }}>
            <div className="f">
              <div>
                <label>Name</label>
                <input
                  value={name}
                  onChange={(x) => {
                    setName(x.target.value);
                    setSaved(false);
                  }}
                />
              </div>
            </div>
            <div className="rowact" style={{ marginBottom: 12 }}>
              <label className="b o filebtn">
                Choose a photo
                <input
                  hidden
                  type="file"
                  accept="image/*"
                  onChange={async (x) => {
                    setE('');
                    try {
                      if (x.target.files[0]) setPhoto(await toPhoto(x.target.files[0]));
                    } catch (z) {
                      setE(z.message);
                    }
                    x.target.value = '';
                  }}
                />
              </label>
              {shown && <RemoveButton label="Remove photo" onClick={() => setPhoto('')} />}
            </div>
            {(e || err) && <p className="err">{e || err}</p>}
            {saved && !err && <p className="ok">Saved.</p>}
            <button className="b" disabled={save.isPending} onClick={() => save.mutate()}>
              Save profile
            </button>
          </div>
        </div>
      </div>
      <div className="card">
        <h2>Change password</h2>
        <div className="f">
          <div>
            <label>Current password</label>
            <input
              type="password"
              value={pw.cur}
              onChange={(x) => setPw({ ...pw, cur: x.target.value })}
            />
          </div>
          <div>
            <label>New password</label>
            <input
              type="password"
              value={pw.next}
              onChange={(x) => setPw({ ...pw, next: x.target.value })}
            />
          </div>
          <div>
            <label>New password again</label>
            <input
              type="password"
              value={pw.again}
              onChange={(x) => setPw({ ...pw, again: x.target.value })}
            />
          </div>
        </div>
        {perr && <p className="err">{perr}</p>}
        {pdone && <p className="ok">Password changed.</p>}
        <button className="b" disabled={pm.isPending} onClick={() => pm.mutate()}>
          Change password
        </button>
      </div>
    </>
  );
}