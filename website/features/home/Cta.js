'use client';
import { Icon } from '@/components/Icon';
import { Photo } from '@/components/Photo';
import { Reveal } from '@/components/Reveal';

export function Cta() {
  return (
    <section className="cta">
      <Photo slot="cta-1" className="cta-photo" />
      <div className="cta-shade" />
      <Reveal stagger className="wrap cta-in">
        <h2>
          Your next appointment is <em>a minute</em> away.
        </h2>
        <p>Reserve a time that suits you. We will take care of the rest.</p>
        <a className="btn gold" href="#book">
          Book an appointment <Icon n="arrow" size={18} />
        </a>
      </Reveal>
    </section>
  );
}
