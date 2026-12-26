'use client';
import { Reveal } from '@/components/Reveal';

const STEPS = [
  ['Choose', 'Pick your branch, doctor and day.'],
  ['Reserve', 'Select an open slot. Your token and QR are issued at once.'],
  ['Visit', 'Show your token at reception, pay and check in.'],
  ['Follow up', 'Prescriptions, reports and invoices appear in your portal.'],
];

export function Steps() {
  return (
    <section className="bg-blue-900 text-white py-15">
      <div className="wrap">
        <Reveal stagger>
          <p className="eyebrow !text-white">How it works</p>
          <h2 className='!text-white'>
            From booking to follow-up, <em className='!text-white'>simply.</em>
          </h2>
        </Reveal>
        <Reveal stagger className="steps-grid ">
          {STEPS.map(([h, p], k) => (
            <div className="step" key={h}>
              <b className='!text-white'>{String(k + 1).padStart(2, '0')}</b>
              <h3>{h}</h3>
              <p>{p}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
