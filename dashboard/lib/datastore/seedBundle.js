// Path: lib/datastore/seedBundle.js
// All sample data in one JavaScript chunk, so the browser makes one request instead of about 30.
import accounts from '../../public/seed/accounts.json';
import appointments from '../../public/seed/appointments.json';
import audit from '../../public/seed/audit.json';
import branches from '../../public/seed/branches.json';
import closings from '../../public/seed/closings.json';
import doctors from '../../public/seed/doctors.json';
import exceptions from '../../public/seed/exceptions.json';
import invoices from '../../public/seed/invoices.json';
import labFiles from '../../public/seed/labFiles.json';
import labOrders from '../../public/seed/labOrders.json';
import labTests from '../../public/seed/labTests.json';
import mailbox from '../../public/seed/mailbox.json';
import medicines from '../../public/seed/medicines.json';
import messages from '../../public/seed/messages.json';
import meta from '../../public/seed/meta.json';
import notifications from '../../public/seed/notifications.json';
import otps from '../../public/seed/otps.json';
import patients from '../../public/seed/patients.json';
import payments from '../../public/seed/payments.json';
import prescriptions from '../../public/seed/prescriptions.json';
import readmarks from '../../public/seed/readmarks.json';
import records from '../../public/seed/records.json';
import resets from '../../public/seed/resets.json';
import rxTemplates from '../../public/seed/rxTemplates.json';
import scans from '../../public/seed/scans.json';
import schedule from '../../public/seed/schedule.json';
import services from '../../public/seed/services.json';
import settings from '../../public/seed/settings.json';
import users from '../../public/seed/users.json';
import voidRequests from '../../public/seed/voidRequests.json';

export default {
  accounts,
  appointments,
  audit,
  branches,
  closings,
  doctors,
  exceptions,
  invoices,
  labFiles,
  labOrders,
  labTests,
  mailbox,
  medicines,
  messages,
  meta,
  notifications,
  otps,
  patients,
  payments,
  prescriptions,
  readmarks,
  records,
  resets,
  rxTemplates,
  scans,
  schedule,
  services,
  settings,
  users,
  voidRequests,
};