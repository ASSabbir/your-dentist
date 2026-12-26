'use client';
import { useQuery } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Photo } from '@/components/Photo';
import { Reveal } from '@/components/Reveal';
import { hours, mapUrl, slug } from '@/lib/clinic';
import { store } from '@/lib/datastore';

export function Branches() {
  const { data = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const { data: sc } = useQuery({ queryKey: ['sched'], queryFn: store.schedule });
  const h = hours(sc);
  return (
    <section id="branches" className="section tone-sand brsec">
      <div className="wrap">
        <Reveal stagger>
          <p className="eyebrow">Visit us</p>
          <h2>
            Two clinics, one <em>standard.</em>
          </h2>
          <p className="lede">
            {h.open.join(', ')} · {h.shifts}
            {h.closed.length ? ` · Closed on ${h.closed.join(', ')}` : ''}
          </p>
        </Reveal>
        <Reveal stagger className="bcards">
          {data.map((b) => (
            <article className="bcard" key={b.id}>
              <Photo slot={`branch-${slug(b.name)}`} ratio="16 / 10" width={1000} />
              <div className="bbody">
                <h3>{b.name}</h3>
                <p>{b.address}</p>
                <p className="ph2">
                  <Icon n="phone" size={16} /> {b.phones.join(' · ')}
                </p>
                <div className="bl">
                  <a className="link" href={`/branches/${slug(b.name)}`}>
                    View branch <Icon n="arrow" size={16} />
                  </a>
                  <a className="link" href={mapUrl(b.address)} target="_blank" rel="noreferrer">
                    Open in maps <Icon n="out" size={16} />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
