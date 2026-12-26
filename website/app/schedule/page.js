'use client';
import { useQuery } from '@tanstack/react-query';
import Shell from '@/components/layout/Shell';
import { PageHeader } from '@/components/PageHeader';
import Booking from '@/features/booking/Booking';
import { hours } from '@/lib/clinic';
import { store } from '@/lib/datastore';

export default function P() {
  const { data: sc } = useQuery({ queryKey: ['sched'], queryFn: store.schedule });
  const h = hours(sc);
  return (
    <Shell>
      <PageHeader
        eyebrow="Doctor schedules"
        title={
          <>
            Find an <em>open</em> time
          </>
        }
        lede={`Choose a branch, doctor and date, then pick an open slot. Clinic hours: ${h.open.join(', ')}, ${h.shifts}.`}
      />
      <Booking compact />
    </Shell>
  );
}
