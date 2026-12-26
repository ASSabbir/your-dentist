'use client';
import { useQuery } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Reveal } from '@/components/Reveal';
import { store } from '@/lib/datastore';

export function Faq() {
  const { data: st } = useQuery({ queryKey: ['settings'], queryFn: store.settings });
  const h = st?.cancelCutoffHours ?? 2;
  const Q = [
    [
      'How do I book an appointment?',
      'Choose a branch, doctor and date below, pick an open slot and sign in. You confirm your details and receive a token, QR code and a downloadable PDF slip immediately.',
    ],
    [
      'Do I pay when I book?',
      'No. Your slot is booked straight away. You pay at the clinic reception, before or after seeing the doctor.',
    ],
    [
      'I forgot my password',
      'Use Forgot password on the sign-in page. We email you a link to choose a new one.',
    ],
    [
      'Can I cancel or reschedule?',
      `Yes, from your portal up to ${h} hour${h === 1 ? '' : 's'} before the appointment.`,
    ],
    [
      'What should I bring?',
      'Your token or QR code, any previous reports or X-rays, and a list of medicines you currently take.',
    ],
  ];
  return (
    <section className="section faq">
      <div className="wrap faq-grid">
        <Reveal stagger>
          <p className="eyebrow">Good to know</p>
          <h2>
            Questions, <em>answered.</em>
          </h2>
        </Reveal>
        <div>
          {Q.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Icon n="plus" size={20} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
