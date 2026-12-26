'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import Shell from '@/components/layout/Shell';
import { store } from '@/lib/datastore';
import { useLang } from '@/lib/i18n';
import { Field, useRun } from './formParts';
import { emailOk } from './validation';

// Forgot password: email a reset link; the link (…?token=…) opens the "choose a new password" step.
export function ForgotForm() {
  const { t } = useLang();
  const r = useRouter();
  const token = useSearchParams().get('token');
  const { err, busy, run } = useRun();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(null);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  if (token)
    return (
      <Shell padded>
        <div className="book auth-card">
          <h2 style={{ fontSize: '2rem' }}>{t('Choose a new password')}</h2>
          <div style={{ height: 16 }} />
          <Field label={t('New password')}>
            <input
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete="new-password"
            />
          </Field>
          <Field label={t('Repeat new password')}>
            <input
              type="password"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
              autoComplete="new-password"
            />
          </Field>
          {err && (
            <p className="err" role="alert">
              {err}
            </p>
          )}
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              run(async () => {
                if (pw.length < 8) throw new Error('Password must be at least 8 characters.');
                if (pw !== pw2) throw new Error('The two passwords do not match.');
                await store.resetPasswordByToken({ token, password: pw });
                r.push('/login?reset=1');
              })
            }
          >
            {t('Save new password')}
          </button>
        </div>
      </Shell>
    );
  return (
    <Shell padded>
      <div className="book auth-card">
        <h2 style={{ fontSize: '2rem' }}>{t('Reset your password')}</h2>
        <p className="note" style={{ margin: '6px 0 20px' }}>
          {t(
            'Enter the email you signed up with. We will email you a link to choose a new password.',
          )}
        </p>
        {!sent ? (
          <>
            <Field label={t('Email')}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </Field>
            {err && (
              <p className="err" role="alert">
                {err}
              </p>
            )}
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (!emailOk(email)) throw new Error('Enter a valid email address.');
                  setSent(await store.requestReset({ email }));
                })
              }
            >
              {t('Send reset link')}
            </button>
          </>
        ) : (
          <>
            <p className="ok" role="status">
              {t(
                'If an account exists for this email, a reset link is on its way. It works for 30 minutes.',
              )}
            </p>
            {sent.demoMail && (
              <div
                style={{
                  background: 'var(--brand-50)',
                  padding: 14,
                  borderRadius: 10,
                  marginTop: 14,
                }}
              >
                <p className="note">
                  <b>Demo mode:</b> no mail server is connected yet, so here is the email that would
                  be sent to {sent.demoMail.to}:
                </p>
                <p style={{ marginTop: 8 }}>
                  <a href={sent.demoMail.path}>Open the password reset link</a>
                </p>
              </div>
            )}
          </>
        )}
        <p className="note" style={{ marginTop: 18 }}>
          <a href="/login">{t('Back to sign in')}</a>
        </p>
      </div>
    </Shell>
  );
}
