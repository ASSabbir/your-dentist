'use client';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Shell from '@/components/layout/Shell';
import { CLINIC, hours, mapUrl, slug } from '@/lib/clinic';
import { store } from '@/lib/datastore';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { Photo } from '@/components/Photo';
import { Reveal } from '@/components/Reveal';

export default function P() {
  const { slug: s } = useParams();
  const { data = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const b = data.find((x) => slug(x.name) === s);
  const { data: docs = [] } = useQuery({
    queryKey: ['doctors', b?.id],
    queryFn: () => store.doctors(b.id),
    enabled: !!b,
  });
  const { data: sc } = useQuery({ queryKey: ['sched'], queryFn: store.schedule });
  const h = hours(sc);
  useEffect(() => {
    if (b) document.title = `${b.name} — Your Dentist`;
  }, [b]);
  if (!b)
    return (
      <Shell>
        <PageHeader title="Branch not found">
          <a className="btn" href="/branches">
            Our branches
          </a>
        </PageHeader>
      </Shell>
    );
  return (
    <Shell>
      <PageHeader
        eyebrow="Visit us"
        title={
          <>
            Your Dentist, <em>{b.name}</em>
          </>
        }
        lede={b.address}
      >
        <a className="btn" href="/#book">
          Book an appointment <Icon n="arrow" size={18} />
        </a>
        <a className="btn ghost" href={mapUrl(b.address)} target="_blank" rel="noreferrer">
          Open in maps
        </a>
      </PageHeader>
      <div className="wrap branch-detail">
        <Reveal>
          <Photo
            slot={`branch-${slug(b.name)}`}
            className="branch-hero"
            ratio="16 / 9"
            width={1400}
          />
        </Reveal>
        <Reveal stagger className="facts-grid">
          <div className="card">
            <h4>Call us</h4>
            {b.phones.map((p) => (
              <p key={p}>
                <a href={`tel:${p.replace(/\s/g, '')}`}>{p}</a>
              </p>
            ))}
            <p>
              <a href={`mailto:${CLINIC.email}`}>{CLINIC.email}</a>
            </p>
          </div>
          <div className="card">
            <h4>Opening hours</h4>
            <p>{h.open.join(', ')}</p>
            <p>{h.shifts}</p>
            {h.closed.length > 0 && <p className="note">Closed on {h.closed.join(', ')}</p>}
          </div>
          <div className="card">
            <h4>Doctors at this branch</h4>
            <div className="chips">
              {docs.map((d) => (
                <a className="chip" key={d.id} href={`/doctors/${slug(d.name)}`}>
                  {d.name}
                </a>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </Shell>
  );
}
