'use client';
import { useQuery } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import Shell from '@/components/layout/Shell';
import { PageHeader } from '@/components/PageHeader';
import { Photo } from '@/components/Photo';
import { Reveal } from '@/components/Reveal';
import { store } from '@/lib/datastore';
import { serviceSlot } from '@/lib/imageSlots';

export default function P() {
  const { data = [] } = useQuery({ queryKey: ['svc'], queryFn: store.services });
  const { data: st } = useQuery({ queryKey: ['settings'], queryFn: store.settings });
  return (
    <Shell>
      <PageHeader
        eyebrow="Treatments"
        title={
          <>
            Our <em>services</em>
          </>
        }
        lede="From a first check-up to complex restorative work, each treatment is led by a registered specialist."
      />
      <div className="wrap">
        <Reveal stagger className="svc-grid">
          {data
            .filter((x) => x.active !== false)
            .map((x) => (
              <article className="svc-card" key={x.id}>
                <Photo slot={serviceSlot(x.name)} ratio="4 / 3" width={800} />
                <div className="svc-body">
                  <h3>{x.name}</h3>
                  <p>{x.description}</p>
                  {st?.showPublicPrices && (
                    <p className="price">৳{Number(x.price).toLocaleString('en-IN')}</p>
                  )}
                  <a className="link" href="/#book">
                    Book this <Icon n="arrow" size={16} />
                  </a>
                </div>
              </article>
            ))}
        </Reveal>
        <p className="note fine">Prices are confirmed at the clinic.</p>
      </div>
    </Shell>
  );
}
