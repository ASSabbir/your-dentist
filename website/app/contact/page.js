'use client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import Shell from '@/components/layout/Shell';
import { CLINIC, mapUrl } from '@/lib/clinic';
import { store } from '@/lib/datastore';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { Reveal } from '@/components/Reveal';

export default function P() {
  const { data: br = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const { data: st } = useQuery({ queryKey: ['settings'], queryFn: store.settings });
  const [f, setF] = useState({ name: '', phone: '', message: '', website: '' });
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = async () => {
    setErr('');
    try {
      await store.sendMessage(f);
      setOk(true);
    } catch (e) {
      setErr(e.message);
    }
  };
  return (
    <Shell>
      <PageHeader
        eyebrow="Get in touch"
        title={
          <>
            Contact <em>us</em>
          </>
        }
        lede="Call a clinic, write to us, or leave a message and we will call you back."
      />
      <div className="wrap contact-grid">
        <Reveal stagger className="contact-info">
          {br.map((b) => (
            <div key={b.id} className="contact-branch">
              <h3>{b.name}</h3>
              <p>{b.address}</p>
              <p className="ph2">
                <Icon n="phone" size={16} /> {b.phones.join(' · ')}
              </p>
              <a className="link" href={mapUrl(b.address)} target="_blank" rel="noreferrer">
                Open in maps <Icon n="out" size={16} />
              </a>
            </div>
          ))}
          <div className="contact-branch">
            <h3>Online</h3>
            <p className="ph2">
              <Icon n="mail" size={16} /> {CLINIC.email}
            </p>
            <p>{CLINIC.web}</p>
            {st?.whatsapp && (
              <a className="btn ghost sm" href={st.whatsapp} target="_blank" rel="noreferrer">
                Chat on WhatsApp
              </a>
            )}
          </div>
        </Reveal>
        <Reveal className="book contact-form">
          {ok ? (
            <p className="ok">Thank you. We will call you back.</p>
          ) : (
            <>
              <h3>Send a message</h3>
              <div className="field">
                <label>Name</label>
                <input value={f.name} onChange={set('name')} />
              </div>
              <div className="field">
                <label>Mobile number</label>
                <input inputMode="tel" value={f.phone} onChange={set('phone')} />
              </div>
              <div className="field">
                <label>Your message</label>
                <textarea value={f.message} onChange={set('message')} />
              </div>
              <input
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                style={{ position: 'absolute', left: '-9999px' }}
                value={f.website}
                onChange={set('website')}
              />
              {err && (
                <p className="err" role="alert">
                  {err}
                </p>
              )}
              <button className="btn" onClick={send}>
                Send message
              </button>
            </>
          )}
        </Reveal>
      </div>
    </Shell>
  );
}
