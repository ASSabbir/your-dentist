'use client';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import Shell from '@/components/layout/Shell';
import { DoctorPhoto } from '@/components/DoctorPhoto';
import { hours, slug } from '@/lib/clinic';
import { store } from '@/lib/datastore';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/PageHeader';
import { Reveal } from '@/components/Reveal';

export default function P() {
  const { slug: s } = useParams();
  const { data = [], isLoading } = useQuery({
    queryKey: ['doctors'],
    queryFn: () => store.doctors(),
  });
  const { data: br = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const { data: sc } = useQuery({ queryKey: ['sched'], queryFn: store.schedule });
  const d = data.find((x) => slug(x.name) === s);
  const h = hours(sc);
  useEffect(() => {
    if (d) document.title = `${d.name} — Your Dentist`;
  }, [d]);
  if (isLoading)
    return (
      <Shell>
        <div className="wrap">
          <p className="note">Loading…</p>
        </div>
      </Shell>
    );
  if (!d)
    return (
      <Shell>
        <PageHeader title="Doctor not found">
          <a className="btn" href="/doctors">
            Our doctors
          </a>
        </PageHeader>
      </Shell>
    );
  return (
    <Shell>
      <div className="wrap profile">
        <Reveal className="profile-photo">
          <DoctorPhoto d={d} />
        </Reveal>
        <Reveal stagger className="profile-copy">
          <p className="eyebrow">{d.designation}</p>
          <h1>{d.name}</h1>
          <p className="lede">{d.degrees}</p>
          {d.bmdc && (
            <div className="chips" style={{ marginTop: '1.25rem' }}>
              <span className="chip gold">BMDC {d.bmdc}</span>
            </div>
          )}
          {d.bio && <p className="bio">{d.bio}</p>}
          <div className="facts">
            <div>
              <h4>Branches where this doctor sits</h4>
              <div className="chips">
                {d.branches.map((b) => {
                  const x = br.find((y) => y.id === b);
                  return (
                    x && (
                      <a key={b} className="chip" href={`/branches/${slug(x.name)}`}>
                        {x.name}
                      </a>
                    )
                  );
                })}
              </div>
            </div>
            <div>
              <h4>Opening hours</h4>
              <p>
                {h.open.join(', ')}
                <br />
                {h.shifts}
              </p>
            </div>
          </div>
          <a className="btn" href="/#book">
            Book with this doctor <Icon n="arrow" size={18} />
          </a>
        </Reveal>
      </div>
    </Shell>
  );
}
