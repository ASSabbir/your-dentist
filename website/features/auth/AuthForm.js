'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import Shell from '@/components/layout/Shell';
import { googleConfigured, googleSignIn } from '@/lib/firebase';
import { setSession } from '@/lib/session';
import { store } from '@/lib/datastore';
import { useLang } from '@/lib/i18n';
import { Field, useRun } from './formParts';
import { emailOk, phoneOk } from './validation';

// Sign in and Create account. No OTP: an account is name + email + mobile + password, then the person signs in.
export function AuthForm({ mode }) {
  const { t } = useLang();
  const r = useRouter();
  const q = useSearchParams();
  const next = q.get('next') || '/patient';
  const { err, setErr, busy, run } = useRun();
  const [f, setF] = useState({
    name: '',
    email: '',
    phone: '',
    identifier: '',
    password: '',
    confirm: '',
  });
  const [g, setG] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const done = (s) => {
    setSession(s);
    r.push(next);
  };
  const login = () =>
    run(async () => {
      if (!f.identifier.trim() || !f.password)
        throw new Error('Enter your mobile number or email, and your password.');
      done(await store.login({ identifier: f.identifier, password: f.password }));
    });
  const register = () =>
    run(async () => {
      if (!f.name.trim()) throw new Error('Enter your name.');
      if (!emailOk(f.email)) throw new Error('Enter a valid email address.');
      if (!phoneOk(f.phone)) throw new Error('Enter a valid mobile number (01XXXXXXXXX).');
      if (f.password.length < 8) throw new Error('Password must be at least 8 characters.');
      if (f.password !== f.confirm) throw new Error('The two passwords do not match.');
      await store.register({ name: f.name, email: f.email, phone: f.phone, password: f.password });
      r.push(`/login?registered=1&next=${encodeURIComponent(next)}`);
    });
  const google = () =>
    run(async () => {
      const u = await googleSignIn();
      const hit = await store.googleLookup(u);
      if (hit) return done(hit);
      setG(u);
    });
  const finishGoogle = () =>
    run(async () => {
      if (!phoneOk(f.phone)) throw new Error('Enter a valid mobile number (01XXXXXXXXX).');
      done(await store.registerGoogle({ ...g, phone: f.phone }));
    });
  if (g)
    return (
      <Shell padded>
        <div className="book auth-card">
          <h2 style={{ fontSize: '2rem' }}>{t('Add your mobile number')}</h2>
          <p className="note" style={{ margin: '6px 0 20px' }}>
            {g.name} · {g.email}
          </p>
          <Field label={t('Mobile number')}>
            <input
              inputMode="tel"
              placeholder="01XXXXXXXXX"
              value={f.phone}
              onChange={set('phone')}
            />
          </Field>
          {err && (
            <p className="err" role="alert">
              {err}
            </p>
          )}
          <button className="btn" disabled={busy} onClick={finishGoogle}>
            {t('Continue')}
          </button>
        </div>
      </Shell>
    );
  const isLogin = mode === 'login';
  return (
    <Shell padded>
      <form
        className="book auth-card"
        onSubmit={(e) => {
          e.preventDefault();
          isLogin ? login() : register();
        }}
      >
        <h2 style={{ fontSize: '2rem' }}>{t(isLogin ? 'Sign in' : 'Create your account')}</h2>
        <p className="note" style={{ margin: '6px 0 20px' }}>
          {isLogin
            ? t('Use your mobile number or email.')
            : t('It takes a minute. No code or SMS is needed.')}
        </p>
        {isLogin && q.get('registered') && (
          <p className="ok" role="status">
            {t('Account created. Please sign in.')}
          </p>
        )}
        {isLogin && q.get('reset') && (
          <p className="ok" role="status">
            {t('Password changed. Sign in with your new password.')}
          </p>
        )}
        {!isLogin && (
          <>
            <Field label={t('Full name')}>
              <input value={f.name} onChange={set('name')} autoComplete="name" />
            </Field>
            <Field label={t('Email')}>
              <input type="email" value={f.email} onChange={set('email')} autoComplete="email" />
            </Field>
            <Field label={t('Mobile number')}>
              <input
                inputMode="tel"
                placeholder="01XXXXXXXXX"
                value={f.phone}
                onChange={set('phone')}
                autoComplete="tel"
              />
            </Field>
          </>
        )}
        {isLogin && (
          <Field label={t('Mobile number or email')}>
            <input value={f.identifier} onChange={set('identifier')} autoComplete="username" />
          </Field>
        )}
        <Field label={t('Password')}>
          <input
            type="password"
            value={f.password}
            onChange={set('password')}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
          />
        </Field>
        {!isLogin && (
          <Field label={t('Repeat password')}>
            <input
              type="password"
              value={f.confirm}
              onChange={set('confirm')}
              autoComplete="new-password"
            />
          </Field>
        )}
        {err && (
          <p className="err" role="alert">
            {err}
          </p>
        )}
        <button className="btn" type="submit" disabled={busy}>
          {t(isLogin ? 'Sign in' : 'Create account')}
        </button>
        {mode === 'login' && (
          <div style={{ marginTop: 18 }}>
            <button
              type="button"
              className="btn ghost"
              disabled={busy || !googleConfigured()}
              onClick={google}
            >
              {t('Continue with Google')}
            </button>
            {!googleConfigured() && (
              <p className="note" style={{ marginTop: 8 }}>
                {t('Google sign-in needs Firebase setup. Use your mobile number or email for now.')}
              </p>
            )}
          </div>
        )}
        <p className="note" style={{ marginTop: 18 }}>
          {isLogin ? (
            <>
              <a href="/register">{t('Create an account')}</a> ·{' '}
              <a href="/forgot-password">{t('Forgot password')}</a>
            </>
          ) : (
            <a href="/login">{t('Already have an account? Sign in')}</a>
          )}
        </p>
      </form>
    </Shell>
  );
}
