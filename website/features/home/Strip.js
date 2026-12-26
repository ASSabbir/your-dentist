'use client';
import { useQuery } from '@tanstack/react-query';
import { CountUp } from '@/components/CountUp';
import { Reveal } from '@/components/Reveal';
import { CLINIC } from '@/lib/clinic';
import { store } from '@/lib/datastore';

export function Strip() {
  const { data = [] } = useQuery({ queryKey: ['doctors'], queryFn: () => store.doctors() });
  const { data: br = [] } = useQuery({ queryKey: ['branches'], queryFn: store.branches });
  const S = [
    [CLINIC.years, '+', 'Years of practice'],
    [data.length || 6, '', 'Registered specialists'],
    [br.length || 2, '', 'Clinics in Dhaka'],
    [6, '', 'Days a week, Saturday to Thursday'],
  ];
  return (
    <section className="strip">
      <Reveal stagger className="wrap strip-grid">
        {S.map(([v, s, l]) => (
          <div key={l}>
            <b>
              <CountUp to={v} suffix={s} />
            </b>
            <span>{l}</span>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
