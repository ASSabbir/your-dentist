// Path: lib/demoAccounts.js
// Sign-in e-mails. A backend user with its own `email` wins; these cover the sample accounts.
// DEMO ONLY: the password below is shown on the sign-in page when NEXT_PUBLIC_DEMO_LOGIN=on.
export const DEMO_PASSWORD = 'Demo@1234';

const EMAILS = {
  'u-admin': 'admin@yourdentist.demo',
  'u-mgr': 'banani@yourdentist.demo',
  'u-mgr2': 'dhanmondi@yourdentist.demo',
  'u-doc': 'mabsur@yourdentist.demo',
  'u-doc2': 'naima@yourdentist.demo',
  'u-lab': 'lab@yourdentist.demo',
};

export const emailOf = (u) => u.email || EMAILS[u.id] || `${u.id}@yourdentist.demo`;