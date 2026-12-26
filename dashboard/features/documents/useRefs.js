import { useQuery } from '@tanstack/react-query';
import { store } from '@/lib/datastore';

// Doctors and branches, shared by every document.
export const useRefs = () => {
  const d = useQuery({ queryKey: ['ref-docs'], queryFn: () => store.doctors() });
  const b = useQuery({ queryKey: ['ref-br'], queryFn: () => store.list('branches') });
  return { doctors: d.data || [], branches: b.data || [] };
};
