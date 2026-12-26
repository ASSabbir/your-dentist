'use client';
import { useQuery } from '@tanstack/react-query';
import { store } from '@/lib/datastore';
import { DocModal } from './DocModal';
import { RxPaper } from './RxPaper';
import { usePatient } from './helpers';
import { useRefs } from './useRefs';

export function PrintRx({ rx, patient, onClose, autoPrint }) {
  const r = useRefs();
  const p = usePatient(rx.patientId, patient || rx.patient);
  const { data: recs } = useQuery({
    queryKey: ['rec-p', rx.patientId],
    queryFn: () => store.records({ patientId: rx.patientId }),
  });
  const record = (recs || []).filter((x) => x.appointmentId === rx.appointmentId).slice(-1)[0];
  return (
    <DocModal onClose={onClose} autoPrint={autoPrint} ready={!!p && !!recs}>
      <RxPaper rx={rx} patient={p} doctors={r.doctors} branches={r.branches} record={record} />
    </DocModal>
  );
}
