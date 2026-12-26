'use client';
import { DocModal } from './DocModal';
import { InvoicePaper } from './InvoicePaper';
import { usePatient } from './helpers';
import { useRefs } from './useRefs';

// ---------------------------------------------------------------- self-loading wrappers
export function PrintInvoice({ inv, patient, onClose, autoPrint }) {
  const r = useRefs();
  const p = usePatient(inv.patientId, patient || inv.patient);
  return (
    <DocModal onClose={onClose} autoPrint={autoPrint} ready={!!p}>
      <InvoicePaper
        inv={inv}
        patient={p}
        doctor={r.doctors.find((d) => d.id === inv.doctorId)}
        branch={r.branches.find((b) => b.id === inv.branchId)}
      />
    </DocModal>
  );
}
