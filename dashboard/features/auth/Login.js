// Path: features/auth/Login.js
'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ROLE } from '@/lib/roles';
import { DEMO_PASSWORD, emailOf } from '@/lib/demoAccounts';
import { store } from '@/lib/datastore';
import Image from 'next/image';

const TWO_FA = ['admin', 'doctor'];

const DEMO = process.env.NEXT_PUBLIC_DEMO_LOGIN === 'on';

export function Login({ onDone }) {
  const { data: users = [] } = useQuery({ queryKey: ['users'], queryFn: store.users });
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState(DEMO ? DEMO_PASSWORD : '');
  const [pend, setPend] = useState(null);
  const [demo, setDemo] = useState('');
  const [code, setCode] = useState('');
  const [u, setU] = useState(null);
  const [np, setNp] = useState('');
  const [np2, setNp2] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setErr('');
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };
  const next = (x) => (x.mustChange ? setU(x) : onDone(x));
  // In demo mode the form starts filled with the first account.
  const shown = email || (DEMO && users[0] ? emailOf(users[0]) : '');
  const login = () =>
    run(async () => {
      const found = users.find((x) => emailOf(x).toLowerCase() === shown.trim().toLowerCase());
      if (!found) throw new Error('No staff account uses this e-mail.');
      const x = await store.staffLogin({ userId: found.id, password: pw });
      // Demo password in demo mode: go straight in, so the sample accounts keep working.
      if (DEMO && pw === DEMO_PASSWORD) onDone({ ...x, mustChange: false });
      else if (TWO_FA.includes(x.role)) {
        const o = await store.staffSendCode({ userId: x.id });
        setDemo(o.demoCode);
        setPend(x);
      } else next(x);
    });
  const verify = () =>
    run(async () => {
      await store.staffVerifyCode({ userId: pend.id, code });
      next(pend);
    });
  const change = () =>
    run(async () => {
      if (np !== np2) throw new Error('The two new passwords do not match.');
      await store.changeStaffPassword({ userId: u.id, current: pw, next: np });
      onDone({ ...u, mustChange: false });
    });
  return (
    <div className="signin flex min-h-screen items-center justify-center p-4">
      <div
        className={`glass flex w-full flex-col overflow-hidden rounded-3xl ${DEMO ? 'max-w-4xl md:flex-row' : 'max-w-md'}`}
      >
        <div className="min-w-0 flex-1 p-6 sm:p-9">
          <Image
            src="/logo1.png"
            alt="Your Dentist"
            width={170}
            height={60}
            priority
            className="mb-6 h-auto w-[180px] rounded-xl bg-white p-2"
          />
          {u ? (
            <>
              <h2>Set a new password</h2>
              <p>Welcome, {u.name}. Choose a new password to continue.</p>
              <div className="f">
                <div>
                  <label>New password (8+ characters)</label>
                  <input type="password" value={np} onChange={(e) => setNp(e.target.value)} />
                </div>
                <div>
                  <label>Repeat new password</label>
                  <input type="password" value={np2} onChange={(e) => setNp2(e.target.value)} />
                </div>
              </div>
              {err && <p className="err">{err}</p>}
              <button className="b" disabled={busy} onClick={change}>
                Save and continue
              </button>
            </>
          ) : pend ? (
            <>
              <h2>Two-step check</h2>
              <p>
                For {pend.name}. Demo mode: no SMS or app is used. Your code is <b>{demo}</b>.
              </p>
              <div className="f">
                <div>
                  <label>6-digit code</label>
                  <input
                    inputMode="numeric"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && verify()}
                  />
                </div>
              </div>
              {err && <p className="err">{err}</p>}
              <button className="b" disabled={busy} onClick={verify}>
                Verify
              </button>
            </>
          ) : (
            <>
              <h2 className="text-3xl">Staff sign-in</h2>
              <p className="text-muted mb-4">Use your clinic account.</p>
              <div className="flex flex-col gap-3">
                <div>
                  <label htmlFor="email">E-mail</label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="username"
                    value={shown}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && login()}
                  />
                </div>
                <div>
                  <label htmlFor="password">Password</label>
                  <input
                    id="password"
                    type={DEMO ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={pw}
                    onChange={(e) => setPw(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && login()}
                  />
                </div>
              </div>
              {err && <p className="err">{err}</p>}
              <button className="b !mt-4 w-full" disabled={busy} onClick={login}>
                Sign in
              </button>
            </>
          )}
        </div>

        {DEMO && (
          <aside className="signin-demo border-line flex-1 border-t bg-white/55 p-6 md:border-t-0 md:border-l">
            <h3 className="text-xl">Demo accounts</h3>
            <p className="text-muted mb-3 text-sm">
              Password for all: <b>{DEMO_PASSWORD}</b>. Pick one to fill the form.
            </p>
            <div className="flex flex-col gap-2">
              {users.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  className="border-line hover:border-brand-500 hover:bg-brand-50 cursor-pointer rounded-xl border bg-white px-3 py-2 text-left"
                  onClick={() => {
                    setEmail(emailOf(x));
                    setPw(DEMO_PASSWORD);
                    setPend(null);
                    setU(null);
                    setErr('');
                  }}
                >
                  <b className="block text-sm">{x.name}</b>
                  <span className="text-muted block text-xs">
                    {emailOf(x)} · {ROLE[x.role]}
                  </span>
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}