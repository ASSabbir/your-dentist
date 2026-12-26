import { useQuery } from '@tanstack/react-query';
import { store } from '@/lib/datastore';

export const D = (d) =>
  new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' }).replaceAll('/', '.');

export const usePatient = (id, given) =>
  useQuery({
    queryKey: ['pt-one', id],
    queryFn: async () => (await store.patientFull(id)).patient,
    enabled: !!id && !given,
  }).data || given;

// ---------------------------------------------------------------- the clinic logo (drawn, no image file needed)
export const TOOTH =
  'M12 2.5c-1.6 0-2.6.7-4 .7-2.2 0-4 1.6-4 4.6 0 2.2 1 3.6 1.4 5.6.4 2.1.4 6.1 2.2 6.1 1.5 0 1.3-3.4 2.1-5 .4-.8.8-1.2 1.2-1.2s.8.4 1.2 1.2c.8 1.6.6 5 2.1 5 1.8 0 1.8-4 2.2-6.1.4-2 1.4-3.4 1.4-5.6 0-3-1.8-4.6-4-4.6-1.4 0-2.4-.7-4-.7z';
