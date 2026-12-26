'use client';
import { useQuery } from '@tanstack/react-query';
import { DoctorPhoto } from '@/components/DoctorPhoto';
import Shell from '@/components/layout/Shell';
import { PageHeader } from '@/components/PageHeader';
import { Reveal } from '@/components/Reveal';
import { slug } from '@/lib/clinic';
import { store } from '@/lib/datastore';

export default function P() {
  const { data = [] } = useQuery({ queryKey: ['doctors'], queryFn: () => store.doctors() });
  const { data: br = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  return (
    <Shell>
      <PageHeader
        eyebrow="Our specialists"
        title={
          <>
            Our <em>doctors</em>
          </>
        }
        lede="Each specialist is registered with the Bangladesh Medical & Dental Council."
      />
      <div className="wrap">
        <Reveal stagger className="dgrid">
          {data.map((d) => (
            <a className="dcard" key={d.id} href={`/doctors/${slug(d.name)}`}>
              <DoctorPhoto d={d} />
              <div className="dbody">
                <h3>{d.name}</h3>
                <p className="deg">{d.degrees}</p>
                <p className="des">{d.designation}</p>
                <div className="chips">
                  {d.bmdc && <span className="chip gold">BMDC {d.bmdc}</span>}
                  {d.branches.map((b) => (
                    <span className="chip" key={b}>
                      {br.find((x) => x.id === b)?.name}
                    </span>
                  ))}
                </div>
              </div>
            </a>
          ))}
        </Reveal>
      </div>
    </Shell>
  );
}
