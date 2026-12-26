'use client';
import { useQuery } from '@tanstack/react-query';
import { store } from '@/lib/datastore';
import { DocModal } from './DocModal';
import { SheetPaper } from './SheetPaper';

export function PrintSheet({ patient, onClose, autoPrint }) {
  const { data } = useQuery({
    queryKey: ['pay-p', patient.id],
    queryFn: () => store.payments({ patientId: patient.id }),
  });
  const { data: inv } = useQuery({
    queryKey: ['inv-p', patient.id],
    queryFn: () => store.invoices({ patientId: patient.id }),
  });
  return (
    <DocModal onClose={onClose} autoPrint={autoPrint} ready={!!data && !!inv}>
      <SheetPaper patient={patient} payments={data || []} invoices={inv || []} />
    </DocModal>
  );
}