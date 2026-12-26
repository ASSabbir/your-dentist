'use client';
import { DocModal } from './DocModal';
import { RecordPaper } from './RecordPaper';
import { usePatient } from './helpers';

export function PrintRecord({ rec, patient, onClose, autoPrint }) {
  const p = usePatient(rec.patientId, patient);
  return (
    <DocModal onClose={onClose} autoPrint={autoPrint} ready={!!p}>
      <RecordPaper rec={rec} patient={p} />
    </DocModal>
  );
}
