'use client';
import { useQuery } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Photo } from '@/components/Photo';
import { Reveal } from '@/components/Reveal';
import { store } from '@/lib/datastore';
import { serviceSlot } from '@/lib/imageSlots';

export function Services() {
  const { data = [] } = useQuery({ queryKey: ['svc'], queryFn: store.services });
  return (
    <section className="section tone-sand svc">
      <div className="wrap">
        <Reveal className="head-row">
          <div>
            <p className="eyebrow">Treatments</p>
            <h2>
              Everything for a <em>healthy</em> smile.
            </h2>
          </div>
          <a className="link" href="/services">
            All services <Icon n="arrow" size={16} />
          </a>
        </Reveal>
        <Reveal stagger className="svc-grid">
          {data
            .filter((x) => x.active !== false)
            .map((x) => (
              <article className="svc-card" key={x.id}>
                <Photo slot={serviceSlot(x.name)} ratio="4 / 3" width={800} />
                <div className="svc-body">
                  <h3>{x.name}</h3>
                  <p>{x.description}</p>
                  <a className="link" href="/#book">
                    Book this <Icon n="arrow" size={16} />
                  </a>
                </div>
              </article>
            ))}
        </Reveal>
      </div>
    </section>
  );
}
