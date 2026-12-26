'use client';
import { Icon } from '@/components/Icon';
import { Photo } from '@/components/Photo';
import { Reveal } from '@/components/Reveal';

const POINTS = [
  [
    'shield',
    'Registered specialists',
    'Every doctor is registered with the Bangladesh Medical & Dental Council and treats within their specialty.',
  ],
  [
    'heart',
    'Care without hurry',
    'Unrushed appointments, clear explanations and a treatment plan you understand before we begin.',
  ],
  [
    'clock',
    'Your time respected',
    'Book a specific slot online, arrive with your token and be seen at your appointed time.',
  ],
  [
    'spark',
    'Careful records',
    'Digital records, prescriptions and reports kept safely, so your history follows you across both clinics.',
  ],
];

export function Why() {
  return (
    <section className="section why">
      <div className="wrap why-grid">
        <Reveal className="why-visual">
          <Photo slot="about-1" className="arch" width={900} />
          <Photo slot="about-2" className="why-inset" ratio="1 / 1" width={500} />
        </Reveal>
        <div className="why-copy">
          <Reveal stagger>
            <p className="eyebrow">Why Your Dentist</p>
            <h2>
              A clinic built on <em>careful</em> work.
            </h2>
            <p className="lede">
              For more than twenty years our patients have trusted us with everything from a first
              check-up to complex restorative treatment. We have kept the standard, and made the
              experience simpler.
            </p>
          </Reveal>
          <Reveal stagger className="why-points">
            {POINTS.map(([ic, h, p]) => (
              <div key={h}>
                <span className="ico">
                  <Icon n={ic} size={22} />
                </span>
                <h3>{h}</h3>
                <p>{p}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
