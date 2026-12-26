'use client';
import { useQuery } from '@tanstack/react-query';
import { DoctorPhoto } from '@/components/DoctorPhoto';
import { Icon } from '@/components/Icon';
import { Reveal } from '@/components/Reveal';
import { slug } from '@/lib/clinic';
import { store } from '@/lib/datastore';

export function Doctors() {
  const { data = [] } = useQuery({ queryKey: ['doctors'], queryFn: () => store.doctors() });
  const { data: br = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  return (
    <section id="doctors" className="section docsec">
      <div className="wrap">
        <Reveal className="head-row">
          <div>
            <p className="eyebrow">Our specialists</p>
            <h2>
              The people who will <em>treat</em> you.
            </h2>
            <p className="lede">
              Each specialist is registered with the Bangladesh Medical & Dental Council.
            </p>
          </div>
          <a className="link" href="/doctors">
            All doctors <Icon n="arrow" size={16} />
          </a>
        </Reveal>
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
    </section>
  );
}
