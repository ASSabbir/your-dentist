'use client';
import { useQuery } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import Shell from '@/components/layout/Shell';
import { PageHeader } from '@/components/PageHeader';
import { Photo } from '@/components/Photo';
import { Reveal } from '@/components/Reveal';
import { mapUrl, slug } from '@/lib/clinic';
import { store } from '@/lib/datastore';

export default function P() {
  const { data = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  return (
    <Shell>
      <PageHeader
        eyebrow="Visit us"
        title={
          <>
            Our <em>branches</em>
          </>
        }
        lede="Two clinics in Dhaka, the same standard of care in both."
      />
      <div className="wrap">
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
    </Shell>
  );
}
