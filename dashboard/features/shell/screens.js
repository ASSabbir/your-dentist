import { Appointments } from '@/features/appointments/Appointments';
import { Accounts } from '@/features/admin/Accounts';
import { AuditLog } from '@/features/admin/AuditLog';
import { Branches } from '@/features/admin/Branches';
import { CalendarView } from '@/features/front-desk/CalendarView';
import { DailyClosing } from '@/features/front-desk/DailyClosing';
import { DoctorHistory } from '@/features/doctor/DoctorHistory';
import { DoctorLab } from '@/features/doctor/DoctorLab';
import { DoctorPatients } from '@/features/doctor/DoctorPatients';
import { DoctorProfile } from '@/features/doctor/DoctorProfile';
import { Doctors } from '@/features/admin/Doctors';
import { FindBooking } from '@/features/appointments/FindBooking';
import { FollowUps } from '@/features/doctor/FollowUps';
import { Holidays } from '@/features/admin/Holidays';
import { Dues } from '@/features/billing/Dues';
import { Invoices } from '@/features/billing/Invoices';
import { LabDesk } from '@/features/lab/LabDesk';
import { LabTests } from '@/features/admin/LabTests';
import { LegacyImport } from '@/features/legacy-import/LegacyImport';
import { LegacyPatients } from '@/features/legacy-import/LegacyPatients';
import { LiveBoard } from '@/features/live-board/LiveBoard';
import { Medicines } from '@/features/admin/Medicines';
import { Messages } from '@/features/admin/Messages';
import { OldRecords } from '@/features/old-records/OldRecords';
import { Overview } from '@/features/overview/Overview';
import { PatientList } from '@/features/patients/PatientList';
import { PatientRecord } from '@/features/patients/PatientRecord';
import { PatientSheet } from '@/features/front-desk/PatientSheet';
import { Prescriptions } from '@/features/doctor/Prescriptions';
import { QueueBoard } from '@/features/queue/QueueBoard';
import { RegisterPatient } from '@/features/front-desk/RegisterPatient';
import { Reports } from '@/features/admin/Reports';
import { Schedules } from '@/features/admin/Schedules';
import { Services } from '@/features/admin/Services';
import { Settings } from '@/features/admin/Settings';
import { Templates } from '@/features/doctor/Templates';
import { Users } from '@/features/admin/Users';
import { WalkIn } from '@/features/front-desk/WalkIn';
import { DataPage } from './DataPage';

// Patients: a list, and (when a patient is chosen) that patient's own page.
const PatientsRoute = (p) =>
  p.user.role === 'doctor' ? (
    <DoctorPatients {...p} />
  ) : p.arg ? (
    <PatientRecord id={p.arg} go={p.go} />
  ) : (
    <PatientList {...p} />
  );

export const SCREENS = {
  Overview: Overview,
  'Live board': LiveBoard,
  Appointments,
  'Find booking': FindBooking,
  Invoices,
  Users,
  Doctors,
  Branches,
  Schedules,
  Holidays,
  Services,
  'Lab tests': LabTests,
  Reports,
  'Audit log': AuditLog,
  'Payment sheet': PatientSheet,
  'Old records': OldRecords,
  'Walk-in': WalkIn,
  'Daily closing': DailyClosing,
  Queue: QueueBoard,
  Patients: PatientsRoute,
  Calendar: CalendarView,
  'Register patient': RegisterPatient,
  History: DoctorHistory,
  Prescriptions,
  'Lab reports': DoctorLab,
  'Follow-ups': FollowUps,
  Templates,
  Medicines,
  Messages,
  'Import old records': LegacyImport,
  'Old-record patients': LegacyPatients,
  Settings,
  'Lab orders': LabDesk,
  Dues,
  Accounts,
  'My profile': DoctorProfile,
  Data: DataPage,
};