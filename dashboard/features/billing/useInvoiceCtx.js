import { useRefs } from '@/features/documents/useRefs';

// Kept for the few places that still export a plain PDF (the ZIP and CSV/PDF reports).
export function useInvoiceCtx() {
  const r = useRefs();
  return (inv, patient) => ({
    patient,
    doctor: r.doctors.find((d) => d.id === inv.doctorId),
    branch: r.branches.find((b) => b.id === inv.branchId),
  });
}
