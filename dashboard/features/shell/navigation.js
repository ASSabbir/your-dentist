export const NAVG = {
  admin: [
    [
      'Workspace',
      [
        'Overview',
        'Live board',
        'Appointments',
        'Patients',
        'Invoices',
        'Dues',
        'Accounts',
        'Reports',
      ],
    ],
    [
      'Clinic',
      ['Doctors', 'Branches', 'Schedules', 'Holidays', 'Services', 'Lab tests', 'Medicines'],
    ],
    [
      'People and data',
      ['Users', 'Old records', 'Import old records', 'Old-record patients', 'Messages'],
    ],
    ['System', ['Settings', 'Audit log', 'Data']],
  ],
  manager: [
    [
      'Front desk',
      [
        'Overview',
        'Live board',
        'Appointments',
        'Calendar',
        'Walk-in',
        'Register patient',
        'Patients',
        'Find booking',
      ],
    ],
    ['Billing', ['Invoices', 'Dues', 'Payment sheet', 'Daily closing']],
    ['Old records', ['Old records', 'Old-record patients']],
    ['More', ['Holidays']],
  ],
  doctor: [
    ['Clinic', ['Overview', 'Queue', 'Patients', 'History', 'Prescriptions']],
    ['Lab', ['Lab reports']],
    ['Follow-up', ['Follow-ups', 'Templates']],
    ['Account', ['My profile']],
  ],
  lab: [['Laboratory', ['Overview', 'Lab orders']]],
};

export const NAV = Object.fromEntries(
  Object.entries(NAVG).map(([r, g]) => [r, g.flatMap((x) => x[1])]),
);